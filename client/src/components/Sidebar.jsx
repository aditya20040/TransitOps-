import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Truck, Users, Route, Wrench, Fuel, BarChart3, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: null },
  { to: '/vehicles', label: 'Vehicles', icon: Truck, roles: null },
  { to: '/drivers', label: 'Drivers', icon: Users, roles: null },
  { to: '/trips', label: 'Trips', icon: Route, roles: null },
  { to: '/maintenance', label: 'Maintenance', icon: Wrench, roles: null },
  { to: '/fuel-logs', label: 'Fuel & Expenses', icon: Fuel, roles: null },
  { to: '/reports', label: 'Reports', icon: BarChart3, roles: null },
];

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth();

  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">T</div>
          <div>
            <div className="brand-name">TransitOps</div>
            <div className="brand-tag">Transport Operations</div>
          </div>
          <button className="sidebar-close" onClick={onClose}><X size={20} /></button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.filter(item => !item.roles || item.roles.includes(user?.role)).map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`}
              onClick={onClose}
            >
              <item.icon size={18} strokeWidth={2} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-text">TransitOps v1.0</div>
          <div className="sidebar-footer-text">SQLite · JWT Auth</div>
        </div>
      </aside>

      <style>{`
        .sidebar {
          width: 240px;
          flex-shrink: 0;
          background: var(--bg-elevated);
          border-right: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          height: 100vh;
          position: sticky;
          top: 0;
        }
        .sidebar-brand {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 22px 20px;
          border-bottom: 1px solid var(--border);
          position: relative;
        }
        .brand-mark {
          width: 34px; height: 34px;
          border-radius: 9px;
          background: linear-gradient(135deg, var(--accent), #ffb46b);
          color: #1a0e05;
          display: flex; align-items: center; justify-content: center;
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 17px;
        }
        .brand-name { font-family: var(--font-display); font-weight: 700; font-size: 16px; }
        .brand-tag { font-size: 11px; color: var(--text-faint); }
        .sidebar-close { display: none; background: none; color: var(--text-dim); position: absolute; right: 14px; top: 20px; }
        .sidebar-nav { flex: 1; padding: 14px 12px; display: flex; flex-direction: column; gap: 2px; overflow-y: auto; }
        .sidebar-link {
          display: flex; align-items: center; gap: 12px;
          padding: 10px 12px;
          border-radius: 8px;
          color: var(--text-dim);
          font-size: 14px;
          font-weight: 500;
          transition: all 0.12s ease;
        }
        .sidebar-link:hover { background: var(--bg-hover); color: var(--text); }
        .sidebar-link-active {
          background: var(--accent-glow);
          color: var(--accent);
        }
        .sidebar-footer { padding: 16px 20px; border-top: 1px solid var(--border); }
        .sidebar-footer-text { font-size: 11px; color: var(--text-faint); line-height: 1.6; }
        .sidebar-backdrop { display: none; }

        @media (max-width: 900px) {
          .sidebar {
            position: fixed;
            left: 0; top: 0;
            transform: translateX(-100%);
            transition: transform 0.2s ease;
            z-index: 60;
          }
          .sidebar-open { transform: translateX(0); }
          .sidebar-close { display: block; }
          .sidebar-backdrop {
            display: block;
            position: fixed; inset: 0;
            background: rgba(0,0,0,0.5);
            z-index: 50;
          }
        }
      `}</style>
    </>
  );
}
