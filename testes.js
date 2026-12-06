// testes.js (ES modules) - colocar ao lado do server.js
import express from "express";

const normalizar = (s) =>
  String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");

function estaCerta(pergunta, resposta) {
  const aceites = pergunta.resposta_certa.split("|").map(normalizar);
  return aceites.includes(normalizar(resposta));
}

// pool = o mesmo pool/cliente que já usas nas outras rotas (precisa de .query(texto, params))
export default function testesRouter(pool) {
  const router = express.Router();
  router.use(express.json());

  // GET /api/testes?nivel=A1&competencia=Grammar
  router.get("/", async (req, res) => {
    try {
      const { nivel, competencia } = req.query;
      const r = await pool.query(
        `SELECT id, nivel, competencia, titulo, nota_minima FROM testes
         WHERE ($1::text IS NULL OR nivel = $1)
           AND ($2::text IS NULL OR competencia = $2)
         ORDER BY nivel, competencia, titulo`,
        [nivel || null, competencia || null]
      );
      res.json(r.rows);
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: "Falha ao carregar testes" });
    }
  });

  // GET /api/testes/resultados?aluno=Telma  (tem de vir antes de /:id)
  router.get("/resultados", async (req, res) => {
    try {
      const aluno = req.query.aluno;
      if (!aluno) return res.status(400).json({ erro: "Falta o aluno" });
      const r = await pool.query(
        `SELECT r.id, r.nota, r.acertos, r.total, r.criado_em,
                t.titulo, t.nivel, t.competencia, t.nota_minima
         FROM resultados r JOIN testes t ON t.id = r.teste_id
         WHERE r.aluno = $1 ORDER BY r.criado_em DESC`,
        [aluno]
      );
      res.json(r.rows);
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: "Falha ao carregar resultados" });
    }
  });

  // GET /api/testes/:id  (sem as respostas certas)
  router.get("/:id", async (req, res) => {
    try {
      const t = await pool.query("SELECT * FROM testes WHERE id = $1", [req.params.id]);
      if (!t.rows.length) return res.status(404).json({ erro: "Teste não encontrado" });
      const p = await pool.query(
        `SELECT id, ordem, tipo, enunciado, opcoes FROM perguntas
         WHERE teste_id = $1 ORDER BY ordem, id`,
        [req.params.id]
      );
      res.json({ ...t.rows[0], perguntas: p.rows });
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: "Falha ao carregar o teste" });
    }
  });

  // POST /api/testes/:id/submeter  body: { aluno, respostas: { [perguntaId]: "texto" } }
  router.post("/:id/submeter", async (req, res) => {
    try {
      const { aluno, respostas = {} } = req.body || {};
      if (!aluno) return res.status(400).json({ erro: "Falta o aluno" });

      const t = await pool.query("SELECT * FROM testes WHERE id = $1", [req.params.id]);
      if (!t.rows.length) return res.status(404).json({ erro: "Teste não encontrado" });

      const p = await pool.query(
        "SELECT * FROM perguntas WHERE teste_id = $1 ORDER BY ordem, id",
        [req.params.id]
      );

      let acertos = 0;
      const detalhes = p.rows.map((q) => {
        const dada = respostas[q.id] ?? "";
        const correta = estaCerta(q, dada);
        if (correta) acertos++;
        return {
          id: q.id,
          correta,
          resposta_dada: dada,
          resposta_certa: q.resposta_certa.split("|")[0],
          explicacao: q.explicacao,
        };
      });

      const total = p.rows.length;
      const nota = total ? Math.round((acertos / total) * 100) : 0;

      await pool.query(
        `INSERT INTO resultados (aluno, teste_id, nota, acertos, total, respostas)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [aluno, req.params.id, nota, acertos, total, JSON.stringify(respostas)]
      );

      res.json({
        nota,
        acertos,
        total,
        aprovado: nota >= t.rows[0].nota_minima,
        nota_minima: t.rows[0].nota_minima,
        detalhes,
      });
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: "Falha ao corrigir o teste" });
    }
  });

  return router;
}