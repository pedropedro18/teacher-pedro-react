// server/inscricoes.js
// Uso no teu servidor:
//   import inscricoes from './inscricoes.js';
//   app.use(express.json());
//   app.use('/api/inscricoes', inscricoes);
//
// Instalar: npm i pg jsonwebtoken express-rate-limit
//
// .env:
//   DATABASE_URL=postgresql://...neon.tech/...?sslmode=require
//   JWT_SECRET=...
//   PAGAMENTO_IBAN=PT50 0000 0000 0000 0000 0000 0
//   PAGAMENTO_TITULAR=Nome do titular
//   PAGAMENTO_VALOR_CENTS=5000
//   PAGAMENTO_MOEDA=Kz

import { Router } from 'express';
import pg from 'pg';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';

const router = Router();
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NIVEIS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'nao-sei'];

const limitarInscricoes = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { erro: 'Demasiados pedidos. Tente novamente mais tarde.' },
});

// ADAPTA ao teu middleware de autenticação, se já tiveres um.
// Assume um JWT com { papel: 'admin' } no payload.
const exigirAdmin = (req, res, next) => {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!['admin', 'professor'].includes(payload.papel)) {
      return res.status(403).json({ erro: 'Sem permissão.' });
    }
    req.utilizador = payload;
    next();
  } catch {
    res.status(401).json({ erro: 'Sessão inválida.' });
  }
};

const dadosPagamento = (referencia, valorCents) => ({
  iban: process.env.PAGAMENTO_IBAN,
  titular: process.env.PAGAMENTO_TITULAR,
  valor: (valorCents / 100).toFixed(2),
  moeda: process.env.PAGAMENTO_MOEDA || 'Kz',
  referencia,
});

// POST /api/inscricoes  (público)
router.post('/', limitarInscricoes, async (req, res) => {
  const { nome, email, telefone, nivel, mensagem, website } = req.body || {};

  // Honeypot: um bot preenche este campo escondido
  if (website) return res.status(201).json({ ok: true });

  const nomeLimpo = String(nome || '').trim();
  const emailLimpo = String(email || '').trim().toLowerCase();

  if (nomeLimpo.length < 2 || nomeLimpo.length > 120) {
    return res.status(400).json({ erro: 'Indique o seu nome.' });
  }
  if (!EMAIL_RE.test(emailLimpo) || emailLimpo.length > 160) {
    return res.status(400).json({ erro: 'Email inválido.' });
  }
  if (nivel && !NIVEIS.includes(nivel)) {
    return res.status(400).json({ erro: 'Nível inválido.' });
  }

  const valorCents = Number(process.env.PAGAMENTO_VALOR_CENTS) || 0;

  try {
    // Evita inscrições pendentes duplicadas para o mesmo email
    const existente = await pool.query(
      `SELECT referencia, valor_cents FROM inscricoes
       WHERE lower(email) = $1
       AND nivel IS NOT DISTINCT FROM $2
        AND estado = 'pendente'`,
      [emailLimpo, nivel || null]
    );
    if (existente.rows.length) {
      const { referencia, valor_cents } = existente.rows[0];
      return res.status(200).json({
        ok: true,
        jaExistia: true,
        pagamento: dadosPagamento(referencia, valor_cents),
      });
    }

    const inserida = await pool.query(
      `INSERT INTO inscricoes (nome, email, telefone, nivel, mensagem, valor_cents)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [
        nomeLimpo,
        emailLimpo,
        String(telefone || '').trim().slice(0, 30) || null,
        nivel || null,
        String(mensagem || '').trim().slice(0, 1000) || null,
        valorCents,
      ]
    );

    const id = inserida.rows[0].id;
    const referencia = `TP-${String(id).padStart(5, '0')}`;
    await pool.query('UPDATE inscricoes SET referencia = $1 WHERE id = $2', [
      referencia,
      id,
    ]);

    res.status(201).json({
      ok: true,
      pagamento: dadosPagamento(referencia, valorCents),
    });
  } catch (err) {
    console.error('Erro ao criar inscrição:', err);
    res.status(500).json({ erro: 'Erro no servidor. Tente novamente.' });
  }
});

// GET /api/inscricoes?estado=pendente  (admin)
router.get('/', exigirAdmin, async (req, res) => {
  const { estado } = req.query;
  try {
    const { rows } = estado
      ? await pool.query(
          'SELECT * FROM inscricoes WHERE estado = $1 ORDER BY criado_em DESC',
          [estado]
        )
      : await pool.query('SELECT * FROM inscricoes ORDER BY criado_em DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro no servidor.' });
  }
});

// PATCH /api/inscricoes/:id/estado  (admin) body: { estado: 'pago' | 'cancelado' | 'pendente' }
router.patch('/:id/estado', exigirAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const { estado } = req.body || {};

  if (!Number.isInteger(id) || !['pendente', 'pago', 'cancelado'].includes(estado)) {
    return res.status(400).json({ erro: 'Pedido inválido.' });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE inscricoes
       SET estado = $1,
           pago_em = CASE WHEN $1 = 'pago' THEN now() ELSE NULL END
       WHERE id = $2
       RETURNING *`,
      [estado, id]
    );
    if (!rows.length) return res.status(404).json({ erro: 'Não encontrada.' });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro no servidor.' });
  }
});

export default router;