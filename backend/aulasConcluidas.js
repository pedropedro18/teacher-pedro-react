import express from 'express';
import db from './db.js';
import { verificarAluno } from './alunoAuth.js';

const router = express.Router();

const ORDEM = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const AULAS_POR_NIVEL = 5;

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

// Marca uma aula como concluída (e sobe de nível se completou o nível)
router.post('/', verificarAluno, async (req, res) => {
  const { nivel, aula } = req.body || {};
  if (!nivel || !aula) {
    return res.status(400).json({ erro: 'Nível e aula são obrigatórios' });
  }
  const nivelUp = String(nivel).toUpperCase();
  try {
    await db.query(
      `INSERT INTO aulas_concluidas (aluno_id, nivel, aula)
       VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING`,
      [req.aluno.id, nivelUp, String(aula)]
    );

    // Conta as aulas diferentes concluídas neste nível
    const { rows } = await db.query(
      `SELECT COUNT(DISTINCT aula)::int AS total
       FROM aulas_concluidas
       WHERE aluno_id = $1 AND nivel = $2`,
      [req.aluno.id, nivelUp]
    );

    const idx = ORDEM.indexOf(nivelUp);
    const proximo = ORDEM[idx + 1];

    if (rows[0].total >= AULAS_POR_NIVEL && proximo) {
      // Só sobe se o aluno ainda estiver neste nível
      const up = await db.query(
        `UPDATE alunos SET nivel_cefr = $1
         WHERE id = $2 AND UPPER(nivel_cefr) = $3
         RETURNING nivel_cefr`,
        [proximo, req.aluno.id, nivelUp]
      );
      if (up.rowCount > 0) {
        return res.json({ ok: true, subiu: true, novoNivel: proximo });
      }
    }

    res.json({ ok: true, subiu: false });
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