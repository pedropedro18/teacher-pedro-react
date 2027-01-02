import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import pg from 'pg';
import rateLimit from 'express-rate-limit';
import testesRouter from './testes.js';
import atribuicoesRouter from './src/pages/atribuicoes.js';
import aulasConcluidasRouter from './backend/aulasConcluidas.js';
import inscricoesRouter from './backend/inscricoes.js';
import aiRoute from './backend/ai-route.js';
import teacherAssistant from './backend/teacherAssistant.js';
import bibliotecaRouter from './backend/biblioteca.js';
import adminsRouter from './backend/admins.js';
console.log('DB host:', new URL(process.env.DATABASE_URL).host);

// ---------- Autenticação ----------
import {
  limiteLogin,
  login,
  loginAluno,
  loginProfessor,
  verificarAluno,
  verificarProfessor, // aceita professor E admin
  verificarAdmin, // só admin
  criarAluno,
  minhasAulas,
  atualizarAula,
  verificarGestor,
} from './backend/auth.js';
import { meuPerfil } from './backend/alunoAuth.js';

// ---------- Routers ----------
import alunosRouter from './backend/alunos.js';
import aulasRouter from './backend/aulas.js';
import certificadoRouter from './backend/certificado.js';
import materiaisRouter from './backend/materiais.js';
import professorRouter from './backend/Professor.js'; // atenção ao P maiúsculo
import professoresRouter from './backend/professores.js';
import resultadoRouter from './backend/resultado.js';
import submissoesRouter from './backend/submissoes.js';

// ---------- IA ----------
import { corrigirComIA } from './backend/corrigirIA.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Ligação ao Neon (usada pelos testes)
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json());

// Limite para a correção com IA
const limiteIA = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { erro: 'Demasiados pedidos. Espera um minuto.' },
});

/* ===== API (a ordem importa) ===== */

// ---- Logins ----
app.post('/api/login', limiteLogin, login);
app.post('/api/professor/login', limiteLogin, loginProfessor);
app.post('/api/aluno/login', limiteLogin, loginAluno);

// ---- Aluno ----
app.get('/api/aluno/aulas', verificarAluno, minhasAulas);
app.get('/api/alunos/me', verificarAluno, meuPerfil);
app.use('/api/ai', aiRoute);
app.use('/api/teacher-assistant', teacherAssistant);

// ---- Admins (só gestor) ----
app.use('/api/admins', verificarGestor, adminsRouter);

// ---- Aulas concluídas ----
app.use('/api/aulas-concluidas', aulasConcluidasRouter);

// ---- Inscrições: listar e marcar como pago (só admin) ----
app.get('/api/inscricoes', verificarAdmin, async (req, res) => {
  try {
    const r = await pool.query('SELECT * FROM inscricoes ORDER BY id DESC');
    res.json(r.rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Falha ao carregar inscrições' });
  }
});

app.put('/api/inscricoes/:id/pagar', verificarAdmin, async (req, res) => {
  try {
    const r = await pool.query(
      "UPDATE inscricoes SET estado = 'pago' WHERE id = $1 RETURNING *",
      [req.params.id]
    );
    if (r.rowCount === 0) return res.status(404).json({ erro: 'Inscrição não encontrada' });
    res.json(r.rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Falha ao marcar como pago' });
  }
});

// Router público das inscrições (depois das rotas protegidas)
app.use('/api/inscricoes', inscricoesRouter);

// ---- Testes ----
app.use('/api/testes', testesRouter(pool, { verificarProfessor, verificarAluno }));
app.use('/api/testes-atribuidos', atribuicoesRouter(pool, { verificarProfessor, verificarAluno }));

app.get('/api/resultados-testes', verificarProfessor, async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT r.id, r.aluno, r.nota, r.acertos, r.total, r.criado_em,
              t.titulo, t.nivel, t.competencia, t.nota_minima
       FROM resultados r JOIN testes t ON t.id = r.teste_id
       ORDER BY r.criado_em DESC
       LIMIT 200`
    );
    res.json(r.rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Falha ao carregar resultados' });
  }
});

// ---- Biblioteca ----
app.use('/api/biblioteca', bibliotecaRouter(pool, { verificarProfessor }));

// ---- Professores (só admin) ----
app.use('/api/professores', verificarAdmin, professoresRouter);

// ---- Professor / admin ----
app.post('/api/alunos', verificarProfessor, criarAluno);
app.patch('/api/aulas/:id', verificarProfessor, atualizarAula);
app.use('/api/professor', verificarProfessor, professorRouter);
app.use('/api/alunos', verificarProfessor, alunosRouter);

// ---- Routers genéricos ----
app.use('/api/submissoes', submissoesRouter);
app.use('/api/aulas', aulasRouter);
app.use('/api/materiais', materiaisRouter);
app.use('/api/aluno', resultadoRouter);
app.use('/api', certificadoRouter);

// ---- Correção com IA ----
app.post('/api/corrigir', limiteIA, async (req, res) => {
  const { texto, nivel } = req.body || {};
  if (!texto || !nivel) {
    return res.status(400).json({ erro: 'Texto e nível são obrigatórios' });
  }
  try {
    const resultado = await corrigirComIA(texto, nivel);
    if (!resultado) return res.status(500).json({ erro: 'Erro ao corrigir o texto' });
    res.json(resultado);
  } catch (err) {
    console.error('Erro em /api/corrigir:', err);
    res.status(500).json({ erro: 'Erro ao corrigir o texto' });
  }
});

/* ===== Frontend (build do React) ===== */
app.use(express.static(path.join(__dirname, 'dist')));

app.get('/*splat', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

/* ===== Arranque ===== */
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Servidor a correr em http://localhost:${PORT}`);
  });
}

export default app;