import { Router } from "express";
import { verificarAluno } from "./alunoAuth.js";

const router = Router();

// Os rápidos primeiro; se um falhar, tenta o seguinte
const MODELOS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash"];

const SISTEMA = `És um tutor de inglês para alunos de língua portuguesa.
Explica em português simples, com exemplos em inglês e tradução.
Se o aluno enviar um texto em inglês, corrige-o e explica os erros.
Responde de forma curta e termina com um pequeno exercício.
Usa texto simples, sem markdown.`;

const usage = new Map();
const MAX_PER_DAY = 40;

router.post("/", verificarAluno, async (req, res) => {
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) return res.status(500).json({ error: "IA mal configurada." });
  if (!req.aluno?.id) return res.status(401).json({ error: "Sessão inválida." });

  const contents = (Array.isArray(req.body?.messages) ? req.body.messages : [])
    .filter((m) => ["user", "assistant"].includes(m?.role) && typeof m.content === "string" && m.content.trim())
    .slice(-6)
    .map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content.trim().slice(0, 2000) }],
    }));

  if (contents.at(-1)?.role !== "user") {
    return res.status(400).json({ error: "Envia uma mensagem válida." });
  }

  const key = `${req.aluno.id}:${new Date().toISOString().slice(0, 10)}`;
  const count = usage.get(key) || 0;
  if (count >= MAX_PER_DAY) {
    return res.status(429).json({ error: "Atingiste o limite diário de 40 mensagens." });
  }

  for (const modelo of MODELOS) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
          signal: AbortSignal.timeout(12000),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SISTEMA }] },
            contents,
            generationConfig: { maxOutputTokens: 2048 },
          }),
        }
      );
      const data = await r.json();
      const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();

      if (r.ok && reply) {
        usage.set(key, count + 1);
        return res.json({ reply });
      }
      console.warn(modelo, r.status, data.error?.message);
    } catch (e) {
      console.warn(modelo, e.message);
    }
  }

  res.status(503).json({ error: "A IA está ocupada. Tenta daqui a pouco." });
});

export default router;