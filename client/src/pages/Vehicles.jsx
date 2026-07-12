import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import Table from '../components/Table';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import * as api from '../services/resources';

const VEHICLE_TYPES = ['Van', 'Truck', 'Mini Truck', 'Bus', 'Trailer'];
const STATUS_VALUES = ['Available', 'On Trip', 'In Shop', 'Retired'];

const EMPTY_FORM = {
  registration_number: '', name: '', type: 'Van', max_load_capacity: '',
  odometer: '', acquisition_cost: '', region: '', status: 'Available',
};

export default function Vehicles() {
  const { user } = useAuth();
  const canManage = user.role === 'fleet_manager';
  const [filters, setFilters] = useState({ type: '', status: '' });
  const { data, loading, reload } = useFetch(() => api.listVehicles(filters), [filters.type, filters.status]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setFormError(null); setModalOpen(true); };
  const openEdit = (v) => {
    setEditing(v);
    setForm({
      registration_number: v.registration_number, name: v.name, type: v.type,
      max_load_capacity: v.max_load_capacity, odometer: v.odometer,
      acquisition_cost: v.acquisition_cost, region: v.region, status: v.status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const payload = {
        ...form,
        max_load_capacity: Number(form.max_load_capacity),
        odometer: Number(form.odometer) || 0,
        acquisition_cost: Number(form.acquisition_cost) || 0,
      };
      if (editing) await api.updateVehicle(editing.id, payload);
      else await api.createVehicle(payload);
      setModalOpen(false);
      reload();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to save vehicle');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (v) => {
    if (!confirm(`Delete vehicle ${v.registration_number}?`)) return;
    try {
      await api.deleteVehicle(v.id);
      reload();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete vehicle');
    }
  };

  const columns = [
    { key: 'registration_number', label: 'Registration #' },
    { key: 'name', label: 'Name / Model' },
    { key: 'type', label: 'Type' },
    { key: 'max_load_capacity', label: 'Max Load', render: v => `${v.max_load_capacity} kg` },
    { key: 'odometer', label: 'Odometer', render: v => `${v.odometer.toLocaleString()} km` },
    { key: 'region', label: 'Region' },
    { key: 'status', label: 'Status', render: v => <StatusBadge status={v.status} /> },
    ...(canManage ? [{
      key: 'actions', label: '', render: v => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(v)}><Pencil size={14} /></button>
          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(v)}><Trash2 size={14} /></button>
        </div>
      ),
    }] : []),
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Vehicle Registry</h1>
          <p className="page-subtitle">Master list of fleet vehicles</p>
        </div>
        {canManage && (
          <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> Add Vehicle</button>
        )}
      </div>

      <div className="filter-bar">
        <select value={filters.type} onChange={e => setFilters(f => ({ ...f, type: e.target.value }))}>
          <option value="">All types</option>
          {VEHICLE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {STATUS_VALUES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <Table columns={columns} rows={data?.vehicles} loading={loading} emptyMessage="No vehicles registered yet" />

      {modalOpen && (
        <Modal title={editing ? 'Edit Vehicle' : 'Register Vehicle'} onClose={() => setModalOpen(false)} width={560}>
          <form onSubmit={handleSubmit}>
            {formError && <div className="alert alert-error">{formError}</div>}
            <div className="form-grid">
              <div className="field">
                <label>Registration Number</label>
                <input required value={form.registration_number} onChange={e => setForm(f => ({ ...f, registration_number: e.target.value }))} placeholder="UP32-VN-0501" />
              </div>
              <div className="field">
                <label>Name / Model</label>
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Van-05" />
              </div>
              <div className="field">
                <label>Type</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                  {VEHICLE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Max Load Capacity (kg)</label>
                <input required type="number" min="1" value={form.max_load_capacity} onChange={e => setForm(f => ({ ...f, max_load_capacity: e.target.value }))} />
              </div>
              <div className="field">
                <label>Odometer (km)</label>
                <input type="number" min="0" value={form.odometer} onChange={e => setForm(f => ({ ...f, odometer: e.target.value }))} />
              </div>
              <div className="field">
                <label>Acquisition Cost (₹)</label>
                <input type="number" min="0" value={form.acquisition_cost} onChange={e => setForm(f => ({ ...f, acquisition_cost: e.target.value }))} />
              </div>
              <div className="field">
                <label>Region</label>
                <input value={form.region} onChange={e => setForm(f => ({ ...f, region: e.target.value }))} placeholder="North" />
              </div>
              {editing && (
                <div className="field">
                  <label>Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                    {STATUS_VALUES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving…' : 'Save Vehicle'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
