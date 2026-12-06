import express from 'express';

export default function atribuicoesRouter(pool, { verificarProfessor, verificarAluno }) {
  const router = express.Router();

  // Aluno: testes que ainda tem por fazer
  router.get('/meus', verificarAluno, async (req, res) => {
    const nome = req.aluno?.nome || req.user?.nome || req.query.aluno;
    if (!nome) return res.status(400).json({ erro: 'Aluno não identificado' });
    try {
      const r = await pool.query(
        `SELECT a.id, a.teste_id, a.atribuido_em, t.titulo, t.nivel, t.competencia
         FROM testes_atribuidos a
         JOIN testes t ON t.id = a.teste_id
         WHERE lower(a.aluno) = lower($1)
           AND NOT EXISTS (
             SELECT 1 FROM resultados r
             WHERE lower(r.aluno) = lower(a.aluno)
               AND r.teste_id = a.teste_id
               AND r.criado_em > a.atribuido_em
           )
         ORDER BY a.atribuido_em DESC`,
        [nome]
      );
      res.json(r.rows);
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: 'Falha ao carregar testes enviados' });
    }
  });

  // Professor/admin: lista de atribuições com estado
  router.get('/', verificarProfessor, async (req, res) => {
    try {
      const r = await pool.query(
        `SELECT a.id, a.aluno, a.teste_id, a.atribuido_em,
                t.titulo, t.nivel, t.competencia,
                EXISTS (
                  SELECT 1 FROM resultados r
                  WHERE lower(r.aluno) = lower(a.aluno)
                    AND r.teste_id = a.teste_id
                    AND r.criado_em > a.atribuido_em
                ) AS feito
         FROM testes_atribuidos a
         JOIN testes t ON t.id = a.teste_id
         ORDER BY a.atribuido_em DESC
         LIMIT 200`
      );
      res.json(r.rows);
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: 'Falha ao carregar atribuições' });
    }
  });

  // Professor/admin: atribuir um teste a um aluno
  router.post('/', verificarProfessor, async (req, res) => {
    const { aluno, teste_id } = req.body || {};
    if (!aluno || !teste_id) {
      return res.status(400).json({ erro: 'Aluno e teste são obrigatórios' });
    }
    try {
      const r = await pool.query(
        `INSERT INTO testes_atribuidos (aluno, teste_id)
         VALUES ($1, $2) RETURNING id`,
        [String(aluno).trim(), Number(teste_id)]
      );
      res.status(201).json(r.rows[0]);
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: 'Falha ao atribuir o teste' });
    }
  });

  // Professor/admin: cancelar uma atribuição
  router.delete('/:id', verificarProfessor, async (req, res) => {
    try {
      await pool.query('DELETE FROM testes_atribuidos WHERE id = $1', [req.params.id]);
      res.json({ ok: true });
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: 'Falha ao apagar a atribuição' });
    }
  });

  return router;
}