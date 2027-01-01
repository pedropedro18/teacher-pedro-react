// backend/auth.js — substitui o ficheiro atual (mantém os nomes exportados).
// Instalar: npm i express-rate-limit jsonwebtoken bcryptjs
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import rateLimit from 'express-rate-limit';
import pool from './db.js'; // ajusta: o teu Pool do "pg" (Neon)
const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 32) {
  throw new Error('JWT_SECRET em falta ou com menos de 32 caracteres');
}

const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const ADMIN_PASSWORD_HASH = (process.env.ADMIN_PASSWORD_HASH || '').trim();
const PROF_EMAIL = (process.env.PROFESSOR_EMAIL || '').trim().toLowerCase();
const PROF_HASH = (process.env.PROFESSOR_PASSWORD_HASH || '').trim();

/* ---------- Limite de tentativas (usar nas rotas de login) ---------- */
export const limiteLogin = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Demasiadas tentativas. Espera um minuto.' },
});

/* ---------- Login unificado: admin, professor e aluno ---------- */
export async function login(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password || email.length > 200 || password.length > 100) {
    return res.status(400).json({ error: 'Email e palavra-passe obrigatórios' });
  }

  try {
    // 1) Contas definidas no .env (admin e professor)
    const contas = [
      { papel: 'admin', email: ADMIN_EMAIL, hash: ADMIN_PASSWORD_HASH },
      { papel: 'professor', email: PROF_EMAIL, hash: PROF_HASH },
    ];
    const conta = contas.find((c) => c.email && c.hash && c.email === email);

    if (conta) {
      const ok = await bcrypt.compare(password, conta.hash);
      if (!ok) return res.status(401).json({ error: 'Credenciais inválidas' });
      const token = jwt.sign({ email, papel: conta.papel, gestor: conta.papel === 'admin' && email === ADMIN_EMAIL }, SECRET, { expiresIn: '7d' });
      return res.json({ token, papel: conta.papel, gestor: conta.papel === 'admin' && email === ADMIN_EMAIL});
    }
// Admins e professores guardados na base de dados
    const u = (await pool.query(
      'SELECT id, nome, email, papel, password_hash FROM utilizadores WHERE LOWER(email) = $1',
      [email]
    )).rows[0];

    if (u && ['admin', 'professor'].includes(u.papel)) {
      const certo = u.password_hash ? await bcrypt.compare(password, u.password_hash) : false;
      if (!certo) return res.status(401).json({ error: 'Credenciais inválidas' });
      const token = jwt.sign(
        { id: u.id, nome: u.nome, email, papel: u.papel, gestor: false },
        SECRET,
        { expiresIn: '7d' }
      );
      return res.json({ token, papel: u.papel, nome: u.nome, gestor: false });
    }
    // 2) Alunos guardados na base de dados
    const { rows } = await pool.query(
      `SELECT id, nome, email, nivel_cefr, password_hash
         FROM alunos
        WHERE LOWER(email) = $1 AND ativo = true`,
      [email]
    );
    const a = rows[0];
    const ok = a?.password_hash ? await bcrypt.compare(password, a.password_hash) : false;
    if (!ok) return res.status(401).json({ error: 'Credenciais inválidas' });

    const token = jwt.sign(
      { id: a.id, nome: a.nome, papel: 'aluno', tipo: 'aluno' },
      SECRET,
      { expiresIn: '7d' }
    );
    return res.json({
      token,
      papel: 'aluno',
      nome: a.nome,
      aluno: { id: a.id, nome: a.nome, email: a.email, nivel_cefr: a.nivel_cefr },
    });
  } catch (e) {
    console.error('login:', e);
    return res.status(500).json({ error: 'Erro no servidor' });
  }
}

/* ---------- Leitura/validação de token ---------- */
function lerToken(req) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return null;
  try {
    return jwt.verify(token, SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

// Protege as rotas de admin/professor (CORRIGIDO: payload -> decoded)
export function verificarToken(req, res, next) {
  const decoded = lerToken(req);
  if (!decoded) return res.status(401).json({ error: 'Token inválido ou em falta' });
  if (!['admin', 'professor'].includes(decoded.papel)) {
    return res.status(403).json({ error: 'Sem permissão' });
  }
  req.user = decoded;
  next();
}

// Só admin
export function verificarAdmin(req, res, next) {
  const d = lerToken(req);
  if (!d || d.papel !== 'admin') {
    return res.status(401).json({ error: 'Sessão inválida' });
  }
  req.user = d;
  next();
}

// Protege as rotas de professor (aceita professor E admin)
export function verificarProfessor(req, res, next) {
  const d = lerToken(req);
  if (!d || !['professor', 'admin'].includes(d.papel)) {
    return res.status(401).json({ error: 'Sessão inválida' });
  }
  req.user = d;
  next();
}

// Protege as rotas do aluno; o nome vem do token, nunca do pedido
export function verificarAluno(req, res, next) {
  const decoded = lerToken(req);
  if (!decoded || (decoded.papel !== 'aluno' && decoded.tipo !== 'aluno')) {
    return res.status(401).json({ error: 'Sessão inválida' });
  }
  req.aluno = decoded; // { id, nome, papel, tipo }
  next();
}

/* ---------- Logins separados (continuam a funcionar) ---------- */
export async function loginProfessor(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const ok =
    PROF_EMAIL && PROF_HASH && email === PROF_EMAIL &&
    (await bcrypt.compare(password, PROF_HASH));
  if (!ok) return res.status(401).json({ error: 'Credenciais inválidas' });
  const token = jwt.sign({ email, papel: 'professor' }, SECRET, { expiresIn: '7d' });
  res.json({ token });
}

export async function loginAluno(req, res) {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password || email.length > 200 || password.length > 100) {
    return res.status(400).json({ error: 'Email e palavra-passe obrigatórios' });
  }

  try {
    const { rows } = await pool.query(
      `SELECT id, nome, email, nivel_cefr, password_hash
         FROM alunos
        WHERE LOWER(email) = $1 AND ativo = true`,
      [email]
    );
    const a = rows[0];
    const ok = a?.password_hash ? await bcrypt.compare(password, a.password_hash) : false;
    if (!ok) return res.status(401).json({ error: 'Email ou palavra-passe inválidos' });

    const token = jwt.sign(
      { id: a.id, nome: a.nome, papel: 'aluno', tipo: 'aluno' },
      SECRET,
      { expiresIn: '7d' }
    );
    res.json({
      token,
      nome: a.nome,
      aluno: { id: a.id, nome: a.nome, email: a.email, nivel_cefr: a.nivel_cefr },
    });
  } catch (e) {
    console.error('loginAluno:', e);
    res.status(500).json({ error: 'Erro no servidor' });
  }
}

/* ---------- Criar aluno ---------- */
// POST { nome, email, password? [, nivel_cefr, telefone, idade] }
// Se não enviares password, é gerada uma. Aparece UMA vez; na base fica só o hash.
export async function criarAluno(req, res) {
  const nome = String(req.body?.nome || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (nome.length < 2 || nome.length > 80) {
    return res.status(400).json({ error: 'Nome inválido' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ error: 'Email inválido' });
  }

  const password = String(req.body?.password || '') || crypto.randomBytes(9).toString('base64url');
  if (password.length < 6 || password.length > 100) {
    return res.status(400).json({ error: 'A palavra-passe deve ter entre 6 e 100 caracteres' });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO alunos (nome, email, password_hash, nivel_cefr, telefone, idade, ativo)
       VALUES ($1, $2, $3, $4, $5, $6, true)
       RETURNING id`,
      [
        nome,
        email,
        hash,
        req.body?.nivel_cefr || null,
        req.body?.telefone || null,
        req.body?.idade || null,
      ]
    );
    res.status(201).json({ id: rows[0].id, nome, email, password });
  } catch (e) {
    console.error('criarAluno:', e);
    res.status(500).json({ error: 'Não foi possível criar o aluno' });
  }
}

/* ---------- Aulas ---------- */
export async function minhasAulas(req, res) {
  try {
    const { rows } = await pool.query(
      `SELECT id, data, nivel, tema, link, concluida, nota
         FROM aulas WHERE aluno = $1 ORDER BY data ASC`,
      [req.aluno.nome]
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao carregar aulas' });
  }
}

// Admin: PATCH { concluida, nota }
export async function atualizarAula(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id inválido' });
  const concluida = Boolean(req.body?.concluida);
  const nota = String(req.body?.nota || '').slice(0, 500);
  try {
    await pool.query('UPDATE aulas SET concluida = $1, nota = $2 WHERE id = $3', [concluida, nota, id]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao atualizar' });
  }
}
export function verificarGestor(req, res, next) {
  const d = lerToken(req);
  if (!d || d.papel !== 'admin' || d.email !== ADMIN_EMAIL) {
    return res.status(403).json({ error: 'Só o gestor pode fazer isto' });
  }
  req.user = d;
  next();
}