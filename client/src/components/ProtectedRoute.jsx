import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  if (roles && roles.length > 0 && !roles.includes(user.role)) {
    return (
      <div style={{ padding: 60, textAlign: 'center', color: 'var(--text-dim)' }}>
        <h2 style={{ marginBottom: 8 }}>Access restricted</h2>
        <p>Your role doesn't have permission to view this page.</p>
      </div>
    );
  }

  return children;
}
