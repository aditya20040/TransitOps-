import api from './api';

// Auth
export const login = (email, password) => api.post('/auth/login', { email, password });
export const register = (payload) => api.post('/auth/register', payload);
export const fetchMe = () => api.get('/auth/me');

// Vehicles
export const listVehicles = (params) => api.get('/vehicles', { params });
export const listAvailableVehicles = () => api.get('/vehicles/available');
export const createVehicle = (payload) => api.post('/vehicles', payload);
export const updateVehicle = (id, payload) => api.put(`/vehicles/${id}`, payload);
export const deleteVehicle = (id) => api.delete(`/vehicles/${id}`);

// Drivers
export const listDrivers = (params) => api.get('/drivers', { params });
export const listAvailableDrivers = () => api.get('/drivers/available');
export const createDriver = (payload) => api.post('/drivers', payload);
export const updateDriver = (id, payload) => api.put(`/drivers/${id}`, payload);
export const deleteDriver = (id) => api.delete(`/drivers/${id}`);

// Trips
export const listTrips = (params) => api.get('/trips', { params });
export const createTrip = (payload) => api.post('/trips', payload);
export const dispatchTrip = (id) => api.post(`/trips/${id}/dispatch`);
export const completeTrip = (id, payload) => api.post(`/trips/${id}/complete`, payload);
export const cancelTrip = (id) => api.post(`/trips/${id}/cancel`);

// Maintenance
export const listMaintenance = (params) => api.get('/maintenance', { params });
export const createMaintenance = (payload) => api.post('/maintenance', payload);
export const closeMaintenance = (id) => api.post(`/maintenance/${id}/close`);

// Fuel logs
export const listFuelLogs = (params) => api.get('/fuel-logs', { params });
export const createFuelLog = (payload) => api.post('/fuel-logs', payload);
export const deleteFuelLog = (id) => api.delete(`/fuel-logs/${id}`);

// Expenses
export const listExpenses = (params) => api.get('/expenses', { params });
export const createExpense = (payload) => api.post('/expenses', payload);
export const deleteExpense = (id) => api.delete(`/expenses/${id}`);

// Dashboard
export const fetchKpis = (params) => api.get('/dashboard/kpis', { params });
export const fetchFilters = () => api.get('/dashboard/filters');

// Reports
export const fetchVehicleSummary = () => api.get('/reports/vehicle-summary');
export const fetchUtilizationTrend = () => api.get('/reports/fleet-utilization-trend');
export const fetchExpenseBreakdown = () => api.get('/reports/expense-breakdown');
export const fetchStatusDistribution = () => api.get('/reports/vehicle-status-distribution');
export const csvExportUrl = () => '/api/reports/vehicle-summary/csv';
