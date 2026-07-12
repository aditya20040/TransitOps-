import express from 'express';
import { v4 as uuid } from 'uuid';
import db from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

// ----- Fuel logs -----
router.get('/', (req, res) => {
  const { vehicle_id } = req.query;
  let sql = `SELECT f.*, v.name AS vehicle_name, v.registration_number
    FROM fuel_logs f JOIN vehicles v ON v.id = f.vehicle_id WHERE 1=1`;
  const params = [];
  if (vehicle_id) { sql += ' AND f.vehicle_id = ?'; params.push(vehicle_id); }
  sql += ' ORDER BY f.date DESC';
  const logs = db.prepare(sql).all(...params);
  res.json({ fuel_logs: logs });
});

router.post('/', requireRole('fleet_manager', 'financial_analyst', 'driver'), (req, res) => {
  const { vehicle_id, trip_id, liters, cost, date } = req.body;
  if (!vehicle_id || liters == null || cost == null || !date) {
    return res.status(400).json({ error: 'vehicle_id, liters, cost, date are required' });
  }
  const vehicle = db.prepare('SELECT id FROM vehicles WHERE id = ?').get(vehicle_id);
  if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });

  const id = uuid();
  db.prepare('INSERT INTO fuel_logs (id, vehicle_id, trip_id, liters, cost, date) VALUES (?,?,?,?,?,?)')
    .run(id, vehicle_id, trip_id || null, liters, cost, date);

  const log = db.prepare('SELECT * FROM fuel_logs WHERE id = ?').get(id);
  res.status(201).json({ fuel_log: log });
});

router.delete('/:id', requireRole('fleet_manager', 'financial_analyst'), (req, res) => {
  const log = db.prepare('SELECT id FROM fuel_logs WHERE id = ?').get(req.params.id);
  if (!log) return res.status(404).json({ error: 'Fuel log not found' });
  db.prepare('DELETE FROM fuel_logs WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
