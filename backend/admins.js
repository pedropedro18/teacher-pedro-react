import express from 'express';
import bcrypt from 'bcryptjs';
import pool from './db.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, nome, email FROM utilizadores WHERE papel = 'admin' ORDER BY nome`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao listar admins' });
  }
});

router.post('/', async (req, res) => {
  const nome = String(req.body?.nome || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (nome.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
    return res.status(400).json({ error: 'Dados inválidos (password mínimo 8)' });
  }
  try {
    const dup = await pool.query('SELECT 1 FROM utilizadores WHERE LOWER(email) = $1', [email]);
    if (dup.rows.length) return res.status(409).json({ error: 'Email já existe' });
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      `INSERT INTO utilizadores (nome, email, password_hash, role, papel)
       VALUES ($1, $2, $3, 'admin', 'admin')`,
      [nome, email, hash]
    );
    res.status(201).json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao criar admin' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await pool.query(`DELETE FROM utilizadores WHERE id = $1 AND papel = 'admin'`, [Number(req.params.id)]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao remover' });
  }
});

export default router;