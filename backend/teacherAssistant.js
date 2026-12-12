import express from 'express';
import pool from './db.js';
import { verificarToken } from './auth.js';

const router = express.Router();    // o mesmo do Admin

router.get('/desempenho', verificarToken, async (req, res) => {
  try {
    const alunos = await pool.query(`
      SELECT a.id, a.nome,
             COUNT(r.id) AS tentativas,
             ROUND(100.0 * SUM(r.acertos) / NULLIF(SUM(r.total), 0)) AS media,
             MAX(r.data_criacao) AS ultimo
      FROM alunos a
      LEFT JOIN resultados r ON r.aluno_id = a.id
      GROUP BY a.id, a.nome
      ORDER BY media ASC NULLS FIRST
    `);
    const topicos = await pool.query(`
      SELECT topico,
             ROUND(100.0 * SUM(acertos) / NULLIF(SUM(total), 0)) AS media,
             COUNT(*) AS tentativas
      FROM resultados
      GROUP BY topico
      ORDER BY media ASC
      LIMIT 5
    `);
    res.json({ alunos: alunos.rows, topicosFracos: topicos.rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: 'Erro ao obter desempenho' });
  }
});

export default router;