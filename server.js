import 'dotenv/config';
import express from 'express';
import resultadoRouter from './backend/resultado.js';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import alunosRouter from './backend/alunos.js';
import submissoesRouter from './backend/submissoes.js';
import {
  limiteLogin, login, verificarToken,
  loginAluno, verificarAluno, criarAluno,
  minhasAulas, atualizarAula,
  loginProfessor, verificarProfessor,
} from './backend/auth.js';
import { meuPerfil } from './backend/alunoAuth.js';
import certificadoRouter from './backend/certificado.js';
import materiaisRoutes from './backend/materiais.js';
import { corrigirComIA } from './backend/corrigirIA.js';
import aulasRouter from './backend/aulas.js';
import professorRouter from './backend/Professor.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.set('trust proxy', 1); // necessário no Render/Vercel para o limite de tentativas
app.use(cors());
app.use(express.json());

// Admin (têm de vir ANTES dos routers)
app.post('/api/login', limiteLogin, login);
app.post('/api/alunos', verificarToken, criarAluno);
app.patch('/api/aulas/:id', verificarToken, atualizarAula);

// Professor (ANTES dos routers genéricos)
app.post('/api/professor/login', limiteLogin, loginProfessor);
app.use('/api/professor', verificarProfessor, professorRouter);

// Aluno (também ANTES de /api/aluno e /api/alunos)
app.post('/api/aluno/login', limiteLogin, loginAluno);
app.get('/api/aluno/aulas', verificarAluno, minhasAulas);
app.get('/api/alunos/me', verificarAluno, meuPerfil);

// Restantes rotas da API
app.use('/api/submissoes', submissoesRouter);
app.use('/api/alunos', verificarToken, alunosRouter);
app.use('/api', certificadoRouter);
app.use('/api/aluno', resultadoRouter);
app.use('/api/materiais', materiaisRoutes);
app.use('/api/aulas', aulasRouter);

app.post('/api/corrigir', async (req, res) => {
  console.log('ROTA CORRIGIR CHAMADA');
  const { texto, nivel } = req.body;

  if (!texto || !nivel) {
    return res.status(400).json({ erro: 'Texto e nível são obrigatórios' });
  }

  try {
    const resultado = await corrigirComIA(texto, nivel);

    if (!resultado) {
      return res.status(500).json({ erro: 'Erro ao corrigir o texto' });
    }

    res.json(resultado);
  } catch (err) {
    console.error('Erro em /api/corrigir:', err);
    res.status(500).json({ erro: 'Erro ao corrigir o texto' });
  }
});

// Serve os arquivos estáticos do build do React
app.use(express.static(path.join(__dirname, 'dist')));

// Qualquer rota que não seja da API cai no index.html (React Router assume)
app.get('/*splat', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

// Só arranca o servidor localmente; na Vercel o app é usado como função
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Servidor a correr em http://localhost:${PORT}`);
  });
}

export default app;