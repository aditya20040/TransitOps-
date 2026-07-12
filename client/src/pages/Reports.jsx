import { useState } from 'react';
import { Download } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell,
} from 'recharts';
import Table from '../components/Table';
import { useFetch } from '../hooks/useFetch';
import * as api from '../services/resources';

const COLORS = ['#4f8ff7', '#35c98f', '#f0b429', '#f2545b', '#9d7bf5', '#ff8a3d'];

export default function Reports() {
  const { data: summaryData, loading: summaryLoading } = useFetch(() => api.fetchVehicleSummary(), []);
  const { data: breakdownData, loading: breakdownLoading } = useFetch(() => api.fetchExpenseBreakdown(), []);
  const [downloading, setDownloading] = useState(false);

  const report = summaryData?.report || [];

  const handleExportCsv = async () => {
    setDownloading(true);
    try {
      const res = await fetch(api.csvExportUrl(), {
        headers: { Authorization: `Bearer ${localStorage.getItem('transitops_token')}` },
      });
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'transitops_vehicle_report.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  const columns = [
    { key: 'registration_number', label: 'Vehicle' },
    { key: 'total_distance_km', label: 'Distance', render: r => `${r.total_distance_km} km` },
    { key: 'fuel_efficiency_km_per_l', label: 'Fuel Efficiency', render: r => r.fuel_efficiency_km_per_l != null ? `${r.fuel_efficiency_km_per_l} km/L` : '—' },
    { key: 'operational_cost', label: 'Operational Cost', render: r => `₹${r.operational_cost.toLocaleString()}` },
    { key: 'total_revenue', label: 'Revenue', render: r => `₹${r.total_revenue.toLocaleString()}` },
    { key: 'roi_pct', label: 'ROI', render: r => r.roi_pct != null ? `${r.roi_pct}%` : '—' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reports & Analytics</h1>
          <p className="page-subtitle">Fuel efficiency, operational cost, and ROI by vehicle</p>
        </div>
        <button className="btn btn-primary" onClick={handleExportCsv} disabled={downloading}>
          <Download size={16} /> {downloading ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>

      <div className="chart-grid">
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 4 }}>Operational Cost by Vehicle</h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-faint)', marginBottom: 16 }}>Fuel + maintenance + other expenses (₹)</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={report}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="registration_number" tick={{ fontSize: 10, fill: 'var(--text-faint)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-faint)' }} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 8, fontSize: 12.5 }} />
              <Bar dataKey="operational_cost" fill="var(--accent)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 4 }}>Expense Breakdown</h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-faint)', marginBottom: 16 }}>Fleet-wide, by category</p>
          {breakdownLoading ? <div className="center-loader"><div className="spinner" /></div> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={breakdownData?.breakdown || []} dataKey="amount" nameKey="category" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {(breakdownData?.breakdown || []).map((entry, i) => <Cell key={entry.category} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 8, fontSize: 12.5 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <h3 style={{ fontSize: 15, marginBottom: 12 }}>Per-Vehicle Summary</h3>
      <Table columns={columns} rows={report} loading={summaryLoading} emptyMessage="No data available yet" />
    </div>
  );
}
