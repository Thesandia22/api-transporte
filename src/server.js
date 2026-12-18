import 'dotenv/config';
import app from './app.js';
import { checkDb } from './db.js';

const PORT = Number(process.env.PORT ?? 3000);

async function start() {
  try {
    await checkDb();
    console.log('PostgreSQL conectado');
  } catch (err) {
    console.error('Não foi possível conectar ao PostgreSQL. Verifique DATABASE_URL e se o banco está rodando.');
    console.error(err.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`API Transporte rodando em http://localhost:${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
  });
}

start();
