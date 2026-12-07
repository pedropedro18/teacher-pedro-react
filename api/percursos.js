const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verificarTokenAluno } = require('../auth');

// Percurso de um nível, com estado de cada lição
router.get('/percurso/:nivel', verificarTokenAluno, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id AS unidade_id, u.ordem AS u_ordem, u.titulo AS u_titulo,
              u.descricao, l.id, l.ordem, l.titulo, l.tipo,
              (p.licao_id IS NOT NULL) AS concluida
       FROM unidades u
       LEFT JOIN licoes l ON l.unidade_id = u.id
       LEFT JOIN progresso p ON p.licao_id = l.id AND p.aluno_id = $2
       WHERE u.nivel = $1
       ORDER BY u.ordem, l.ordem`,
      [req.params.nivel.toUpperCase(), req.aluno.id]
    );

    const unidades = [];
    let proxima = null;
    for (const r of rows) {
      let u = unidades.find(x => x.id === r.unidade_id);
      if (!u) {
        u = { id: r.unidade_id, titulo: r.u_titulo, descricao: r.descricao, licoes: [] };
        unidades.push(u);
      }
      if (r.id) {
        u.licoes.push({ id: r.id, titulo: r.titulo, tipo: r.tipo, concluida: r.concluida });
        if (!r.concluida && !proxima) proxima = r.id;
      }
    }
    res.json({ unidades, proxima });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro ao carregar o percurso' });
  }
});

// Conteúdo de uma lição
router.get('/licoes/:id', verificarTokenAluno, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM licoes WHERE id = $1', [req.params.id]);
  if (!rows.length) return res.status(404).json({ erro: 'Lição não encontrada' });
  res.json(rows[0]);
});

// Marcar como concluída
router.post('/licoes/:id/concluir', verificarTokenAluno, async (req, res) => {
  await pool.query(
    `INSERT INTO progresso (aluno_id, licao_id) VALUES ($1, $2)
     ON CONFLICT DO NOTHING`,
    [req.aluno.id, req.params.id]
  );
  res.json({ ok: true });
});

module.exports = router;