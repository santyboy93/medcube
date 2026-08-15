import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';

export default function AdminRoute() {
  const { user, token } = useAuthStore();
  const location = useLocation();
  if (!token) return <Navigate to="/login" replace />;
  if (user?.role !== 'admin') return <Navigate to="/" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}
