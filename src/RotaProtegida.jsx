import { Navigate } from 'react-router-dom';

export default function RotaProtegida({ papeis = [], children }) {
  const token = localStorage.getItem('token');
  const papel = (localStorage.getItem('papel') || '').toLowerCase();

  if (!token) return <Navigate to="/login" replace />;

  const permitidos = papeis.map(p => p.toLowerCase());
  if (permitidos.length && !permitidos.includes(papel)) {
    return <Navigate to="/" replace />;
  }

  return children;
}