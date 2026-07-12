import { useState, useRef, useEffect } from 'react';
import { Menu, LogOut, ChevronDown } from 'lucide-react';
import { useAuth, ROLE_LABELS } from '../context/AuthContext';

export default function Navbar({ onMenuClick, title }) {
  const { user, logout, roleLabel } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const initials = (user?.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <header className="navbar">
      <button className="navbar-menu-btn" onClick={onMenuClick}><Menu size={20} /></button>
      <h1 className="navbar-title">{title}</h1>

      <div className="navbar-user" ref={ref}>
        <button className="navbar-user-btn" onClick={() => setMenuOpen(o => !o)}>
          <div className="navbar-avatar">{initials}</div>
          <div className="navbar-user-text">
            <div className="navbar-user-name">{user?.name}</div>
            <div className="navbar-user-role">{roleLabel}</div>
          </div>
          <ChevronDown size={16} color="var(--text-faint)" />
        </button>
        {menuOpen && (
          <div className="navbar-dropdown">
            <div className="navbar-dropdown-info">
              <div className="navbar-dropdown-name">{user?.name}</div>
              <div className="navbar-dropdown-email">{user?.email}</div>
            </div>
            <button className="navbar-dropdown-item" onClick={logout}>
              <LogOut size={16} /> Sign out
            </button>
          </div>
        )}
      </div>

      <style>{`
        .navbar {
          height: 64px;
          display: flex;
          align-items: center;
          gap: 16px;
          padding: 0 24px;
          border-bottom: 1px solid var(--border);
          background: var(--bg);
          position: sticky;
          top: 0;
          z-index: 40;
        }
        .navbar-menu-btn { display: none; background: none; color: var(--text); padding: 4px; }
        .navbar-title { font-size: 17px; font-weight: 600; flex: 1; }
        .navbar-user { position: relative; }
        .navbar-user-btn {
          display: flex; align-items: center; gap: 10px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          padding: 6px 12px 6px 6px;
          border-radius: 10px;
        }
        .navbar-user-btn:hover { border-color: var(--border-light); }
        .navbar-avatar {
          width: 30px; height: 30px; border-radius: 8px;
          background: linear-gradient(135deg, var(--blue), var(--purple));
          display: flex; align-items: center; justify-content: center;
          font-size: 12px; font-weight: 700; color: #fff;
        }
        .navbar-user-text { text-align: left; }
        .navbar-user-name { font-size: 13px; font-weight: 600; }
        .navbar-user-role { font-size: 11px; color: var(--text-faint); }
        .navbar-dropdown {
          position: absolute; right: 0; top: calc(100% + 8px);
          width: 220px;
          background: var(--bg-card);
          border: 1px solid var(--border-light);
          border-radius: 10px;
          padding: 6px;
          box-shadow: 0 12px 30px rgba(0,0,0,0.4);
        }
        .navbar-dropdown-info { padding: 10px 12px; border-bottom: 1px solid var(--border); margin-bottom: 6px; }
        .navbar-dropdown-name { font-size: 13.5px; font-weight: 600; }
        .navbar-dropdown-email { font-size: 12px; color: var(--text-faint); margin-top: 2px; }
        .navbar-dropdown-item {
          width: 100%;
          display: flex; align-items: center; gap: 8px;
          padding: 9px 12px;
          background: none;
          border-radius: 6px;
          color: var(--red);
          font-size: 13.5px;
          font-weight: 500;
        }
        .navbar-dropdown-item:hover { background: rgba(242, 84, 91, 0.1); }

        @media (max-width: 900px) {
          .navbar-menu-btn { display: block; }
          .navbar-user-text { display: none; }
        }
      `}</style>
    </header>
  );
}
