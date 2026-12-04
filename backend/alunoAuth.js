import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db from './db.js';

const SECRET = process.env.JWT_SECRET;

// Login do aluno (email + password)
export async function loginAluno(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({ error: 'Email e password obrigatórios' });
  }

  try {
    const { rows } = await db.query(
      'SELECT * FROM alunos WHERE LOWER(email) = LOWER($1)',
      [String(email).trim()]
    );
    const aluno = rows[0];
    console.log('Aluno encontrado?', !!aluno,'| tem hash?', !!aluno?.password_hash);
console.log('FALHA 1: utilizador não encontrado', email);
    if (!aluno || !aluno.password_hash) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    if (aluno.ativo === false) {
      return res.status(403).json({ error: 'Conta desativada' });
    }

    const valido = await bcrypt.compare(password, aluno.password_hash);
    console.log('Password correta?', valido);
console.log('FALHA 1: utilizador não encontrado');
    if (!valido) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }

    const token = jwt.sign(
      { id: aluno.id, email: aluno.email, tipo: 'aluno' },
      SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      token,
      aluno: {
        id: aluno.id,
        nome: aluno.nome,
        email: aluno.email,
        nivel_cefr: aluno.nivel_cefr,
      },
    });
  } catch (err) {
    console.error('ERRO LOGIN ALUNO:', err);
    res.status(500).json({ error: 'Erro no servidor' });
  }
}

// Define/altera a password de um aluno
export async function definirPasswordAluno(req, res) {
  const { id } = req.params;
  const { password } = req.body || {};

  if (!password || password.length < 3) {
    return res.status(400).json({ error: 'Password inválida' });
  }

  try {
    const hash = await bcrypt.hash(password, 10);
    await db.query('UPDATE alunos SET password_hash = $1 WHERE id = $2', [hash, id]);
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro ao definir password' });
  }
}

// Perfil do aluno autenticado
export async function meuPerfil(req, res) {
  try {
    const { rows } = await db.query(
      'SELECT id, nome, email, nivel_cefr, telefone FROM alunos WHERE id = $1',
      [req.aluno.id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Aluno não encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Erro no servidor' });
  }
}

// Middleware: verifica o token do aluno
export function verificarAluno(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Sem token' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const dados = jwt.verify(token, SECRET);
    if (dados.tipo !== 'aluno') {
      return res.status(403).json({ error: 'Acesso negado' });
    }
    req.aluno = dados;
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido' });
  }
}