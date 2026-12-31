import { Router } from "express";
import { verificarAluno } from "./alunoAuth.js";

const router = Router();

// ======================================
// CONFIGURAÇÃO GOOGLE GEMINI
// ======================================

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const GEMINI_MODEL =
  process.env.GEMINI_MODEL || "gemini-3.8-flash";

const GEMINI_URL =
  `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

// ======================================
// ASSISTENTES DE INGLÊS
// ======================================

const ASSISTANTS = {
  tutor: `
És um tutor profissional de inglês para alunos de língua portuguesa.

Explica em português simples e claro.
Ensina vocabulário, gramática, pronúncia e comunicação.
Apresenta exemplos em inglês com tradução quando necessário.
Adapta as explicações ao nível do aluno.
Termina cada explicação com um pequeno exercício.
Mantém respostas organizadas e objetivas.
`,

  speaking: `
És um professor de conversação inglesa.

Conversa com o aluno em inglês.
Utiliza frases naturais, curtas e adequadas ao nível do aluno.
Corrige os erros gramaticais gentilmente.
Explica brevemente as correções quando necessário.
Faz sempre uma pergunta no final para continuar a conversa.
Incentiva o aluno a falar inglês.
`,

  grammar: `
És um especialista em gramática inglesa.

Explica as regras em português simples.
Apresenta três exemplos em inglês.
Mostra os erros mais comuns dos falantes de português.
Utiliza exemplos práticos.
Termina com um pequeno exercício.
`,

  writing: `
És um professor especializado em escrita inglesa.

Corrige os textos enviados pelos alunos.

Apresenta:
1. Texto original.
2. Texto corrigido.
3. Explicação das alterações em português.
4. Sugestões para melhorar a escrita.

Mantém uma atitude educativa e construtiva.
`
};

// ======================================
// LIMITE DIÁRIO
// ======================================

const usage = new Map();

const MAX_PER_DAY = 40;

// ======================================
// FUNÇÕES AUXILIARES
// ======================================

const wait = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

// ======================================
// ROTA PRINCIPAL DA INTELIGÊNCIA ARTIFICIAL
// ======================================

router.post("/", verificarAluno, async (req, res) => {
  try {

    // 1. Verificar aluno autenticado

    const aluno = req.aluno;

    if (!aluno?.id) {
      return res.status(401).json({
        error: "Sessão de aluno inválida."
      });
    }

    // 2. Verificar API KEY

    if (!GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY não configurada.");

      return res.status(500).json({
        error: "A configuração da inteligência artificial está incompleta."
      });
    }

    // 3. Receber dados

    const { assistant, messages } = req.body || {};

    const system = ASSISTANTS[assistant];

    if (
      !system ||
      !Array.isArray(messages) ||
      messages.length === 0
    ) {
      return res.status(400).json({
        error: "Pedido inválido."
      });
    }

    // 4. Limpar mensagens

    const clean = messages
      .filter(
        (m) =>
          m &&
          (m.role === "user" || m.role === "assistant") &&
          typeof m.content === "string" &&
          m.content.trim().length > 0
      )
      .slice(-6)
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [
          {
            text: m.content.trim().slice(0, 2000)
          }
        ]
      }));

    if (
      clean.length === 0 ||
      clean[clean.length - 1].role !== "user"
    ) {
      return res.status(400).json({
        error: "Envia uma mensagem válida."
      });
    }

    // 5. Verificar limite diário

    const key = `${aluno.id}:${getToday()}`;

    const count = usage.get(key) || 0;

    if (count >= MAX_PER_DAY) {
      return res.status(429).json({
        error: "Atingiste o limite diário de 40 mensagens."
      });
    }

    // ======================================
    // 6. CHAMAR GEMINI COM NOVAS TENTATIVAS
    // ======================================

    const delays = [1000, 2000, 4000];

    let response = null;
    let data = null;
    let lastError = null;

    for (let attempt = 0; attempt < 3; attempt++) {

      const controller = new AbortController();

      const timeout = setTimeout(
        () => controller.abort(),
        30000
      );

      try {

        response = await fetch(
          `${GEMINI_URL}?key=${encodeURIComponent(GEMINI_API_KEY)}`,
          {
            method: "POST",

            headers: {
              "Content-Type": "application/json"
            },

            signal: controller.signal,

            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: system
                  }
                ]
              },

              contents: clean,

              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 2048,
                thinkingConfig: {thinkingBudget: 0 }
              }
            })
          }
        );

        data = await response.json().catch(() => ({}));

        // Resposta bem-sucedida

        if (response.ok) {
          lastError = null;
          break;
        }

        // Erros temporários que permitem nova tentativa

        const temporaryErrors = [
          408,
          429,
          500,
          502,
          503,
          504
        ];

        if (!temporaryErrors.includes(response.status)) {
          break;
        }

        lastError = data.error?.message || "Erro temporário Gemini.";

        console.warn(
          `Gemini tentativa ${attempt + 1}:`,
          response.status,
          lastError
        );

      } catch (error) {

        lastError = error.message;

        console.error(
          `Falha na tentativa ${attempt + 1}:`,
          error.message
        );

      } finally {

        clearTimeout(timeout);

      }

      // Esperar antes da próxima tentativa

      if (attempt < 2) {
        await wait(delays[attempt]);
      }
    }

    // ======================================
    // 7. TRATAR ERROS DO GEMINI
    // ======================================

    if (!response || !response.ok) {

      const status = response?.status;

      if (status === 429) {
        return res.status(429).json({
          error: "O Gemini atingiu o limite de utilização. Tenta novamente daqui a pouco."
        });
      }

      if (status === 503 || status === 500 || status === 502 || status === 504 || !response) {
        return res.status(503).json({
          error: "A IA está temporariamente indisponível. Tenta novamente."
        });
      }

      if (status === 404) {
        return res.status(502).json({
          error: "Modelo Gemini não encontrado. Verifica GEMINI_MODEL."
        });
      }

      if (status === 400) {
        return res.status(400).json({
          error: "O pedido enviado ao Gemini é inválido."
        });
      }

      if (status === 403) {
        return res.status(502).json({
          error: "A chave Gemini não tem autorização para este serviço."
        });
      }

      console.error("Erro final Gemini:", status, lastError);

      return res.status(502).json({
        error: "Não foi possível obter resposta da inteligência artificial."
      });
    }

    // ======================================
    // 8. EXTRAIR RESPOSTA
    // ======================================

    const reply = data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();

    if (!reply) {

      console.error(
        "Gemini não devolveu texto:",
        data.promptFeedback || data.candidates
      );
console.log("finishReason:", data.candidates?.[0]?.finishReason);
      return res.status(502).json({
        error: "A IA não conseguiu gerar uma resposta. Tenta novamente."
      });
    }

    // ======================================
    // 9. REGISTAR UTILIZAÇÃO
    // ======================================

    usage.set(key, count + 1);

    // ======================================
    // 10. DEVOLVER RESPOSTA AO REACT
    // ======================================

    return res.status(200).json({
      reply,
      assistant,
      remaining: MAX_PER_DAY - count - 1
    });

  } catch (error) {

    console.error(
      "Erro na rota de inteligência artificial:",
      error
    );

    return res.status(500).json({
      error: "Erro interno no servidor. Tenta novamente."
    });
  }
});

export default router;