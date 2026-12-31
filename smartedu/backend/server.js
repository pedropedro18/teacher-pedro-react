require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.get('/api/teste', async (req, res) => {
  try {
    const r = await pool.query('SELECT current_database() AS base');
    res.json({ ok: true, base: r.rows[0].base });
  } catch (erro) {
    console.error(erro.message);
    res.status(500).json({ ok: false });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { email, senha } = req.body || {};
    if (!email || !senha) {
      return res.status(400).json({ erro: 'Preencha email e senha' });
    }
    const r = await pool.query(
      'SELECT * FROM utilizadores WHERE email = $1',
      [email.toLowerCase()]
    );
    const u = r.rows[0];
    if (!u || !(await bcrypt.compare(senha, u.senha_hash))) {
      return res.status(401).json({ erro: 'Email ou senha incorretos' });
    }
    const token = jwt.sign(
      { id: u.id, papel: u.papel, escola_id: u.escola_id },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );
    res.json({ token, utilizador: { nome: u.nome, papel: u.papel } });
  } catch (erro) {
    console.error(erro.message);
    res.status(500).json({ erro: 'Erro no servidor' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Servidor na porta ' + PORT));