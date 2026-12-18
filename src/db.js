import 'dotenv/config';
import { Pool } from 'pg';

// Pool de conexões com o PostgreSQL.
// Usa DATABASE_URL (ex.: postgres://postgres:postgres@localhost:5432/api_transporte)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Em produção, ajuste o tamanho do pool conforme a carga.
  max: Number(process.env.PG_POOL_MAX ?? 10),
});

pool.on('error', (err) => {
  console.error('Erro inesperado no pool do PostgreSQL:', err);
});

/** Executa uma query parametrizada. Sempre use $1, $2... — nunca concatene valores. */
export const query = (text, params = []) => pool.query(text, params);

/** Testa a conexão com o banco. */
export async function checkDb() {
  await pool.query('SELECT 1');
}

export default pool;
