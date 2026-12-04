// routes/login.js  (Node + Express, CommonJS)
// Uso no servidor principal:
//   const loginRouter = require('./routes/login');
//   app.use('/api', loginRouter);
require('dotenv').config();
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db'); // ajuste: o seu db.js deve exportar o pool do pg

const router = express.Router();

// Contas guardadas no .env
const CONTAS_ENV = [
  {
    papel: 'admin',
    email: process.env.ADMIN_EMAIL,
    hash: process.env.ADMIN_PASSWORD_HASH,
  },
  {
    papel: 'professor',
    email: process.env.PROFESSOR_EMAIL,
    hash: process.env.PROFESSOR_PASSWORD_HASH,
  },
  {
    papel: 'aluno',
    email: process.env.ALUNO_EMAIL,
    hash: process.env.ALUNO_PASSWORD_HASH,
  },
];
console.log(CONTAS_ENV.map(c => ({ papel: c.papel, temEmail: !!c.email, temHash: !!c.hash })));
function gerarToken(utilizador) {
  return jwt.sign(
    { id: utilizador.id || null, email: utilizador.email, papel: utilizador.papel },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );
}

router.post('/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email e palavra-passe são obrigatórios' });
    }

    // 1) Admin, professor e aluno definidos no .env
    const conta = CONTAS_ENV.find(
      (c) => c.email && c.hash && c.email.trim().toLowerCase() === email
    );

    if (conta) {
      const ok = await bcrypt.compare(password, conta.hash);
      if (!ok) {
        return res.status(401).json({ error: 'Email ou palavra-passe inválidos' });
      }
      const utilizador = { email, papel: conta.papel };
      return res.json({ token: gerarToken(utilizador), papel: conta.papel });
    }

    // 2) Alunos guardados na base de dados
    const { rows } = await pool.query(
      'SELECT id, nome, email, password_hash, ativo FROM alunos WHERE LOWER(email) = $1',
      [email]
    );
    const aluno = rows[0];

    if (!aluno || !aluno.ativo) {
      return res.status(401).json({ error: 'Email ou palavra-passe inválidos' });
    }

    const ok = await bcrypt.compare(password, aluno.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Email ou palavra-passe inválidos' });
    }

    const utilizador = { id: aluno.id, email: aluno.email, papel: 'aluno' };
    return res.json({ token: gerarToken(utilizador), papel: 'aluno', nome: aluno.nome });
  } catch (err) {
    console.error('Erro no login:', err);
    return res.status(500).json({ error: 'Erro no servidor' });
  }
});

module.exports = router;