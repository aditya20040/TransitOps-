import express from 'express';
import db from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

router.get('/kpis', (req, res) => {
  const { type, status, region } = req.query;

  let vehicleFilter = 'WHERE 1=1';
  const params = [];
  if (type) { vehicleFilter += ' AND type = ?'; params.push(type); }
  if (status) { vehicleFilter += ' AND status = ?'; params.push(status); }
  if (region) { vehicleFilter += ' AND region = ?'; params.push(region); }

  const totalVehicles = db.prepare(`SELECT COUNT(*) c FROM vehicles ${vehicleFilter}`).get(...params).c;
  const activeVehicles = db.prepare(`SELECT COUNT(*) c FROM vehicles ${vehicleFilter} AND status != 'Retired'`).get(...params).c;
  const availableVehicles = db.prepare(`SELECT COUNT(*) c FROM vehicles ${vehicleFilter} AND status = 'Available'`).get(...params).c;
  const inMaintenance = db.prepare(`SELECT COUNT(*) c FROM vehicles ${vehicleFilter} AND status = 'In Shop'`).get(...params).c;
  const onTripVehicles = db.prepare(`SELECT COUNT(*) c FROM vehicles ${vehicleFilter} AND status = 'On Trip'`).get(...params).c;

  const activeTrips = db.prepare("SELECT COUNT(*) c FROM trips WHERE status = 'Dispatched'").get().c;
  const pendingTrips = db.prepare("SELECT COUNT(*) c FROM trips WHERE status = 'Draft'").get().c;
  const driversOnDuty = db.prepare("SELECT COUNT(*) c FROM drivers WHERE status = 'On Trip'").get().c;

  const fleetUtilization = activeVehicles > 0 ? Math.round((onTripVehicles / activeVehicles) * 1000) / 10 : 0;

  res.json({
    kpis: {
      total_vehicles: totalVehicles,
      active_vehicles: activeVehicles,
      available_vehicles: availableVehicles,
      vehicles_in_maintenance: inMaintenance,
      active_trips: activeTrips,
      pending_trips: pendingTrips,
      drivers_on_duty: driversOnDuty,
      fleet_utilization_pct: fleetUtilization,
    },
  });
});

router.get('/filters', (req, res) => {
  const types = db.prepare('SELECT DISTINCT type FROM vehicles ORDER BY type').all().map(r => r.type);
  const regions = db.prepare('SELECT DISTINCT region FROM vehicles ORDER BY region').all().map(r => r.region);
  const statuses = ['Available', 'On Trip', 'In Shop', 'Retired'];
  res.json({ types, regions, statuses });
});

export default router;
