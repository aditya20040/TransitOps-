import express from 'express';
import { v4 as uuid } from 'uuid';
import db from '../db/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

const today = () => new Date().toISOString().slice(0, 10);

router.get('/', (req, res) => {
  const { status } = req.query;
  let sql = `
    SELECT t.*, v.name AS vehicle_name, v.registration_number, d.name AS driver_name
    FROM trips t
    JOIN vehicles v ON v.id = t.vehicle_id
    JOIN drivers d ON d.id = t.driver_id
    WHERE 1=1`;
  const params = [];
  if (status) { sql += ' AND t.status = ?'; params.push(status); }
  sql += ' ORDER BY t.created_at DESC';
  const trips = db.prepare(sql).all(...params);
  res.json({ trips });
});

router.get('/:id', (req, res) => {
  const trip = db.prepare(`
    SELECT t.*, v.name AS vehicle_name, v.registration_number, d.name AS driver_name
    FROM trips t JOIN vehicles v ON v.id = t.vehicle_id JOIN drivers d ON d.id = t.driver_id
    WHERE t.id = ?`).get(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  res.json({ trip });
});

// Create trip (Draft)
router.post('/', requireRole('fleet_manager', 'driver'), (req, res) => {
  const { source, destination, vehicle_id, driver_id, cargo_weight, planned_distance } = req.body;
  if (!source || !destination || !vehicle_id || !driver_id || cargo_weight == null || planned_distance == null) {
    return res.status(400).json({ error: 'source, destination, vehicle_id, driver_id, cargo_weight, planned_distance are required' });
  }

  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(vehicle_id);
  if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });
  const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(driver_id);
  if (!driver) return res.status(404).json({ error: 'Driver not found' });

  if (vehicle.status === 'Retired' || vehicle.status === 'In Shop') {
    return res.status(400).json({ error: 'Retired or In Shop vehicles cannot be dispatched' });
  }
  if (vehicle.status === 'On Trip') {
    return res.status(400).json({ error: 'Vehicle is already assigned to another trip' });
  }
  if (driver.status === 'Suspended') {
    return res.status(400).json({ error: 'Suspended drivers cannot be assigned to trips' });
  }
  if (driver.status === 'On Trip') {
    return res.status(400).json({ error: 'Driver is already assigned to another trip' });
  }
  if (driver.license_expiry_date < today()) {
    return res.status(400).json({ error: 'Driver license has expired and cannot be assigned to trips' });
  }
  if (cargo_weight > vehicle.max_load_capacity) {
    return res.status(400).json({ error: `Cargo weight (${cargo_weight} kg) exceeds vehicle max load capacity (${vehicle.max_load_capacity} kg)` });
  }

  const id = uuid();
  db.prepare(`INSERT INTO trips (id, source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, status)
    VALUES (?,?,?,?,?,?,?, 'Draft')`)
    .run(id, source, destination, vehicle_id, driver_id, cargo_weight, planned_distance);

  const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(id);
  res.status(201).json({ trip });
});

// Dispatch a draft trip
router.post('/:id/dispatch', requireRole('fleet_manager', 'driver'), (req, res) => {
  const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  if (trip.status !== 'Draft') return res.status(400).json({ error: `Only Draft trips can be dispatched (current status: ${trip.status})` });

  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(trip.vehicle_id);
  const driver = db.prepare('SELECT * FROM drivers WHERE id = ?').get(trip.driver_id);

  if (vehicle.status !== 'Available') return res.status(400).json({ error: `Vehicle is not Available (current: ${vehicle.status})` });
  if (driver.status !== 'Available') return res.status(400).json({ error: `Driver is not Available (current: ${driver.status})` });
  if (driver.license_expiry_date < today()) return res.status(400).json({ error: 'Driver license has expired' });

  const tx = db.transaction(() => {
    db.prepare("UPDATE trips SET status = 'Dispatched', dispatched_at = datetime('now'), start_odometer = ? WHERE id = ?")
      .run(vehicle.odometer, trip.id);
    db.prepare("UPDATE vehicles SET status = 'On Trip', updated_at = datetime('now') WHERE id = ?").run(vehicle.id);
    db.prepare("UPDATE drivers SET status = 'On Trip', updated_at = datetime('now') WHERE id = ?").run(driver.id);
  });
  tx();

  const updated = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
  res.json({ trip: updated });
});

// Complete a dispatched trip
router.post('/:id/complete', requireRole('fleet_manager', 'driver'), (req, res) => {
  const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  if (trip.status !== 'Dispatched') return res.status(400).json({ error: `Only Dispatched trips can be completed (current status: ${trip.status})` });

  const { end_odometer, fuel_consumed, revenue } = req.body;
  if (end_odometer == null) return res.status(400).json({ error: 'end_odometer is required to complete a trip' });

  const vehicle = db.prepare('SELECT * FROM vehicles WHERE id = ?').get(trip.vehicle_id);
  if (end_odometer < (trip.start_odometer ?? vehicle.odometer)) {
    return res.status(400).json({ error: 'end_odometer cannot be less than the starting odometer' });
  }
  const actualDistance = end_odometer - (trip.start_odometer ?? vehicle.odometer);

  const tx = db.transaction(() => {
    db.prepare(`UPDATE trips SET status = 'Completed', completed_at = datetime('now'),
        end_odometer = ?, actual_distance = ?, fuel_consumed = ?, revenue = ? WHERE id = ?`)
      .run(end_odometer, actualDistance, fuel_consumed ?? null, revenue ?? 0, trip.id);
    db.prepare("UPDATE vehicles SET status = 'Available', odometer = ?, updated_at = datetime('now') WHERE id = ?")
      .run(end_odometer, trip.vehicle_id);
    db.prepare("UPDATE drivers SET status = 'Available', updated_at = datetime('now') WHERE id = ?").run(trip.driver_id);

    if (fuel_consumed) {
      db.prepare(`INSERT INTO fuel_logs (id, vehicle_id, trip_id, liters, cost, date) VALUES (?,?,?,?,?,?)`)
        .run(uuid(), trip.vehicle_id, trip.id, fuel_consumed, req.body.fuel_cost || 0, today());
    }
  });
  tx();

  const updated = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
  res.json({ trip: updated });
});

// Cancel a trip (Draft or Dispatched)
router.post('/:id/cancel', requireRole('fleet_manager', 'driver'), (req, res) => {
  const trip = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  if (!['Draft', 'Dispatched'].includes(trip.status)) {
    return res.status(400).json({ error: `Only Draft or Dispatched trips can be cancelled (current status: ${trip.status})` });
  }

  const wasDispatched = trip.status === 'Dispatched';
  const tx = db.transaction(() => {
    db.prepare("UPDATE trips SET status = 'Cancelled', cancelled_at = datetime('now') WHERE id = ?").run(trip.id);
    if (wasDispatched) {
      db.prepare("UPDATE vehicles SET status = 'Available', updated_at = datetime('now') WHERE id = ?").run(trip.vehicle_id);
      db.prepare("UPDATE drivers SET status = 'Available', updated_at = datetime('now') WHERE id = ?").run(trip.driver_id);
    }
  });
  tx();

  const updated = db.prepare('SELECT * FROM trips WHERE id = ?').get(req.params.id);
  res.json({ trip: updated });
});

export default router;
