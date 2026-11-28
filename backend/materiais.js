import express from 'express';
import db from './db.js';
import { verificarToken } from './auth.js';
import { verificarTokenAluno } from './alunoAuth.js';

const router = express.Router();

// ALUNO: materiais do nível do aluno (token do aluno). Fica antes de '/:id'.
router.get('/aluno', verificarTokenAluno, async (req, res) => {
  try {
    const { rows } = await db.query(
      `SELECT id, titulo, descricao, link_pdf, link_video, nivel
       FROM materiais
       WHERE nivel IS NULL
          OR TRIM(nivel) = ''
          OR UPPER(TRIM(nivel)) = (
               SELECT UPPER(TRIM(nivel_cefr)) FROM alunos WHERE id = $1
             )
       ORDER BY data_criacao DESC`,
      [req.aluno.id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar materiais' });
  }
});

// ADMIN: lista completa
router.get('/', verificarToken, async (req, res) => {
  try {
    const { rows } = await db.query(
      'SELECT id, titulo, descricao, link_pdf, link_video, nivel, data_criacao FROM materiais ORDER BY data_criacao DESC'
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao buscar materiais' });
  }
});

// ADMIN: criar
router.post('/', verificarToken, async (req, res) => {
  const { titulo, descricao, link_pdf, link_video, nivel } = req.body;

  if (!titulo) {
    return res.status(400).json({ erro: 'Título é obrigatório' });
  }

  try {
    const { rows } = await db.query(
      'INSERT INTO materiais (titulo, descricao, link_pdf, link_video, nivel, data_criacao) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING id',
      [titulo, descricao || null, link_pdf || null, link_video || null, nivel || null]
    );
    res.status(201).json({ id: rows[0].id, titulo, descricao, link_pdf, link_video, nivel });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao adicionar material' });
  }
});

// ADMIN: editar
router.put('/:id', verificarToken, async (req, res) => {
  const { id } = req.params;
  const { titulo, descricao, link_pdf, link_video, nivel } = req.body;

  if (!titulo) {
    return res.status(400).json({ erro: 'Título é obrigatório' });
  }

  try {
    const result = await db.query(
      'UPDATE materiais SET titulo = $1, descricao = $2, link_pdf = $3, link_video = $4, nivel = $5 WHERE id = $6',
      [titulo, descricao || null, link_pdf || null, link_video || null, nivel || null, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ erro: 'Material não encontrado' });
    }

    res.json({ id: Number(id), titulo, descricao, link_pdf, link_video, nivel });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao editar material' });
  }
});

// ADMIN: apagar
router.delete('/:id', verificarToken, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.query('DELETE FROM materiais WHERE id = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ erro: 'Material não encontrado' });
    }

    res.json({ mensagem: 'Material removido com sucesso' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ erro: 'Erro ao remover material' });
  }
});

export default router;