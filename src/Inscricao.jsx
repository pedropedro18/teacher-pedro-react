import express from 'express';
import crypto from 'crypto';

export default function inscricoesRouter(pool, { verificarProfessor }) {
  const router = express.Router();

  // Público: formulário de inscrição
  router.post('/', async (req, res) => {
    const { nome, email, nivel, mensagem, website } = req.body || {};
    const telefone = req.body?.telefone ?? req.body?.whatsapp ?? null;

    // honeypot: bots preenchem este campo escondido
    if (website) return res.status(201).json({ ok: true });

    if (!nome?.trim() || !email?.trim()) {
      return res.status(400).json({ erro: 'Nome e email são obrigatórios.' });
    }

    const referencia =
      'TP-' + crypto.randomBytes(3).toString('hex').toUpperCase();

    try {
      await pool.query(
        `INSERT INTO inscricoes
           (nome, email, telefone, nivel, mensagem, estado, referencia)
         VALUES ($1, $2, $3, $4, $5, 'pendente', $6)`,
        [
          nome.trim(),
          email.trim(),
          telefone || null,
          nivel || null,
          mensagem || null,
          referencia,
        ]
      );

      res.status(201).json({
        ok: true,
        pagamento: {
          iban: process.env.PAGAMENTO_IBAN,
          titular: process.env.PAGAMENTO_TITULAR,
          valor: process.env.PAGAMENTO_VALOR,
          referencia,
        },
      });
    } catch (e) {
      console.error('Erro em /api/inscricoes:', e);
      res.status(500).json({ erro: 'Falha ao guardar a inscrição.' });
    }
  });

  // Só professor/admin: ver inscrições
  router.get('/', verificarProfessor, async (req, res) => {
    try {
      const r = await pool.query(
        'SELECT * FROM inscricoes ORDER BY criado_em DESC LIMIT 200'
      );
      res.json(r.rows);
    } catch (e) {
      console.error('Erro em GET /api/inscricoes:', e);
      res.status(500).json({ erro: 'Falha ao carregar inscrições.' });
    }
  });

  return router;
}