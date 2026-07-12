import { useState } from 'react';
import { Plus, Send, CheckCircle2, XCircle } from 'lucide-react';
import Table from '../components/Table';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { useFetch } from '../hooks/useFetch';
import * as api from '../services/resources';

const STATUS_VALUES = ['Draft', 'Dispatched', 'Completed', 'Cancelled'];

const EMPTY_FORM = { source: '', destination: '', vehicle_id: '', driver_id: '', cargo_weight: '', planned_distance: '' };

export default function Trips() {
  const [filters, setFilters] = useState({ status: '' });
  const { data, loading, reload } = useFetch(() => api.listTrips(filters), [filters.status]);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [availableVehicles, setAvailableVehicles] = useState([]);
  const [availableDrivers, setAvailableDrivers] = useState([]);

  const [completeModal, setCompleteModal] = useState(null);
  const [completeForm, setCompleteForm] = useState({ end_odometer: '', fuel_consumed: '', fuel_cost: '', revenue: '' });
  const [completeError, setCompleteError] = useState(null);

  const openCreate = async () => {
    setForm(EMPTY_FORM);
    setFormError(null);
    const [v, d] = await Promise.all([api.listAvailableVehicles(), api.listAvailableDrivers()]);
    setAvailableVehicles(v.data.vehicles);
    setAvailableDrivers(d.data.drivers);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await api.createTrip({
        ...form,
        cargo_weight: Number(form.cargo_weight),
        planned_distance: Number(form.planned_distance),
      });
      setModalOpen(false);
      reload();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to create trip');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDispatch = async (trip) => {
    try {
      await api.dispatchTrip(trip.id);
      reload();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to dispatch trip');
    }
  };

  const handleCancel = async (trip) => {
    if (!confirm('Cancel this trip?')) return;
    try {
      await api.cancelTrip(trip.id);
      reload();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to cancel trip');
    }
  };

  const openComplete = (trip) => {
    setCompleteModal(trip);
    setCompleteForm({ end_odometer: '', fuel_consumed: '', fuel_cost: '', revenue: '' });
    setCompleteError(null);
  };

  const handleComplete = async (e) => {
    e.preventDefault();
    setCompleteError(null);
    try {
      await api.completeTrip(completeModal.id, {
        end_odometer: Number(completeForm.end_odometer),
        fuel_consumed: completeForm.fuel_consumed ? Number(completeForm.fuel_consumed) : null,
        fuel_cost: completeForm.fuel_cost ? Number(completeForm.fuel_cost) : 0,
        revenue: completeForm.revenue ? Number(completeForm.revenue) : 0,
      });
      setCompleteModal(null);
      reload();
    } catch (err) {
      setCompleteError(err.response?.data?.error || 'Failed to complete trip');
    }
  };

  const columns = [
    { key: 'source', label: 'Route', render: t => `${t.source} → ${t.destination}` },
    { key: 'vehicle_name', label: 'Vehicle', render: t => `${t.vehicle_name} (${t.registration_number})` },
    { key: 'driver_name', label: 'Driver' },
    { key: 'cargo_weight', label: 'Cargo', render: t => `${t.cargo_weight} kg` },
    { key: 'planned_distance', label: 'Planned Dist.', render: t => `${t.planned_distance} km` },
    { key: 'status', label: 'Status', render: t => <StatusBadge status={t.status} /> },
    {
      key: 'actions', label: '', render: t => (
        <div style={{ display: 'flex', gap: 6 }}>
          {t.status === 'Draft' && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => handleDispatch(t)}><Send size={13} /> Dispatch</button>
              <button className="btn btn-danger btn-sm" onClick={() => handleCancel(t)}><XCircle size={13} /></button>
            </>
          )}
          {t.status === 'Dispatched' && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => openComplete(t)}><CheckCircle2 size={13} /> Complete</button>
              <button className="btn btn-danger btn-sm" onClick={() => handleCancel(t)}><XCircle size={13} /></button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Trip Management</h1>
          <p className="page-subtitle">Create, dispatch, and track trips end-to-end</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> New Trip</button>
      </div>

      <div className="filter-bar">
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {STATUS_VALUES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <Table columns={columns} rows={data?.trips} loading={loading} emptyMessage="No trips yet — create one to get started" />

      {modalOpen && (
        <Modal title="Create Trip" onClose={() => setModalOpen(false)} width={560}>
          <form onSubmit={handleSubmit}>
            {formError && <div className="alert alert-error">{formError}</div>}
            <div className="form-grid">
              <div className="field">
                <label>Source</label>
                <input required value={form.source} onChange={e => setForm(f => ({ ...f, source: e.target.value }))} />
              </div>
              <div className="field">
                <label>Destination</label>
                <input required value={form.destination} onChange={e => setForm(f => ({ ...f, destination: e.target.value }))} />
              </div>
              <div className="field">
                <label>Vehicle ({availableVehicles.length} available)</label>
                <select required value={form.vehicle_id} onChange={e => setForm(f => ({ ...f, vehicle_id: e.target.value }))}>
                  <option value="">Select vehicle…</option>
                  {availableVehicles.map(v => (
                    <option key={v.id} value={v.id}>{v.name} — {v.registration_number} (max {v.max_load_capacity}kg)</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Driver ({availableDrivers.length} available)</label>
                <select required value={form.driver_id} onChange={e => setForm(f => ({ ...f, driver_id: e.target.value }))}>
                  <option value="">Select driver…</option>
                  {availableDrivers.map(d => (
                    <option key={d.id} value={d.id}>{d.name} — {d.license_number}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Cargo Weight (kg)</label>
                <input required type="number" min="1" value={form.cargo_weight} onChange={e => setForm(f => ({ ...f, cargo_weight: e.target.value }))} />
              </div>
              <div className="field">
                <label>Planned Distance (km)</label>
                <input required type="number" min="1" value={form.planned_distance} onChange={e => setForm(f => ({ ...f, planned_distance: e.target.value }))} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Creating…' : 'Create Trip (Draft)'}</button>
            </div>
          </form>
        </Modal>
      )}

      {completeModal && (
        <Modal title={`Complete Trip: ${completeModal.source} → ${completeModal.destination}`} onClose={() => setCompleteModal(null)} width={480}>
          <form onSubmit={handleComplete}>
            {completeError && <div className="alert alert-error">{completeError}</div>}
            <div className="field">
              <label>Final Odometer Reading (km)</label>
              <input required type="number" value={completeForm.end_odometer} onChange={e => setCompleteForm(f => ({ ...f, end_odometer: e.target.value }))} />
              <div className="hint">Starting odometer: {completeModal.start_odometer} km</div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Fuel Consumed (L)</label>
                <input type="number" step="0.1" value={completeForm.fuel_consumed} onChange={e => setCompleteForm(f => ({ ...f, fuel_consumed: e.target.value }))} />
              </div>
              <div className="field">
                <label>Fuel Cost (₹)</label>
                <input type="number" value={completeForm.fuel_cost} onChange={e => setCompleteForm(f => ({ ...f, fuel_cost: e.target.value }))} />
              </div>
            </div>
            <div className="field">
              <label>Trip Revenue (₹)</label>
              <input type="number" value={completeForm.revenue} onChange={e => setCompleteForm(f => ({ ...f, revenue: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setCompleteModal(null)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Mark Completed</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
