import { Router } from 'express';
import pool from './db.js';

const router = Router();
const idValido = (v) => Number.isInteger(Number(v)) && Number(v) > 0;

router.get('/alunos', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT id, nome, email, nivel_cefr FROM alunos WHERE ativo = true ORDER BY nome'
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao carregar alunos' });
  }
});

/* ---- Aulas ---- */
router.get('/aulas', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, aluno, data, nivel, tema, link, concluida, nota
         FROM aulas ORDER BY data DESC`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao carregar aulas' });
  }
});

router.post('/aulas', async (req, res) => {
  const aluno = String(req.body?.aluno || '').trim();
  const tema = String(req.body?.tema || '').trim().slice(0, 200);
  const nivel = String(req.body?.nivel || '').slice(0, 5);
  const link = req.body?.link ? String(req.body.link).slice(0, 500) : null;
  const data = new Date(req.body?.data);
  if (!aluno || !tema || Number.isNaN(data.getTime())) {
    return res.status(400).json({ error: 'Dados da aula inválidos' });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO aulas (aluno, data, nivel, tema, link, concluida)
       VALUES ($1, $2, $3, $4, $5, false) RETURNING id`,
      [aluno, data.toISOString(), nivel, tema, link]
    );
    res.status(201).json({ id: rows[0].id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao criar aula' });
  }
});

router.put('/aulas/:id', async (req, res) => {
  if (!idValido(req.params.id)) return res.status(400).json({ error: 'Id inválido' });
  try {
    await pool.query('UPDATE aulas SET concluida = $1 WHERE id = $2', [
      Boolean(req.body?.concluida),
      Number(req.params.id),
    ]);
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao atualizar aula' });
  }
});

router.delete('/aulas/:id', async (req, res) => {
  if (!idValido(req.params.id)) return res.status(400).json({ error: 'Id inválido' });
  try {
    await pool.query('DELETE FROM aulas WHERE id = $1', [Number(req.params.id)]);
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao apagar aula' });
  }
});

/* ---- Avaliações ---- */
router.get('/avaliacoes', async (req, res) => {
  const aluno = String(req.query.aluno || '').trim().toLowerCase();
  if (!aluno) return res.json([]);
  try {
    const { rows } = await pool.query(
      `SELECT id, aluno, data, notas, comentario
         FROM avaliacoes WHERE LOWER(aluno) = $1 ORDER BY data DESC`,
      [aluno]
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao carregar avaliações' });
  }
});

router.post('/avaliacoes', async (req, res) => {
  const aluno = String(req.body?.aluno || '').trim().toLowerCase();
  const notas = req.body?.notas;
  const comentario = String(req.body?.comentario || '').slice(0, 1000);
  if (!aluno || !notas || typeof notas !== 'object') {
    return res.status(400).json({ error: 'Dados inválidos' });
  }
  for (const v of Object.values(notas)) {
    const n = Number(v);
    if (Number.isNaN(n) || n < 0 || n > 10) {
      return res.status(400).json({ error: 'Notas devem estar entre 0 e 10' });
    }
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO avaliacoes (aluno, data, notas, comentario)
       VALUES ($1, NOW(), $2, $3) RETURNING id`,
      [aluno, JSON.stringify(notas), comentario]
    );
    res.status(201).json({ id: rows[0].id });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao guardar avaliação' });
  }
});

router.delete('/avaliacoes/:id', async (req, res) => {
  if (!idValido(req.params.id)) return res.status(400).json({ error: 'Id inválido' });
  try {
    await pool.query('DELETE FROM avaliacoes WHERE id = $1', [Number(req.params.id)]);
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Erro ao apagar avaliação' });
  }
});

export default router;