import express from 'express';
import { v4 as uuid } from 'uuid';
import db from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

const STATUS_VALUES = ['Available', 'On Trip', 'Off Duty', 'Suspended'];

router.get('/', (req, res) => {
  const { status } = req.query;
  let sql = 'SELECT * FROM drivers WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  sql += ' ORDER BY created_at DESC';
  const drivers = db.prepare(sql).all(...params);
  res.json({ drivers });
});

// Only drivers eligible for trip assignment: Available status + license not expired
router.get('/available', (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const drivers = db.prepare(
    "SELECT * FROM drivers WHERE status = 'Available' AND license_expiry_date >= ? ORDER BY name"
  ).all(today);
  res.json({ drivers });
});

router.get('/:id', (req, res) => {
  const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(req.params.id);
  if (!driver) return res.status(404).json({ error: 'Driver not found' });
  res.json({ driver });
});

router.post('/', requireRole('fleet_manager', 'safety_officer'), (req, res) => {
  const { name, license_number, license_category, license_expiry_date, contact_number, safety_score } = req.body;
  if (!name || !license_number || !license_category || !license_expiry_date || !contact_number) {
    return res.status(400).json({ error: 'name, license_number, license_category, license_expiry_date, contact_number are required' });
  }
  const existing = db.prepare('SELECT id FROM drivers WHERE license_number = ?').get(license_number);
  if (existing) return res.status(409).json({ error: 'License number must be unique' });

  const id = uuid();
  db.prepare(`INSERT INTO drivers (id, name, license_number, license_category, license_expiry_date, contact_number, safety_score, status)
    VALUES (?,?,?,?,?,?,?, 'Available')`)
    .run(id, name, license_number, license_category, license_expiry_date, contact_number, safety_score ?? 100);

  const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(id);
  res.status(201).json({ driver });
});

router.put('/:id', requireRole('fleet_manager', 'safety_officer'), (req, res) => {
  const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(req.params.id);
  if (!driver) return res.status(404).json({ error: 'Driver not found' });

  const { name, license_number, license_category, license_expiry_date, contact_number, safety_score, status } = req.body;

  if (license_number && license_number !== driver.license_number) {
    const dupe = db.prepare('SELECT id FROM drivers WHERE license_number = ? AND id != ?').get(license_number, req.params.id);
    if (dupe) return res.status(409).json({ error: 'License number must be unique' });
  }

  if (status && !STATUS_VALUES.includes(status)) {
    return res.status(400).json({ error: `status must be one of ${STATUS_VALUES.join(', ')}` });
  }

  db.prepare(`UPDATE drivers SET
      name = ?, license_number = ?, license_category = ?, license_expiry_date = ?,
      contact_number = ?, safety_score = ?, status = ?, updated_at = datetime('now')
    WHERE id = ?`)
    .run(
      name ?? driver.name,
      license_number ?? driver.license_number,
      license_category ?? driver.license_category,
      license_expiry_date ?? driver.license_expiry_date,
      contact_number ?? driver.contact_number,
      safety_score ?? driver.safety_score,
      status ?? driver.status,
      req.params.id
    );

  const updated = db.prepare('SELECT * FROM drivers WHERE id = ?').get(req.params.id);
  res.json({ driver: updated });
});

router.delete('/:id', requireRole('fleet_manager', 'safety_officer'), (req, res) => {
  const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(req.params.id);
  if (!driver) return res.status(404).json({ error: 'Driver not found' });

  const activeTrip = db.prepare("SELECT id FROM trips WHERE driver_id = ? AND status = 'Dispatched'").get(req.params.id);
  if (activeTrip) return res.status(400).json({ error: 'Cannot delete a driver with an active trip' });

  db.prepare('DELETE FROM drivers WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export default router;
