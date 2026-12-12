// backend/biblioteca.js
import express from 'express';
import multer from 'multer';

// Os PDFs ficam guardados no Neon (coluna BYTEA), porque na Vercel
// o disco é temporário e os ficheiros desapareciam a cada deploy.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 }, // 4 MB (limite de pedidos da Vercel: 4,5 MB)
  fileFilter: (req, file, cb) => cb(null, file.mimetype === 'application/pdf'),
});

export default function bibliotecaRouter(pool, { verificarProfessor }) {
  const router = express.Router();

  // Lista (aberta a todos). Filtro opcional: /api/biblioteca?nivel=A1
  router.get('/', async (req, res) => {
    try {
      const nivel = req.query.nivel || null;
      const r = await pool.query(
        `SELECT id, titulo, nivel, descricao, criado_em
         FROM biblioteca
         WHERE ($1::text IS NULL OR nivel = $1)
         ORDER BY criado_em DESC`,
        [nivel]
      );
      res.json(r.rows);
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: 'Erro ao carregar a biblioteca.' });
    }
  });

  // Abrir o PDF
  router.get('/:id/ficheiro', async (req, res) => {
    try {
      const r = await pool.query(
        'SELECT nome_ficheiro, conteudo FROM biblioteca WHERE id = $1',
        [req.params.id]
      );
      if (!r.rowCount) return res.status(404).json({ erro: 'Não encontrado.' });
      const { nome_ficheiro, conteudo } = r.rows[0];
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${encodeURIComponent(nome_ficheiro)}"`
      );
      res.send(conteudo);
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: 'Erro ao abrir o ficheiro.' });
    }
  });

  // Upload (professor ou admin)
  router.post('/', verificarProfessor, upload.single('ficheiro'), async (req, res) => {
    try {
      const { titulo, nivel, descricao } = req.body;
      if (!req.file) return res.status(400).json({ erro: 'Envia um ficheiro PDF (máx. 4 MB).' });
      if (!titulo?.trim()) return res.status(400).json({ erro: 'Escreve um título.' });

      const r = await pool.query(
        `INSERT INTO biblioteca (titulo, nivel, descricao, nome_ficheiro, conteudo)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, titulo, nivel, descricao, criado_em`,
        [titulo.trim(), nivel || 'A1', descricao || '', req.file.originalname, req.file.buffer]
      );
      res.status(201).json(r.rows[0]);
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: 'Erro ao guardar o material.' });
    }
  });

  // Apagar (professor ou admin)
  router.delete('/:id', verificarProfessor, async (req, res) => {
    try {
      const r = await pool.query('DELETE FROM biblioteca WHERE id = $1', [req.params.id]);
      if (!r.rowCount) return res.status(404).json({ erro: 'Não encontrado.' });
      res.json({ ok: true });
    } catch (e) {
      console.error(e);
      res.status(500).json({ erro: 'Erro ao apagar.' });
    }
  });

  return router;
}