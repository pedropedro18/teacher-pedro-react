import express from 'express';
import db from './db.js';
import { verificarAluno } from './alunoAuth.js';

const router = express.Router();

// Lista as aulas concluídas do aluno autenticado
router.get('/', verificarAluno, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT nivel, aula FROM aulas_concluidas WHERE aluno_id = $1',
      [req.aluno.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar aulas concluídas' });
  }
});

// Marca uma aula como concluída
router.post('/', verificarAluno, async (req, res) => {
  const { nivel, aula } = req.body || {};
  if (!nivel || !aula) {
    return res.status(400).json({ erro: 'Nível e aula são obrigatórios' });
  }
  try {
    await db.query(
      `INSERT INTO aulas_concluidas (aluno_id, nivel, aula)
       VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING`,
      [req.aluno.id, String(nivel).toUpperCase(), String(aula)]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao guardar' });
  }
});

// Desmarca uma aula
router.delete('/', verificarAluno, async (req, res) => {
  const { nivel, aula } = req.body || {};
  try {
    await db.query(
      'DELETE FROM aulas_concluidas WHERE aluno_id = $1 AND nivel = $2 AND aula = $3',
      [req.aluno.id, String(nivel).toUpperCase(), String(aula)]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao remover' });
  }
});

export default router;