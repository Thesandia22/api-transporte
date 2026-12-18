import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import pool from '../db.js';
import { validateBody } from '../middleware/validate.js';
import { calculateFare } from '../utils/fare.js';

const router = Router();

// Ciclo de vida da viagem:
// requested -> accepted -> in_progress -> completed
// requested/accepted -> cancelled
const TRANSITIONS = {
  accept: { from: ['requested'], to: 'accepted' },
  start: { from: ['accepted'], to: 'in_progress' },
  finish: { from: ['in_progress'], to: 'completed' },
  cancel: { from: ['requested', 'accepted'], to: 'cancelled' },
};

const tripSchema = z.object({
  rider_id: z.string().uuid('rider_id deve ser um UUID válido'),
  origin: z.string().min(2, 'origin é obrigatório'),
  destination: z.string().min(2, 'destination é obrigatório'),
  distance_km: z.number().positive('distance_km deve ser maior que zero'),
});

const acceptSchema = z.object({
  driver_id: z.string().uuid('driver_id deve ser um UUID válido'),
});

// GET /api/trips — filtros opcionais: ?status=completed&rider_id=...&driver_id=...
router.get('/', async (req, res, next) => {
  try {
    const { status, rider_id, driver_id } = req.query;
    const conditions = [];
    const values = [];
    if (status) { values.push(status); conditions.push(`status = $${values.length}`); }
    if (rider_id) { values.push(rider_id); conditions.push(`rider_id = $${values.length}`); }
    if (driver_id) { values.push(driver_id); conditions.push(`driver_id = $${values.length}`); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query(
      `SELECT * FROM trips ${where} ORDER BY created_at DESC`,
      values,
    );
    return res.json(result.rows);
  } catch (err) {
    return next(err);
  }
});

// GET /api/trips/:id
router.get('/:id', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM trips WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Viagem não encontrada' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

// POST /api/trips — solicita uma viagem; a tarifa é calculada no servidor
router.post('/', validateBody(tripSchema), async (req, res, next) => {
  try {
    const { rider_id, origin, destination, distance_km } = req.body;

    const rider = await query('SELECT id FROM riders WHERE id = $1', [rider_id]);
    if (rider.rows.length === 0) {
      return res.status(404).json({ error: 'Passageiro não encontrado' });
    }

    const fare = calculateFare(distance_km);
    const result = await query(
      `INSERT INTO trips (rider_id, origin, destination, distance_km, fare)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [rider_id, origin, destination, distance_km, fare],
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

/**
 * Transição de status com transação: atualiza a viagem e, ao aceitar,
 * marca o motorista como ocupado; ao finalizar/cancelar, libera o motorista.
 */
async function transition(req, res, next, action) {
  const { from, to } = TRANSITIONS[action];
  try {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const tripResult = await client.query(
        'SELECT * FROM trips WHERE id = $1 FOR UPDATE',
        [req.params.id],
      );
      if (tripResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Viagem não encontrada' });
      }
      const trip = tripResult.rows[0];
      if (!from.includes(trip.status)) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          error: `Não é possível ${action} uma viagem com status "${trip.status}"`,
        });
      }

      let driverId = trip.driver_id;
      if (action === 'accept') {
        driverId = req.body.driver_id;
        const driver = await client.query(
          "SELECT * FROM drivers WHERE id = $1 AND status = 'available' FOR UPDATE",
          [driverId],
        );
        if (driver.rows.length === 0) {
          await client.query('ROLLBACK');
          return res.status(409).json({ error: 'Motorista não encontrado ou indisponível' });
        }
        await client.query("UPDATE drivers SET status = 'busy', updated_at = now() WHERE id = $1", [driverId]);
      }

      const timestampColumn =
        action === 'accept' ? 'accepted_at'
        : action === 'start' ? 'started_at'
        : action === 'finish' ? 'finished_at'
        : 'cancelled_at';

      const updated = await client.query(
        `UPDATE trips SET status = $1, driver_id = $2, ${timestampColumn} = now()
         WHERE id = $3 RETURNING *`,
        [to, driverId, req.params.id],
      );

      if ((action === 'finish' || action === 'cancel') && trip.driver_id) {
        await client.query(
          "UPDATE drivers SET status = 'available', updated_at = now() WHERE id = $1",
          [trip.driver_id],
        );
      }

      await client.query('COMMIT');
      return res.json(updated.rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      return next(err);
    } finally {
      client.release();
    }
  } catch (err) {
    return next(err);
  }
}

router.post('/:id/accept', validateBody(acceptSchema), (req, res, next) =>
  transition(req, res, next, 'accept'));
router.post('/:id/start', (req, res, next) => transition(req, res, next, 'start'));
router.post('/:id/finish', (req, res, next) => transition(req, res, next, 'finish'));
router.post('/:id/cancel', (req, res, next) => transition(req, res, next, 'cancel'));

export default router;
