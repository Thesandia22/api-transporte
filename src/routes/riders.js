import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db.js';
import { validateBody } from '../middleware/validate.js';

const router = Router();

const riderSchema = z.object({
  name: z.string().min(2, 'name é obrigatório'),
  email: z.string().email('email inválido'),
  phone: z.string().optional(),
});

const riderUpdateSchema = riderSchema.partial();

// GET /api/riders
router.get('/', async (_req, res, next) => {
  try {
    const result = await query('SELECT * FROM riders ORDER BY created_at DESC');
    return res.json(result.rows);
  } catch (err) {
    return next(err);
  }
});

// GET /api/riders/:id
router.get('/:id', async (req, res, next) => {
  try {
    const result = await query('SELECT * FROM riders WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Passageiro não encontrado' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

// POST /api/riders
router.post('/', validateBody(riderSchema), async (req, res, next) => {
  try {
    const { name, email, phone } = req.body;
    const result = await query(
      'INSERT INTO riders (name, email, phone) VALUES ($1, $2, $3) RETURNING *',
      [name, email, phone ?? null],
    );
    return res.status(201).json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/riders/:id
router.patch('/:id', validateBody(riderUpdateSchema), async (req, res, next) => {
  try {
    const fields = ['name', 'email', 'phone'];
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
      `UPDATE riders SET ${sets.join(', ')}, updated_at = now() WHERE id = $${values.length} RETURNING *`,
      values,
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Passageiro não encontrado' });
    }
    return res.json(result.rows[0]);
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/riders/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const result = await query('DELETE FROM riders WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Passageiro não encontrado' });
    }
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
});

export default router;
