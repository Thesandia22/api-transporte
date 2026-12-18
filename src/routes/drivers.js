import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const driverSchema = z.object({
  name: z.string().min(2, 'name é obrigatório'),
  email: z.string().email('email inválido'),
  phone: z.string().optional(),
  vehicle_model: z.string().min(2, 'vehicle_model é obrigatório'),
  vehicle_plate: z.string().min(3, 'vehicle_plate é obrigatório'),
  vehicle_color: z.string().optional(),
  status: z.enum(['available', 'busy', 'offline']).optional(),
});

const driverUpdateSchema = driverSchema.partial();

// GET /api/drivers — lista motoristas (filtro opcional ?status=available)
router.get('/', async (req, res, next) => {
  try {
    const { status } = req.query;
    const result = status
      ? await query('SELECT * FROM drivers WHERE status = $1 ORDER BY created_at DESC', [status])
      : await query('SELECT * FROM drivers ORDER BY created_at DESC');
    return res.json(result.rows);
  } catch (err) {
    return next(err);
  }
});

// GET /api/drivers/:id
router.get('/:id', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM drivers WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Motorista não encontrado' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

// POST /api/drivers
router.post('/', validateBody(driverSchema), async (req, res, next) => {
  try {
    const { name, email, phone, vehicle_model, vehicle_plate, vehicle_color, status } = req.body;
    const result = await query(
      `INSERT INTO drivers (name, email, phone, vehicle_model, vehicle_plate, vehicle_color, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [name, email, phone ?? null, vehicle_model, vehicle_plate, vehicle_color ?? null, status ?? 'available'],
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/drivers/:id
router.patch('/:id', validateBody(driverUpdateSchema), async (req, res, next) => {
  try {
    const fields = ['name', 'email', 'phone', 'vehicle_model', 'vehicle_plate', 'vehicle_color', 'status'];
    const sets = [];
    const values = [];
    for (const field of fields) {
      if (req.body[field] !== undefined) {
        values.push(req.body[field]);
        sets.push(`${field} = $${values.length}`);
      }
    }
    if (sets.length === 0) {
      return res.status(400).json({ error: 'Nenhum campo para atualizar' });
    }
    values.push(req.params.id);
    const result = await query(
      `UPDATE drivers SET ${sets.join(', ')}, updated_at = now() WHERE id = $${values.length} RETURNING *`,
      values,
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Motorista não encontrado' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/drivers/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const result = await query('DELETE FROM drivers WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Motorista não encontrado' });
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

export default router;
