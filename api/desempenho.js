import jwt from "jsonwebtoken";
import pool from "../backend/db.js"; // ajusta ao ficheiro de ligação ao Neon que o submissoes.js usa

function verificarProfessor(req) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return null;
  try {
    const d = jwt.verify(token, process.env.JWT_SECRET);
    return ['professor', 'admin'].includes(d.papel) ? d : null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ erro: "Método não permitido" });
  }
  if (!verificarProfessor(req)) {
    return res.status(401).json({ erro: "Não autorizado" });
  }

  try {
   const alunos = await pool.query(`
      SELECT a.id, a.nome,
             COUNT(r.id) AS tentativas,
             ROUND(100.0 * SUM(r.acertos) / NULLIF(SUM(r.total), 0)) AS media,
             MAX(r.criado_em) AS ultimo
      FROM alunos a
      LEFT JOIN resultados r ON LOWER(r.aluno) = LOWER(a.nome)
      GROUP BY a.id, a.nome
      ORDER BY media ASC NULLS FIRST
    `);
    const topicos = await pool.query(`
      SELECT 'Teste ' || teste_id AS topico,
             ROUND(100.0 * SUM(acertos) / NULLIF(SUM(total), 0)) AS media,
             COUNT(*) AS tentativas
      FROM resultados
      GROUP BY teste_id
      ORDER BY media ASC
      LIMIT 5
    `);
    res.json({ alunos: alunos.rows, topicosFracos: topicos.rows });
  } catch (e) {
    console.error(e);
    res.status(500).json({ erro: "Erro ao obter desempenho" });
  }
}