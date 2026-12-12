import express from 'express';
import { verificarProfessor } from './auth.js';

const router = express.Router();

router.post('/', verificarProfessor, async (req, res) => {
  const { task, level, topic } = req.body || {};

  if (!task || !level || !topic) {
    return res.status(400).json({ error: 'Tarefa, nível e tema são obrigatórios' });
  }

  const prompt = `És assistente de um professor de inglês.
Tarefa: ${task}
Nível CEFR: ${level}
Tema: ${topic}
Responde em português de Portugal, com instruções claras, e em inglês nos exemplos e exercícios. Inclui as soluções no fim.`;

  try {
    const r = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': process.env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await r.json();
    if (!r.ok) {
      console.error('Erro do Gemini:', data);
      return res.status(502).json({ error: 'Falha ao gerar conteúdo' });
    }

    const result =
      data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || '';
    res.json({ result });
  } catch (e) {
    console.error('Erro em /api/teacher-assistant:', e);
    res.status(500).json({ error: 'Erro ao gerar conteúdo' });
  }
});

export default router;