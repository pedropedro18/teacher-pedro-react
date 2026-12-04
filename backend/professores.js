import express from 'express';
import bcrypt from 'bcryptjs';
import pool from './db.js';

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, nome, email FROM utilizadores WHERE papel = 'professor' ORDER BY nome`
    );
    res.json(rows);
  } catch (e) {
    console.error('listar professores:', e);
    res.status(500).json({ error: 'Erro ao listar professores' });
  }
});

router.post('/', async (req, res) => {
  const nome = String(req.body?.nome || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (nome.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 6) {
    return res.status(400).json({ error: 'Dados inválidos (password mínimo 6)' });
  }
  try {
    const dup = await pool.query('SELECT 1 FROM utilizadores WHERE LOWER(email) = $1', [email]);
    if (dup.rows.length) return res.status(409).json({ error: 'Email já existe' });
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO utilizadores (nome, email, password_hash, role, papel)
       VALUES ($1, $2, $3, 'professor', 'professor') RETURNING id, nome, email`,
      [nome, email, hash]
    );
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error('criar professor:', e);
    res.status(500).json({ error: 'Erro ao criar professor' });
  }
});

router.put('/:id/password', async (req, res) => {
  const id = Number(req.params.id);
  const password = String(req.body?.password || '');
  if (!Number.isInteger(id) || password.length < 6) {
    return res.status(400).json({ error: 'Dados inválidos' });
  }
  try {
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      `UPDATE utilizadores SET password_hash = $1 WHERE id = $2 AND papel = 'professor'`,
      [hash, id]
    );
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao mudar password' });
  }
});

router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Id inválido' });
  try {
    await pool.query(`DELETE FROM utilizadores WHERE id = $1 AND papel = 'professor'`, [id]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao apagar' });
  }
});

export default router;