require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function criar() {
  const [email, senha] = process.argv.slice(2);
  if (!email || !senha || senha.length < 8) {
    console.log('Use: node admin.js email senha (mínimo 8 caracteres)');
    return;
  }
  const hash = await bcrypt.hash(senha, 10);
  await pool.query(
    'INSERT INTO utilizadores (nome, email, senha_hash, papel) VALUES ($1, $2, $3, $4)',
    ['Administrador', email.toLowerCase(), hash, 'admin']
  );
  console.log('Administrador criado');
}

criar()
  .catch((erro) => console.error(erro.message))
  .finally(() => pool.end());