import express from 'express';
import { v4 as uuid } from 'uuid';
import db from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

const STATUS_VALUES = ['Available', 'On Trip', 'In Shop', 'Retired'];

router.get('/', (req, res) => {
  const { type, status, region } = req.query;
  let sql = 'SELECT * FROM vehicles WHERE 1=1';
  const params = [];
  if (type) { sql += ' AND type = ?'; params.push(type); }
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (region) { sql += ' AND region = ?'; params.push(region); }
  sql += ' ORDER BY created_at DESC';
  const vehicles = db.prepare(sql).all(...params);
  res.json({ vehicles });
});

// Only vehicles eligible for dispatch selection
router.get('/available', (req, res) => {
  const vehicles = db.prepare("SELECT * FROM vehicles WHERE status = 'Available' ORDER BY name").all();
  res.json({ vehicles });
});

router.get('/:id', (req, res) => {
  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(req.params.id);
  if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
  res.json({ vehicle });
});

router.post('/', requireRole('fleet_manager'), (req, res) => {
  const { registration_number, name, type, max_load_capacity, odometer, acquisition_cost, region } = req.body;
  if (!registration_number || !name || !type || !max_load_capacity) {
    return res.status(400).json({ error: 'registration_number, name, type, max_load_capacity are required' });
  }
  const existing = db.prepare('SELECT id FROM vehicles WHERE registration_number = ?').get(registration_number);
  if (existing) return res.status(409).json({ error: 'Registration number must be unique' });

  const id = uuid();
  db.prepare(`INSERT INTO vehicles (id, registration_number, name, type, max_load_capacity, odometer, acquisition_cost, region, status)
    VALUES (?,?,?,?,?,?,?,?, 'Available')`)
    .run(id, registration_number, name, type, max_load_capacity, odometer || 0, acquisition_cost || 0, region || 'Unassigned');

  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(id);
  res.status(201).json({ vehicle });
});

router.put('/:id', requireRole('fleet_manager'), (req, res) => {
  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(req.params.id);
  if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });

  const { name, type, max_load_capacity, odometer, acquisition_cost, status, region, registration_number } = req.body;

  if (registration_number && registration_number !== vehicle.registration_number) {
    const dupe = db.prepare('SELECT id FROM vehicles WHERE registration_number = ? AND id != ?').get(registration_number, req.params.id);
    if (dupe) return res.status(409).json({ error: 'Registration number must be unique' });
  }

  if (status && !STATUS_VALUES.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${STATUS_VALUES.join(', ')}` });
  }

  db.prepare(`UPDATE vehicles SET
      registration_number = ?, name = ?, type = ?, max_load_capacity = ?, odometer = ?,
      acquisition_cost = ?, status = ?, region = ?, updated_at = datetime('now')
    WHERE id = ?`)
    .run(
      registration_number ?? vehicle.registration_number,
      name ?? vehicle.name,
      type ?? vehicle.type,
      max_load_capacity ?? vehicle.max_load_capacity,
      odometer ?? vehicle.odometer,
      acquisition_cost ?? vehicle.acquisition_cost,
      status ?? vehicle.status,
      region ?? vehicle.region,
      req.params.id
    );

  const updated = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(req.params.id);
  res.json({ vehicle: updated });
});

router.delete('/:id', requireRole('fleet_manager'), (req, res) => {
  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(req.params.id);
  if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });

  const activeTrip = db.prepare("SELECT id FROM trips WHERE vehicle_id = ? AND status = 'Dispatched'").get(req.params.id);
  if (activeTrip) return res.status(400).json({ error: 'Cannot delete a vehicle with an active trip' });

  db.prepare('DELETE FROM vehicles WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
