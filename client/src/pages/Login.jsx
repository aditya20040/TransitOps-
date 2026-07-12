import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  { role: 'Fleet Manager', email: 'fleet@transitops.com' },
  { role: 'Driver', email: 'driver@transitops.com' },
  { role: 'Safety Officer', email: 'safety@transitops.com' },
  { role: 'Financial Analyst', email: 'finance@transitops.com' },
];

export default function Login() {
  const { doLogin, loading, error } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await doLogin(email, password);
    if (ok) navigate('/');
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
  };

  return (
    <div className="login-page">
      <div className="login-panel">
        <div className="login-brand">
          <div className="login-brand-mark"><Truck size={22} /></div>
          <div>
            <div className="login-brand-name">TransitOps</div>
            <div className="login-brand-tag">Smart Transport Operations Platform</div>
          </div>
        </div>

        <h2 className="login-heading">Sign in to your account</h2>
        <p className="login-subheading">Manage vehicles, drivers, trips, and fleet analytics in one place.</p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label>Email</label>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@transitops.com" />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }} disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="login-demo">
          <div className="login-demo-title">Demo accounts (password: password123)</div>
          <div className="login-demo-list">
            {DEMO_ACCOUNTS.map(acc => (
              <button key={acc.email} className="login-demo-chip" onClick={() => fillDemo(acc.email)} type="button">
                {acc.role}
              </button>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background:
            radial-gradient(circle at 20% 20%, rgba(255,138,61,0.08), transparent 40%),
            radial-gradient(circle at 80% 80%, rgba(79,143,247,0.08), transparent 40%),
            var(--bg);
          padding: 20px;
        }
        .login-panel {
          width: 100%;
          max-width: 420px;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 36px 32px;
        }
        .login-brand { display: flex; align-items: center; gap: 12px; margin-bottom: 32px; }
        .login-brand-mark {
          width: 42px; height: 42px; border-radius: 11px;
          background: linear-gradient(135deg, var(--accent), #ffb46b);
          display: flex; align-items: center; justify-content: center;
          color: #1a0e05;
        }
        .login-brand-name { font-family: var(--font-display); font-weight: 700; font-size: 18px; }
        .login-brand-tag { font-size: 12px; color: var(--text-faint); }
        .login-heading { font-size: 20px; margin-bottom: 6px; }
        .login-subheading { font-size: 13.5px; color: var(--text-dim); margin-bottom: 24px; line-height: 1.5; }
        .login-demo { margin-top: 26px; padding-top: 20px; border-top: 1px solid var(--border); }
        .login-demo-title { font-size: 12px; color: var(--text-faint); margin-bottom: 10px; }
        .login-demo-list { display: flex; flex-wrap: wrap; gap: 8px; }
        .login-demo-chip {
          background: var(--bg-elevated);
          border: 1px solid var(--border-light);
          color: var(--text-dim);
          padding: 6px 12px;
          border-radius: 999px;
          font-size: 12px;
          font-weight: 500;
        }
        .login-demo-chip:hover { color: var(--accent); border-color: var(--accent-dim); }
      `}</style>
    </div>
  );
}
