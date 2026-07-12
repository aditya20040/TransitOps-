import { useEffect, useState } from 'react';
import {
  Truck, CheckCircle2, Wrench, Route, Clock, Users, Gauge,
} from 'lucide-react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import DashboardCard from '../components/DashboardCard';
import * as api from '../services/resources';

const COLORS = ['#4f8ff7', '#35c98f', '#f0b429', '#f2545b', '#9d7bf5'];

export default function Dashboard() {
  const [kpis, setKpis] = useState(null);
  const [filters, setFilters] = useState({ types: [], regions: [], statuses: [] });
  const [filterState, setFilterState] = useState({ type: '', status: '', region: '' });
  const [trend, setTrend] = useState([]);
  const [distribution, setDistribution] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.fetchFilters().then(r => setFilters(r.data));
    api.fetchUtilizationTrend().then(r => setTrend(r.data.trend));
    api.fetchStatusDistribution().then(r => setDistribution(r.data.distribution));
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (filterState.type) params.type = filterState.type;
    if (filterState.status) params.status = filterState.status;
    if (filterState.region) params.region = filterState.region;
    api.fetchKpis(params).then(r => setKpis(r.data.kpis)).finally(() => setLoading(false));
  }, [filterState]);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Fleet Dashboard</h1>
          <p className="page-subtitle">Live overview of your transport operations</p>
        </div>
      </div>

      <div className="filter-bar">
        <select value={filterState.type} onChange={e => setFilterState(s => ({ ...s, type: e.target.value }))}>
          <option value="">All vehicle types</option>
          {filters.types.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={filterState.status} onChange={e => setFilterState(s => ({ ...s, status: e.target.value }))}>
          <option value="">All statuses</option>
          {filters.statuses.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={filterState.region} onChange={e => setFilterState(s => ({ ...s, region: e.target.value }))}>
          <option value="">All regions</option>
          {filters.regions.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>

      {loading || !kpis ? (
        <div className="center-loader"><div className="spinner" /></div>
      ) : (
        <div className="kpi-grid">
          <DashboardCard label="Active Vehicles" value={kpis.active_vehicles} icon={Truck} tone="accent" />
          <DashboardCard label="Available Vehicles" value={kpis.available_vehicles} icon={CheckCircle2} tone="green" />
          <DashboardCard label="Vehicles in Maintenance" value={kpis.vehicles_in_maintenance} icon={Wrench} tone="yellow" />
          <DashboardCard label="Active Trips" value={kpis.active_trips} icon={Route} tone="blue" />
          <DashboardCard label="Pending Trips" value={kpis.pending_trips} icon={Clock} tone="purple" />
          <DashboardCard label="Drivers On Duty" value={kpis.drivers_on_duty} icon={Users} tone="blue" />
          <DashboardCard label="Fleet Utilization" value={kpis.fleet_utilization_pct} suffix="%" icon={Gauge} tone="accent" />
        </div>
      )}

      <div className="chart-grid">
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 4 }}>Fleet Utilization Trend</h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-faint)', marginBottom: 16 }}>Last 14 days, % of active fleet on trip</p>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-faint)' }}
                tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-faint)' }} unit="%" />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 8, fontSize: 12.5 }} />
              <Line type="monotone" dataKey="utilization_pct" stroke="var(--accent)" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 4 }}>Vehicle Status Split</h3>
          <p style={{ fontSize: 12.5, color: 'var(--text-faint)', marginBottom: 16 }}>Current fleet distribution</p>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={distribution} dataKey="count" nameKey="status" innerRadius={55} outerRadius={85} paddingAngle={3}>
                {distribution.map((entry, i) => <Cell key={entry.status} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-light)', borderRadius: 8, fontSize: 12.5 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
