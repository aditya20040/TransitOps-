import { useState } from 'react';
import { Plus, Pencil, Trash2, AlertTriangle } from 'lucide-react';
import Table from '../components/Table';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../hooks/useFetch';
import * as api from '../services/resources';

const STATUS_VALUES = ['Available', 'On Trip', 'Off Duty', 'Suspended'];
const LICENSE_CATEGORIES = ['LMV', 'HMV', 'MCWG', 'Transport'];

const EMPTY_FORM = {
  name: '', license_number: '', license_category: 'LMV', license_expiry_date: '',
  contact_number: '', safety_score: 100, status: 'Available',
};

function isExpired(dateStr) {
  return dateStr < new Date().toISOString().slice(0, 10);
}

export default function Drivers() {
  const { user } = useAuth();
  const canManage = user.role === 'fleet_manager' || user.role === 'safety_officer';
  const [filters, setFilters] = useState({ status: '' });
  const { data, loading, reload } = useFetch(() => api.listDrivers(filters), [filters.status]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setFormError(null); setModalOpen(true); };
  const openEdit = (d) => {
    setEditing(d);
    setForm({
      name: d.name, license_number: d.license_number, license_category: d.license_category,
      license_expiry_date: d.license_expiry_date, contact_number: d.contact_number,
      safety_score: d.safety_score, status: d.status,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      const payload = { ...form, safety_score: Number(form.safety_score) };
      if (editing) await api.updateDriver(editing.id, payload);
      else await api.createDriver(payload);
      setModalOpen(false);
      reload();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to save driver');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (d) => {
    if (!confirm(`Delete driver ${d.name}?`)) return;
    try {
      await api.deleteDriver(d.id);
      reload();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete driver');
    }
  };

  const columns = [
    { key: 'name', label: 'Name' },
    { key: 'license_number', label: 'License #' },
    { key: 'license_category', label: 'Category' },
    {
      key: 'license_expiry_date', label: 'License Expiry', render: d => (
        <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: isExpired(d.license_expiry_date) ? 'var(--red)' : 'inherit' }}>
          {isExpired(d.license_expiry_date) && <AlertTriangle size={13} />}
          {d.license_expiry_date}
        </span>
      ),
    },
    { key: 'contact_number', label: 'Contact' },
    { key: 'safety_score', label: 'Safety Score' },
    { key: 'status', label: 'Status', render: d => <StatusBadge status={d.status} /> },
    ...(canManage ? [{
      key: 'actions', label: '', render: d => (
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-secondary btn-sm" onClick={() => openEdit(d)}><Pencil size={14} /></button>
          <button className="btn btn-danger btn-sm" onClick={() => handleDelete(d)}><Trash2 size={14} /></button>
        </div>
      ),
    }] : []),
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Driver Management</h1>
          <p className="page-subtitle">Profiles, license compliance, and safety scores</p>
        </div>
        {canManage && (
          <button className="btn btn-primary" onClick={openCreate}><Plus size={16} /> Add Driver</button>
        )}
      </div>

      <div className="filter-bar">
        <select value={filters.status} onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}>
          <option value="">All statuses</option>
          {STATUS_VALUES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <Table columns={columns} rows={data?.drivers} loading={loading} emptyMessage="No drivers registered yet" />

      {modalOpen && (
        <Modal title={editing ? 'Edit Driver' : 'Add Driver'} onClose={() => setModalOpen(false)} width={560}>
          <form onSubmit={handleSubmit}>
            {formError && <div className="alert alert-error">{formError}</div>}
            <div className="form-grid">
              <div className="field">
                <label>Full Name</label>
                <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="field">
                <label>License Number</label>
                <input required value={form.license_number} onChange={e => setForm(f => ({ ...f, license_number: e.target.value }))} />
              </div>
              <div className="field">
                <label>License Category</label>
                <select value={form.license_category} onChange={e => setForm(f => ({ ...f, license_category: e.target.value }))}>
                  {LICENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label>License Expiry Date</label>
                <input required type="date" value={form.license_expiry_date} onChange={e => setForm(f => ({ ...f, license_expiry_date: e.target.value }))} />
              </div>
              <div className="field">
                <label>Contact Number</label>
                <input required value={form.contact_number} onChange={e => setForm(f => ({ ...f, contact_number: e.target.value }))} />
              </div>
              <div className="field">
                <label>Safety Score</label>
                <input type="number" min="0" max="100" value={form.safety_score} onChange={e => setForm(f => ({ ...f, safety_score: e.target.value }))} />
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
              <button type="submit" className="btn btn-primary" disabled={submitting}>{submitting ? 'Saving…' : 'Save Driver'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
