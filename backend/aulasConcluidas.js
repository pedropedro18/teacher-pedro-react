import express from 'express';
import db from './db.js';
import { verificarAluno } from './alunoAuth.js';

const router = express.Router();

/*
  Corre isto uma vez na base de dados:

  CREATE TABLE IF NOT EXISTS aulas_vistas (
    aluno_id INTEGER NOT NULL,
    nivel    TEXT NOT NULL,
    aula     TEXT NOT NULL,
    PRIMARY KEY (aluno_id, nivel, aula)
  );
*/

// ---------- AULAS VISTAS ----------

// Lista as aulas vistas do aluno autenticado
router.get('/vistas', verificarAluno, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT nivel, aula FROM aulas_vistas WHERE aluno_id = $1',
      [req.aluno.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar aulas vistas' });
  }
});

// Regista que o aluno ouviu a leitura / abriu a aula
router.post('/vista', verificarAluno, async (req, res) => {
  const { nivel, aula } = req.body || {};
  if (!nivel || !aula) {
    return res.status(400).json({ erro: 'Nível e aula são obrigatórios' });
  }
  try {
    await db.query(
      `INSERT INTO aulas_vistas (aluno_id, nivel, aula)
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

// ---------- AULAS CONCLUÍDAS ----------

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

// Marca uma aula como concluída (já não muda o nível)
router.post('/', verificarAluno, async (req, res) => {
  const { nivel, aula } = req.body || {};
  if (!nivel || !aula) {
    return res.status(400).json({ erro: 'Nível e aula são obrigatórios' });
  }
  const nivelUp = String(nivel).toUpperCase();
  try {
    // Só pode concluir se já ouviu a leitura ou abriu a aula
    const vista = await db.query(
      'SELECT 1 FROM aulas_vistas WHERE aluno_id = $1 AND nivel = $2 AND aula = $3',
      [req.aluno.id, nivelUp, String(aula)]
    );
    if (vista.rowCount === 0) {
      return res.status(403).json({
        erro: 'Ouve a leitura ou abre a aula antes de marcar como concluída',
      });
    }

    await db.query(
      `INSERT INTO aulas_concluidas (aluno_id, nivel, aula)
       VALUES ($1, $2, $3)
       ON CONFLICT DO NOTHING`,
      [req.aluno.id, nivelUp, String(aula)]
    );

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