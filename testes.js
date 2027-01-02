// testes.js (ES modules) - colocar ao lado do server.js
import express from "express";

const NIVEIS = ["A1", "A2", "B1", "B2", "C1", "C2"];
const MINIMO = 60;

const normalizar = (s) =>
  String(s ?? "").trim().toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ").replace(/[.!?]+$/, "");

const estaCerta = (q, resposta) =>
  q.resposta_certa.split("|").map(normalizar).includes(normalizar(resposta));

const texto = (t) => typeof t === "string" && t.trim() !== "";

function valido(b) {
  return b && texto(b.titulo) && texto(b.competencia) && NIVEIS.includes(b.nivel) &&
    Array.isArray(b.perguntas) && b.perguntas.length >= 5 &&
    b.perguntas.every((q) => q && texto(q.tipo) && texto(q.enunciado) && texto(q.resposta_certa) &&
      (!q.opcoes?.length || (Array.isArray(q.opcoes) && q.opcoes.some((o) => estaCerta(q, o)))));
}

export default function testesRouter(pool, { verificarProfessor, verificarAluno }) {
  const router = express.Router();
  const rota = (fn) => (req, res) =>
    fn(req, res).catch((e) => {
      console.error(e);
      if (e.code === "23503") return res.status(409).json({ erro: "Este teste já tem dados associados e não pode ser apagado." });
      res.status(500).json({ erro: "Erro no servidor" });
    });

  // Coluna nova para identificar o aluno pelo id (o nome pode repetir-se)
  const pronto = pool.query("ALTER TABLE resultados ADD COLUMN IF NOT EXISTS aluno_id integer");
  pronto.catch((e) => console.error("resultados:", e));

  router.get("/", rota(async (req, res) => {
    const { nivel, competencia } = req.query;
    const r = await pool.query(
      `SELECT id, nivel, competencia, titulo, nota_minima FROM testes
       WHERE ($1::text IS NULL OR nivel = $1) AND ($2::text IS NULL OR competencia = $2)
       ORDER BY nivel, competencia, titulo`,
      [nivel || null, competencia || null]
    );
    res.json(r.rows);
  }));

  // Resultados do próprio aluno (tem de vir antes de /:id)
  router.get("/resultados", verificarAluno, rota(async (req, res) => {
    await pronto;
    const r = await pool.query(
      `SELECT r.id, r.nota, r.acertos, r.total, r.criado_em, t.titulo, t.nivel, t.competencia, t.nota_minima
       FROM resultados r JOIN testes t ON t.id = r.teste_id
       WHERE r.aluno_id = $1 OR (r.aluno_id IS NULL AND r.aluno = $2)
       ORDER BY r.criado_em DESC`,
      [req.aluno.id, req.aluno.nome]
    );
    res.json(r.rows);
  }));

  // ---------- Professor ----------
  async function guardar(req, res) {
    const b = req.body;
    if (!valido(b)) {
      return res.status(400).json({ erro: "Preenche título, nível, competência e pelo menos 5 perguntas. A resposta certa tem de estar nas opções." });
    }
    const dados = [b.nivel, b.competencia.trim(), b.titulo.trim(), Math.min(100, Math.max(MINIMO, Number(b.nota_minima) || MINIMO))];
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      let id = req.params.id;
      if (id) {
        const u = await c.query("UPDATE testes SET nivel=$1, competencia=$2, titulo=$3, nota_minima=$4 WHERE id=$5", [...dados, id]);
        if (!u.rowCount) {
          await c.query("ROLLBACK");
          return res.status(404).json({ erro: "Teste não encontrado" });
        }
        await c.query("DELETE FROM perguntas WHERE teste_id=$1", [id]);
      } else {
        id = (await c.query("INSERT INTO testes (nivel, competencia, titulo, nota_minima) VALUES ($1,$2,$3,$4) RETURNING id", dados)).rows[0].id;
      }
      for (const [i, q] of b.perguntas.entries()) {
        await c.query(
          `INSERT INTO perguntas (teste_id, ordem, tipo, enunciado, opcoes, resposta_certa, explicacao)
           VALUES ($1,$2,$3,$4,$5,$6,$7)`,
          [id, i + 1, q.tipo, q.enunciado, q.opcoes?.length ? JSON.stringify(q.opcoes) : null, q.resposta_certa, q.explicacao || null]
        );
      }
      await c.query("COMMIT");
      res.json({ id });
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    } finally {
      c.release();
    }
  }

  router.post("/", verificarProfessor, rota(guardar));
  router.put("/:id", verificarProfessor, rota(guardar));

  router.delete("/:id", verificarProfessor, rota(async (req, res) => {
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      await c.query("DELETE FROM perguntas WHERE teste_id=$1", [req.params.id]);
      await c.query("DELETE FROM testes WHERE id=$1", [req.params.id]);
      await c.query("COMMIT");
      res.json({ ok: true });
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    } finally {
      c.release();
    }
  }));

  // Teste com respostas certas, só para o professor
  router.get("/:id/editar", verificarProfessor, rota(async (req, res) => {
    const t = await pool.query("SELECT * FROM testes WHERE id=$1", [req.params.id]);
    if (!t.rows.length) return res.status(404).json({ erro: "Teste não encontrado" });
    const p = await pool.query("SELECT * FROM perguntas WHERE teste_id=$1 ORDER BY ordem, id", [req.params.id]);
    res.json({ ...t.rows[0], perguntas: p.rows });
  }));

  // ---------- Aluno ----------
  router.get("/:id", rota(async (req, res) => {
    const t = await pool.query("SELECT * FROM testes WHERE id=$1", [req.params.id]);
    if (!t.rows.length) return res.status(404).json({ erro: "Teste não encontrado" });
    const p = await pool.query(
      "SELECT id, ordem, tipo, enunciado, opcoes FROM perguntas WHERE teste_id=$1 ORDER BY ordem, id",
      [req.params.id]
    );
    res.json({ ...t.rows[0], perguntas: p.rows });
  }));

  router.post("/:id/submeter", verificarAluno, rota(async (req, res) => {
    await pronto;
    const { id: alunoId, nome } = req.aluno;
    const respostas = req.body?.respostas || {};

    const t = (await pool.query("SELECT * FROM testes WHERE id=$1", [req.params.id])).rows[0];
    if (!t) return res.status(404).json({ erro: "Teste não encontrado" });
    const minima = Math.max(MINIMO, t.nota_minima || 0);

    const recente = await pool.query(
      `SELECT 1 FROM resultados WHERE aluno_id=$1 AND teste_id=$2 AND nota < $3
       AND criado_em > NOW() - INTERVAL '24 hours' LIMIT 1`,
      [alunoId, t.id, minima]
    );
    if (recente.rows.length) return res.status(429).json({ erro: "Podes repetir este teste 24 horas depois da última tentativa." });

    const p = (await pool.query("SELECT * FROM perguntas WHERE teste_id=$1 ORDER BY ordem, id", [t.id])).rows;
    if (!p.length) return res.status(400).json({ erro: "Este teste ainda não tem perguntas." });

    const certas = p.map((q) => estaCerta(q, respostas[q.id]));
    const acertos = certas.filter(Boolean).length;
    const nota = Math.floor((acertos / p.length) * 100);
    const aprovado = nota >= minima;

    await pool.query(
      `INSERT INTO resultados (aluno, aluno_id, teste_id, nota, acertos, total, respostas)
       VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [nome, alunoId, t.id, nota, acertos, p.length, JSON.stringify(respostas)]
    );

    // Passa de nível com as três áreas criadas e todos os testes do nível aprovados
    let novoNivel = null;
    const atual = (await pool.query("SELECT nivel_cefr FROM alunos WHERE id=$1", [alunoId])).rows[0]?.nivel_cefr;
    const seguinte = NIVEIS[NIVEIS.indexOf(atual) + 1];
    if (aprovado && t.nivel === atual && seguinte) {
      const falta = await pool.query(
        `SELECT 1 FROM testes t WHERE t.nivel=$2
           AND EXISTS (SELECT 1 FROM perguntas q WHERE q.teste_id=t.id)
           AND NOT EXISTS (SELECT 1 FROM resultados r WHERE r.teste_id=t.id AND r.aluno_id=$1
                           AND r.nota >= GREATEST(t.nota_minima, $3::int))
         LIMIT 1`,
        [alunoId, atual, MINIMO]
      );
      const areas = await pool.query(
        `SELECT COUNT(DISTINCT LOWER(competencia))::int AS n FROM testes t
         WHERE nivel=$1 AND LOWER(competencia) IN ('grammar','reading','translation')
           AND EXISTS (SELECT 1 FROM perguntas q WHERE q.teste_id=t.id)`,
        [atual]
      );
      if (!falta.rows.length && areas.rows[0].n === 3) {
        await pool.query("UPDATE alunos SET nivel_cefr=$1 WHERE id=$2", [seguinte, alunoId]);
        novoNivel = seguinte;
      }
    }

    res.json({
      nota, acertos, total: p.length, aprovado, nota_minima: minima, novo_nivel: novoNivel,
      // As respostas certas só aparecem a quem passou
      detalhes: p.map((q, i) => ({
        id: q.id,
        correta: certas[i],
        resposta_dada: respostas[q.id] ?? "",
        ...(aprovado && { resposta_certa: q.resposta_certa.split("|")[0], explicacao: q.explicacao }),
      })),
    });
  }));

  return router;
}