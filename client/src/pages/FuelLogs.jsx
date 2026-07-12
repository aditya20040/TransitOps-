import { useState, useEffect } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Table from '../components/Table';
import Modal from '../components/Modal';
import { useFetch } from '../hooks/useFetch';
import * as api from '../services/resources';

const EXPENSE_CATEGORIES = ['Toll', 'Parking', 'Fine', 'Permit', 'Other'];

export default function FuelLogs() {
  const [tab, setTab] = useState('fuel');
  const [vehicles, setVehicles] = useState([]);

  useEffect(() => {
    api.listVehicles({}).then(r => setVehicles(r.data.vehicles));
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Fuel & Expense Management</h1>
          <p className="page-subtitle">Track fuel logs and other operational expenses per vehicle</p>
        </div>
      </div>

      <div className="tab-bar">
        <button className={`tab-btn ${tab === 'fuel' ? 'tab-btn-active' : ''}`} onClick={() => setTab('fuel')}>Fuel Logs</button>
        <button className={`tab-btn ${tab === 'expenses' ? 'tab-btn-active' : ''}`} onClick={() => setTab('expenses')}>Other Expenses</button>
      </div>

      {tab === 'fuel' ? <FuelTab vehicles={vehicles} /> : <ExpenseTab vehicles={vehicles} />}

      <style>{`
        .tab-bar { display: flex; gap: 4px; margin-bottom: 20px; background: var(--bg-card); border: 1px solid var(--border); border-radius: 10px; padding: 4px; width: fit-content; }
        .tab-btn { padding: 8px 18px; border-radius: 7px; font-size: 13.5px; font-weight: 600; color: var(--text-dim); background: transparent; }
        .tab-btn-active { background: var(--accent); color: #1a0e05; }
      `}</style>
    </div>
  );
}

function FuelTab({ vehicles }) {
  const { data, loading, reload } = useFetch(() => api.listFuelLogs(), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ vehicle_id: '', liters: '', cost: '', date: new Date().toISOString().slice(0, 10) });
  const [formError, setFormError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.createFuelLog({ ...form, liters: Number(form.liters), cost: Number(form.cost) });
      setModalOpen(false);
      reload();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to add fuel log');
    }
  };

  const handleDelete = async (log) => {
    if (!confirm('Delete this fuel log?')) return;
    await api.deleteFuelLog(log.id);
    reload();
  };

  const columns = [
    { key: 'date', label: 'Date' },
    { key: 'vehicle_name', label: 'Vehicle', render: f => `${f.vehicle_name} (${f.registration_number})` },
    { key: 'liters', label: 'Liters', render: f => `${f.liters} L` },
    { key: 'cost', label: 'Cost', render: f => `₹${f.cost.toLocaleString()}` },
    {
      key: 'actions', label: '', render: f => (
        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(f)}><Trash2 size={13} /></button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => { setForm({ vehicle_id: '', liters: '', cost: '', date: new Date().toISOString().slice(0, 10) }); setFormError(null); setModalOpen(true); }}>
          <Plus size={16} /> Log Fuel
        </button>
      </div>
      <Table columns={columns} rows={data?.fuel_logs} loading={loading} emptyMessage="No fuel logs recorded yet" />

      {modalOpen && (
        <Modal title="Log Fuel Fill-up" onClose={() => setModalOpen(false)} width={460}>
          <form onSubmit={handleSubmit}>
            {formError && <div className="alert alert-error">{formError}</div>}
            <div className="field">
              <label>Vehicle</label>
              <select required value={form.vehicle_id} onChange={e => setForm(f => ({ ...f, vehicle_id: e.target.value }))}>
                <option value="">Select vehicle…</option>
                {vehicles.map(v => <option key={v.id} value={v.id}>{v.name} — {v.registration_number}</option>)}
              </select>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Liters</label>
                <input required type="number" step="0.1" value={form.liters} onChange={e => setForm(f => ({ ...f, liters: e.target.value }))} />
              </div>
              <div className="field">
                <label>Cost (₹)</label>
                <input required type="number" value={form.cost} onChange={e => setForm(f => ({ ...f, cost: e.target.value }))} />
              </div>
            </div>
            <div className="field">
              <label>Date</label>
              <input required type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function ExpenseTab({ vehicles }) {
  const { data, loading, reload } = useFetch(() => api.listExpenses(), []);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ vehicle_id: '', category: 'Toll', description: '', amount: '', date: new Date().toISOString().slice(0, 10) });
  const [formError, setFormError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    try {
      await api.createExpense({ ...form, amount: Number(form.amount) });
      setModalOpen(false);
      reload();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to add expense');
    }
  };

  const handleDelete = async (exp) => {
    if (!confirm('Delete this expense?')) return;
    await api.deleteExpense(exp.id);
    reload();
  };

  const columns = [
    { key: 'date', label: 'Date' },
    { key: 'category', label: 'Category' },
    { key: 'vehicle_name', label: 'Vehicle', render: e => e.vehicle_name || '—' },
    { key: 'description', label: 'Description' },
    { key: 'amount', label: 'Amount', render: e => `₹${e.amount.toLocaleString()}` },
    {
      key: 'actions', label: '', render: e => (
        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(e)}><Trash2 size={13} /></button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
        <button className="btn btn-primary" onClick={() => { setForm({ vehicle_id: '', category: 'Toll', description: '', amount: '', date: new Date().toISOString().slice(0, 10) }); setFormError(null); setModalOpen(true); }}>
          <Plus size={16} /> Log Expense
        </button>
      </div>
      <Table columns={columns} rows={data?.expenses} loading={loading} emptyMessage="No expenses recorded yet" />

      {modalOpen && (
        <Modal title="Log Expense" onClose={() => setModalOpen(false)} width={460}>
          <form onSubmit={handleSubmit}>
            {formError && <div className="alert alert-error">{formError}</div>}
            <div className="field">
              <label>Vehicle (optional)</label>
              <select value={form.vehicle_id} onChange={e => setForm(f => ({ ...f, vehicle_id: e.target.value }))}>
                <option value="">General / not vehicle-specific</option>
                {vehicles.map(v => <option key={v.id} value={v.id}>{v.name} — {v.registration_number}</option>)}
              </select>
            </div>
            <div className="form-grid">
              <div className="field">
                <label>Category</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  {EXPENSE_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Amount (₹)</label>
                <input required type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              </div>
            </div>
            <div className="field">
              <label>Description</label>
              <input value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="field">
              <label>Date</label>
              <input required type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
