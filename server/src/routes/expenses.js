import express from 'express';
import { v4 as uuid } from 'uuid';
import db from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const { vehicle_id, category } = req.query;
  let sql = `SELECT e.*, v.name AS vehicle_name FROM expenses e LEFT JOIN vehicles v ON v.id = e.vehicle_id WHERE 1=1`;
  const params = [];
  if (vehicle_id) { sql += ' AND e.vehicle_id = ?'; params.push(vehicle_id); }
  if (category) { sql += ' AND e.category = ?'; params.push(category); }
  sql += ' ORDER BY e.date DESC';
  const expenses = db.prepare(sql).all(...params);
  res.json({ expenses });
});

router.post('/', requireRole('fleet_manager', 'financial_analyst'), (req, res) => {
  const { vehicle_id, category, description, amount, date } = req.body;
  if (!category || amount == null || !date) {
    return res.status(400).json({ error: 'category, amount, date are required' });
  }
  const id = uuid();
  db.prepare('INSERT INTO expenses (id, vehicle_id, category, description, amount, date) VALUES (?,?,?,?,?,?)')
    .run(id, vehicle_id || null, category, description || '', amount, date);
  const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
  res.status(201).json({ expense });
});

router.delete('/:id', requireRole('fleet_manager', 'financial_analyst'), (req, res) => {
  const expense = db.prepare('SELECT id FROM expenses WHERE id = ?').get(req.params.id);
  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  db.prepare('DELETE FROM expenses WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
