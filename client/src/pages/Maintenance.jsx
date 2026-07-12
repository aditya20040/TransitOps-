import { useState, useEffect } from 'react';
import { Plus, CheckCircle2 } from 'lucide-react';
import Table from '../components/Table';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import * as api from '../services/resources';

const EMPTY_FORM = { vehicle_id: '', type: '', description: '', cost: '' };

export default function Maintenance() {
  const { user } = useAuth();
  const canManage = user.role === 'fleet_manager';
  const [filters, setFilters] = useState({ status: '' });
  const { data, loading, reload } = useFetch(() => api.listMaintenance(filters), [filters.status]);

  const [vehicles, setVehicles] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.listVehicles({}).then(r => setVehicles(r.data.vehicles));
  }, []);

  const openCreate = () => { setForm(EMPTY_FORM); setFormError(null); setModalOpen(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await api.createMaintenance({ ...form, cost: Number(form.cost) || 0 });
      setModalOpen(false);
      reload();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to create maintenance record');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = async (log) => {
    try {
      await api.closeMaintenance(log.id);
      reload();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to close maintenance record');
    }
  };

  const eligibleVehicles = vehicles.filter(v => v.status !== 'On Trip');

  const columns = [
    { key: 'registration_number', label: 'Vehicle', render: m => `${m.vehicle_name} (${m.registration_number})` },
    { key: 'type', label: 'Type' },
    { key: 'description', label: 'Description' },
    { key: 'cost', label: 'Cost', render: m => `₹${m.cost.toLocaleString()}` },
    { key: 'status', label: 'Status', render: m => <StatusBadge status={m.status} /> },
    { key: 'created_at', label: 'Opened', render: m => m.created_at?.slice(0, 10) },
    ...(canManage ? [{
      key: 'actions', label: '', render: m => (
        m.status === 'Active'
          ? <button className="btn btn-secondary btn-sm" onClick={() => handleClose(m)}><CheckCircle2 size={13} /> Close</button>
          : null
      ),
    }] : []),
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Maintenance</h1>
          <p className="page-subtitle">Track vehicle service records — opening a record puts the vehicle In Shop</p>
        </div>
        {canManage && (
          <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> New Maintenance Record</button>
        )}
      </div>

      <div className="filter-bar">
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          <option value="Active">Active</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      <Table columns={columns} rows={data?.maintenance_logs} loading={loading} emptyMessage="No maintenance records yet" />

      {modalOpen && (
        <Modal title="New Maintenance Record" onClose={() => setModalOpen(false)} width={520}>
          <form onSubmit={handleSubmit}>
            {formError && <div className="alert alert-error">{formError}</div>}
            <div className="field">
              <label>Vehicle</label>
              <select required value={form.vehicle_id} onChange={e => setForm(f => ({ ...f, vehicle_id: e.target.value }))}>
                <option value="">Select vehicle…</option>
                {eligibleVehicles.map(v => (
                  <option key={v.id} value={v.id}>{v.name} — {v.registration_number} ({v.status})</option>
                ))}
              </select>
              <div className="hint">Vehicles currently On Trip cannot be sent to maintenance</div>
            </div>
            <div className="field">
              <label>Maintenance Type</label>
              <input required value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} placeholder="Oil Change, Tire Replacement…" />
            </div>
            <div className="field">
              <label>Description</label>
              <textarea rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="field">
              <label>Estimated Cost (₹)</label>
              <input type="number" min="0" value={form.cost} onChange={e => setForm(f => ({ ...f, cost: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving…' : 'Open Record'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
