import express from 'express';
import { v4 as uuid } from 'uuid';
import db from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const { status, vehicle_id } = req.query;
  let sql = `
    SELECT m.*, v.name AS vehicle_name, v.registration_number
    FROM maintenance_logs m JOIN vehicles v ON v.id = m.vehicle_id WHERE 1=1`;
  const params = [];
  if (status) { sql += ' AND m.status = ?'; params.push(status); }
  if (vehicle_id) { sql += ' AND m.vehicle_id = ?'; params.push(vehicle_id); }
  sql += ' ORDER BY m.created_at DESC';
  const logs = db.prepare(sql).all(...params);
  res.json({ maintenance_logs: logs });
});

router.post('/', requireRole('fleet_manager'), (req, res) => {
  const { vehicle_id, type, description, cost } = req.body;
  if (!vehicle_id || !type) return res.status(400).json({ error: 'vehicle_id and type are required' });

  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicle_id);
  if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
  if (vehicle.status === 'On Trip') {
    return res.status(400).json({ error: 'Cannot open a maintenance record for a vehicle currently On Trip' });
  }

  const id = uuid();
  const tx = db.transaction(() => {
    db.prepare(`INSERT INTO maintenance_logs (id, vehicle_id, type, description, cost, status) VALUES (?,?,?,?,?, 'Active')`)
      .run(id, vehicle_id, type, description || '', cost || 0);
    db.prepare("UPDATE vehicles SET status = 'In Shop', updated_at = datetime('now') WHERE id = ?").run(vehicle_id);
  });
  tx();

  const log = db.prepare('SELECT * FROM maintenance_logs WHERE id = ?').get(id);
  res.status(201).json({ maintenance_log: log });
});

router.post('/:id/close', requireRole('fleet_manager'), (req, res) => {
  const log = db.prepare('SELECT * FROM maintenance_logs WHERE id = ?').get(req.params.id);
  if (!log) return res.status(404).json({ error: 'Maintenance log not found' });
  if (log.status !== 'Active') return res.status(400).json({ error: 'Maintenance log is already closed' });

  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(log.vehicle_id);

  const tx = db.transaction(() => {
    db.prepare("UPDATE maintenance_logs SET status = 'Closed', closed_at = datetime('now') WHERE id = ?").run(log.id);
    // Only restore to Available if the vehicle isn't Retired, and no other active maintenance remains
    const otherActive = db.prepare("SELECT id FROM maintenance_logs WHERE vehicle_id = ? AND status = 'Active' AND id != ?")
      .get(log.vehicle_id, log.id);
    if (vehicle.status !== 'Retired' && !otherActive) {
      db.prepare("UPDATE vehicles SET status = 'Available', updated_at = datetime('now') WHERE id = ?").run(log.vehicle_id);
    }
  });
  tx();

  const updated = db.prepare('SELECT * FROM maintenance_logs WHERE id = ?').get(req.params.id);
  res.json({ maintenance_log: updated });
});

router.put('/:id', requireRole('fleet_manager'), (req, res) => {
  const log = db.prepare('SELECT * FROM maintenance_logs WHERE id = ?').get(req.params.id);
  if (!log) return res.status(404).json({ error: 'Maintenance log not found' });
  const { type, description, cost } = req.body;
  db.prepare('UPDATE maintenance_logs SET type = ?, description = ?, cost = ? WHERE id = ?')
    .run(type ?? log.type, description ?? log.description, cost ?? log.cost, req.params.id);
  const updated = db.prepare('SELECT * FROM maintenance_logs WHERE id = ?').get(req.params.id);
  res.json({ maintenance_log: updated });
});

export default router;
