import express from 'express';
import pool from './db.js';
import { verificarToken } from './auth.js';
const router = express.Router();

// GET /api/aulas?aluno=nome
router.get('/', async (req, res) => {
  try {
    const aluno = String(req.query.aluno || '').trim().toLowerCase();
    if (!aluno) return res.json([]);

    const { rows } = await pool.query(
      'SELECT id, data, nivel, tema, link, concluida FROM aulas WHERE aluno = $1 ORDER BY data',
      [aluno]
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro ao carregar aulas',detalhes: e.message });
  }
  // PUT /api/aulas/:id/concluida  (só professor/admin)
router.put('/:id/concluida', verificarToken, async (req, res) => {
  try {
    const concluida = req.body?.concluida !== false;
    const { rowCount } = await pool.query(
      'UPDATE aulas SET concluida = $1 WHERE id = $2',
      [concluida, req.params.id]
    );
    if (rowCount === 0) return res.status(404).json({ erro: 'Aula não encontrada' });
    res.json({ ok: true, concluida });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro ao atualizar aula' });
  }
});
});

export default router;