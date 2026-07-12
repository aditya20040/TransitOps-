import express from 'express';
import { Parser as Json2CsvParser } from 'json2csv';
import db from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();
router.use(requireAuth);

function buildVehicleReport() {
  const vehicles = db.prepare('SELECT * FROM vehicles').all();

  return vehicles.map(v => {
    const fuel = db.prepare('SELECT COALESCE(SUM(liters),0) liters, COALESCE(SUM(cost),0) cost FROM fuel_logs WHERE vehicle_id = ?').get(v.id);
    const maintenance = db.prepare("SELECT COALESCE(SUM(cost),0) cost FROM maintenance_logs WHERE vehicle_id = ?").get(v.id);
    const tripStats = db.prepare(`
      SELECT COALESCE(SUM(actual_distance),0) distance, COALESCE(SUM(revenue),0) revenue, COUNT(*) trip_count
      FROM trips WHERE vehicle_id = ? AND status = 'Completed'`).get(v.id);
    const expenses = db.prepare('SELECT COALESCE(SUM(amount),0) amount FROM expenses WHERE vehicle_id = ?').get(v.id);

    const totalFuelCost = fuel.cost;
    const totalMaintenanceCost = maintenance.cost;
    const totalExpenses = expenses.amount;
    const operationalCost = totalFuelCost + totalMaintenanceCost + totalExpenses;
    const fuelEfficiency = fuel.liters > 0 ? Math.round((tripStats.distance / fuel.liters) * 100) / 100 : null;
    const roi = v.acquisition_cost > 0
      ? Math.round(((tripStats.revenue - operationalCost) / v.acquisition_cost) * 10000) / 100
      : null;

    return {
      vehicle_id: v.id,
      registration_number: v.registration_number,
      name: v.name,
      type: v.type,
      status: v.status,
      region: v.region,
      total_distance_km: tripStats.distance,
      total_trips: tripStats.trip_count,
      total_revenue: tripStats.revenue,
      total_fuel_liters: fuel.liters,
      total_fuel_cost: totalFuelCost,
      total_maintenance_cost: totalMaintenanceCost,
      total_other_expenses: totalExpenses,
      operational_cost: Math.round(operationalCost * 100) / 100,
      fuel_efficiency_km_per_l: fuelEfficiency,
      acquisition_cost: v.acquisition_cost,
      roi_pct: roi,
    };
  });
}

router.get('/vehicle-summary', (req, res) => {
  res.json({ report: buildVehicleReport() });
});

router.get('/vehicle-summary/csv', (req, res) => {
  const report = buildVehicleReport();
  const fields = [
    'registration_number', 'name', 'type', 'status', 'region',
    'total_distance_km', 'total_trips', 'total_revenue',
    'total_fuel_liters', 'total_fuel_cost', 'total_maintenance_cost',
    'total_other_expenses', 'operational_cost', 'fuel_efficiency_km_per_l',
    'acquisition_cost', 'roi_pct',
  ];
  const parser = new Json2CsvParser({ fields });
  const csv = parser.parse(report);
  res.header('Content-Type', 'text/csv');
  res.attachment('transitops_vehicle_report.csv');
  res.send(csv);
});

router.get('/fleet-utilization-trend', (req, res) => {
  // Utilization trend by day over the last 14 days, based on dispatched trips overlapping that day
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().slice(0, 10));
  }
  const totalVehicles = db.prepare("SELECT COUNT(*) c FROM vehicles WHERE status != 'Retired'").get().c || 1;

  const trend = days.map(day => {
    const onTrip = db.prepare(`
      SELECT COUNT(DISTINCT vehicle_id) c FROM trips
      WHERE status IN ('Dispatched','Completed')
        AND date(dispatched_at) <= date(?)
        AND (completed_at IS NULL OR date(completed_at) >= date(?))
    `).get(day, day).c;
    return { date: day, utilization_pct: Math.round((onTrip / totalVehicles) * 1000) / 10 };
  });

  res.json({ trend });
});

router.get('/expense-breakdown', (req, res) => {
  const fuel = db.prepare('SELECT COALESCE(SUM(cost),0) c FROM fuel_logs').get().c;
  const maintenance = db.prepare('SELECT COALESCE(SUM(cost),0) c FROM maintenance_logs').get().c;
  const other = db.prepare("SELECT category, COALESCE(SUM(amount),0) c FROM expenses GROUP BY category").all();

  const breakdown = [
    { category: 'Fuel', amount: fuel },
    { category: 'Maintenance', amount: maintenance },
    ...other.map(o => ({ category: o.category, amount: o.c })),
  ];
  res.json({ breakdown });
});

router.get('/vehicle-status-distribution', (req, res) => {
  const rows = db.prepare('SELECT status, COUNT(*) count FROM vehicles GROUP BY status').all();
  res.json({ distribution: rows });
});

export default router;
