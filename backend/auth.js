// Substitui o teu ficheiro de auth atual (mantém os nomes login e verificarToken).
// Instalar: npm i express-rate-limit   (jsonwebtoken e bcryptjs já tens)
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

/* ---------- Limite de tentativas (usar nas rotas de login) ---------- */
export const limiteLogin = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Demasiadas tentativas. Espera um minuto.' },
});

/* ---------- Admin (o teu login, agora com "papel" no token) ---------- */
export async function login(req, res) {
  const { email, password } = req.body || {};
  const emailLimpo = (email || '').trim().toLowerCase();

  if (!ADMIN_EMAIL || emailLimpo !== ADMIN_EMAIL) {
    return res.status(401).json({ error: 'Credenciais inválidas' });
  }

  const valid = await bcrypt.compare(password || '', ADMIN_PASSWORD_HASH);
  if (!valid) {
    return res.status(401).json({ error: 'Credenciais inválidas' });
  }

  const token = jwt.sign({ email: emailLimpo, papel: 'admin' }, SECRET, { expiresIn: '7d' });
  res.json({ token });
}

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

// Protege as rotas de admin (as que já usam verificarToken continuam a funcionar)
export function verificarToken(req, res, next) {
  const decoded = lerToken(req);
  if (!decoded) return res.status(401).json({ error: 'Token inválido ou em falta' });
  if (decoded.papel !== 'admin') return res.status(403).json({ error: 'Sem permissão' });
  req.user = decoded;
  next();
}

/* ---------- Alunos ---------- */
// Protege as rotas do aluno; o nome vem do token, nunca do pedido
export function verificarAluno(req, res, next) {
  const decoded = lerToken(req);
  if (!decoded || decoded.papel !== 'aluno') {
    return res.status(401).json({ error: 'Sessão inválida' });
  }
  req.aluno = decoded; // { id, nome, papel }
  next();
}

// POST { chave } com a chave no formato "id.segredo"
export async function loginAluno(req, res) {
  const chave = String(req.body?.chave || '').trim();
  if (!chave || chave.length > 100) {
    return res.status(400).json({ error: 'Chave inválida' });
  }

  const [id, segredo] = chave.split('.');
  if (!/^\d+$/.test(id || '') || !segredo) {
    return res.status(401).json({ error: 'Chave incorreta' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT id, nome, chave_hash FROM alunos WHERE id = $1',
      [id]
    );
    const aluno = rows[0];
    const ok = aluno?.chave_hash ? await bcrypt.compare(segredo, aluno.chave_hash) : false;
    if (!ok) return res.status(401).json({ error: 'Chave incorreta' });

    const token = jwt.sign(
      { id: aluno.id, nome: aluno.nome, papel: 'aluno' },
      SECRET,
      { expiresIn: '7d' }
    );
    res.json({ token, nome: aluno.nome });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro no servidor' });
  }
}

// Admin cria aluno. POST { nome }. A chave aparece UMA vez; na base fica só o hash.
export async function criarAluno(req, res) {
  const nome = String(req.body?.nome || '').trim();
  if (nome.length < 2 || nome.length > 80) {
    return res.status(400).json({ error: 'Nome inválido' });
  }
  try {
    const ins = await pool.query('INSERT INTO alunos (nome) VALUES ($1) RETURNING id', [nome]);
    const id = ins.rows[0].id;
    const segredo = crypto.randomBytes(12).toString('base64url');
    const hash = await bcrypt.hash(segredo, 10);
    await pool.query('UPDATE alunos SET chave_hash = $1 WHERE id = $2', [hash, id]);
    res.status(201).json({ id, nome, chave: `${id}.${segredo}` });
  } catch (e) {
    console.error(e);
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