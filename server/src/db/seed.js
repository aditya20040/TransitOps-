import db from './index.js';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';

const now = () => new Date().toISOString();

function seedUsers() {
  const users = [
    { name: 'Priya Sharma', email: 'fleet@transitops.com', role: 'fleet_manager', password: 'password123' },
    { name: 'Alex Kumar', email: 'driver@transitops.com', role: 'driver', password: 'password123' },
    { name: 'Meera Iyer', email: 'safety@transitops.com', role: 'safety_officer', password: 'password123' },
    { name: 'Rahul Verma', email: 'finance@transitops.com', role: 'financial_analyst', password: 'password123' },
  ];
  const insert = db.prepare(`INSERT INTO users (id, name, email, password_hash, role) VALUES (?,?,?,?,?)`);
  for (const u of users) {
    const exists = db.prepare('SELECT id FROM users WHERE email=?').get(u.email);
    if (exists) continue;
    const hash = bcrypt.hashSync(u.password, 10);
    insert.run(uuid(), u.name, u.email, hash, u.role);
  }
}

function seedVehicles() {
  const existing = db.prepare('SELECT COUNT(*) c FROM vehicles').get();
  if (existing.c > 0) return [];
  const vehicles = [
    { registration_number: 'UP32-VN-0501', name: 'Van-05', type: 'Van', max_load_capacity: 500, odometer: 12500, acquisition_cost: 850000, status: 'Available', region: 'North' },
    { registration_number: 'UP32-TR-1102', name: 'Truck-11', type: 'Truck', max_load_capacity: 3000, odometer: 45200, acquisition_cost: 2100000, status: 'Available', region: 'North' },
    { registration_number: 'DL08-VN-0902', name: 'Van-09', type: 'Van', max_load_capacity: 600, odometer: 8300, acquisition_cost: 900000, status: 'Available', region: 'South' },
    { registration_number: 'MH04-TR-2201', name: 'Truck-22', type: 'Truck', max_load_capacity: 5000, odometer: 67000, acquisition_cost: 3200000, status: 'In Shop', region: 'West' },
    { registration_number: 'KA05-MT-0301', name: 'Mini-Truck-03', type: 'Mini Truck', max_load_capacity: 1200, odometer: 22100, acquisition_cost: 1200000, status: 'Available', region: 'South' },
    { registration_number: 'UP32-VN-1401', name: 'Van-14', type: 'Van', max_load_capacity: 450, odometer: 30500, acquisition_cost: 780000, status: 'Retired', region: 'North' },
  ];
  const insert = db.prepare(`INSERT INTO vehicles (id, registration_number, name, type, max_load_capacity, odometer, acquisition_cost, status, region) VALUES (?,?,?,?,?,?,?,?,?)`);
  const ids = [];
  for (const v of vehicles) {
    const id = uuid();
    ids.push({ id, ...v });
    insert.run(id, v.registration_number, v.name, v.type, v.max_load_capacity, v.odometer, v.acquisition_cost, v.status, v.region);
  }
  return ids;
}

function seedDrivers() {
  const existing = db.prepare('SELECT COUNT(*) c FROM drivers').get();
  if (existing.c > 0) return [];
  const drivers = [
    { name: 'Alex Kumar', license_number: 'DL-1420110012345', license_category: 'LMV', license_expiry_date: '2027-05-10', contact_number: '9876543210', safety_score: 92, status: 'Available' },
    { name: 'Sunil Yadav', license_number: 'DL-0420110054321', license_category: 'HMV', license_expiry_date: '2026-08-15', contact_number: '9876501234', safety_score: 88, status: 'Available' },
    { name: 'Ravi Singh', license_number: 'DL-0820110098765', license_category: 'HMV', license_expiry_date: '2025-12-01', contact_number: '9876512340', safety_score: 75, status: 'Available' },
    { name: 'Deepak Rao', license_number: 'DL-2920110011122', license_category: 'LMV', license_expiry_date: '2027-01-20', contact_number: '9876523401', safety_score: 95, status: 'Suspended' },
    { name: 'Manoj Tiwari', license_number: 'DL-0120110033445', license_category: 'HMV', license_expiry_date: '2026-11-30', contact_number: '9876534012', safety_score: 80, status: 'Available' },
  ];
  const insert = db.prepare(`INSERT INTO drivers (id, name, license_number, license_category, license_expiry_date, contact_number, safety_score, status) VALUES (?,?,?,?,?,?,?,?)`);
  const ids = [];
  for (const d of drivers) {
    const id = uuid();
    ids.push({ id, ...d });
    insert.run(id, d.name, d.license_number, d.license_category, d.license_expiry_date, d.contact_number, d.safety_score, d.status);
  }
  return ids;
}

function seedOperational(vehicles, drivers) {
  const tripCount = db.prepare('SELECT COUNT(*) c FROM trips').get();
  if (tripCount.c > 0) return;
  if (vehicles.length === 0 || drivers.length === 0) return;

  const v1 = vehicles.find(v => v.name === 'Van-05');
  const v2 = vehicles.find(v => v.name === 'Truck-11');
  const d1 = drivers.find(d => d.name === 'Sunil Yadav');
  const d2 = drivers.find(d => d.name === 'Ravi Singh');

  const insertTrip = db.prepare(`INSERT INTO trips (id, source, destination, vehicle_id, driver_id, cargo_weight, planned_distance, actual_distance, fuel_consumed, revenue, status, start_odometer, end_odometer, created_at, dispatched_at, completed_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const t1 = uuid();
  insertTrip.run(t1, 'Lucknow', 'Kanpur', v1.id, d1.id, 320, 80, 82, 9.5, 6500, 'Completed', 12420, 12502, now(), now(), now());
  const t2 = uuid();
  insertTrip.run(t2, 'Lucknow', 'Delhi', v2.id, d2.id, 2200, 500, 510, 145, 42000, 'Completed', 44690, 45200, now(), now(), now());

  const insertFuel = db.prepare(`INSERT INTO fuel_logs (id, vehicle_id, trip_id, liters, cost, date) VALUES (?,?,?,?,?,?)`);
  insertFuel.run(uuid(), v1.id, t1, 9.5, 950, '2026-07-01');
  insertFuel.run(uuid(), v2.id, t2, 145, 15225, '2026-07-05');

  const insertMaint = db.prepare(`INSERT INTO maintenance_logs (id, vehicle_id, type, description, cost, status, created_at, closed_at) VALUES (?,?,?,?,?,?,?,?)`);
  insertMaint.run(uuid(), v1.id, 'Oil Change', 'Routine oil and filter change', 1800, 'Closed', now(), now());

  const shopTruck = vehicles.find(v => v.name === 'Truck-22');
  if (shopTruck) {
    insertMaint.run(uuid(), shopTruck.id, 'Engine Repair', 'Engine overheating issue', 45000, 'Active', now(), null);
  }

  const insertExpense = db.prepare(`INSERT INTO expenses (id, vehicle_id, category, description, amount, date) VALUES (?,?,?,?,?,?)`);
  insertExpense.run(uuid(), v2.id, 'Toll', 'Yamuna Expressway toll', 850, '2026-07-05');
  insertExpense.run(uuid(), v1.id, 'Toll', 'Kanpur highway toll', 120, '2026-07-01');
}

seedUsers();
const vehicles = seedVehicles();
const drivers = seedDrivers();
seedOperational(vehicles, drivers);

console.log('Seed complete.');
console.log('Demo logins:');
console.log('  Fleet Manager:      fleet@transitops.com / password123');
console.log('  Driver:             driver@transitops.com / password123');
console.log('  Safety Officer:     safety@transitops.com / password123');
console.log('  Financial Analyst:  finance@transitops.com / password123');
