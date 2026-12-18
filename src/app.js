import express from 'express';
import cors from 'cors';
import { checkDb } from './db.js';
import driversRouter from './routes/drivers.js';
import ridersRouter from './routes/riders.js';
import tripsRouter from './routes/trips.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();

app.use(cors());
app.use(express.json());

// Health check — também verifica o banco (200 = ok, 503 = banco fora)
app.get('/health', async (_req, res) => {
  try {
    await checkDb();
    return res.json({ status: 'ok', db: 'up' });
  } catch {
    return res.status(503).json({ status: 'error', db: 'down' });
  }
});

app.use('/api/drivers', driversRouter);
app.use('/api/riders', ridersRouter);
app.use('/api/trips', tripsRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
