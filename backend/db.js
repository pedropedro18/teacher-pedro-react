import pg from "pg";

const db = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 15000, // espera até 15s enquanto o Neon acorda
  idleTimeoutMillis: 10000, // fecha ligações paradas antes de ficarem mortas
  max: 5, // poucas ligações (serverless)
});

// Evita que uma ligação cortada pelo Neon deite o servidor abaixo
db.on("error", (err) => {
  console.error("Erro numa ligação inativa da base de dados:", err.message);
});

export default db;