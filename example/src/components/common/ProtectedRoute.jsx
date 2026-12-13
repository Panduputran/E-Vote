import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ModuleRedirect from './ModuleRedirect';
import IndoreLoader from './IndoreLoader';

/**
 * Route guard component for authenticated application areas.
 * - If auth verification is in progress, displays a clean loading indicator.
 * - If unauthenticated with an SSO token in URL, forwards to /login.
 * - If unauthenticated without token, returns to parent module via ModuleRedirect.
 * - If authenticated, renders child routes via <Outlet />.
 */
export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <IndoreLoader fullScreen message="Memuat workspace..." />;
  }

  if (!isAuthenticated) {
    if (new URLSearchParams(location.search).has('token')) {
      return <Navigate to={`/login${location.search}`} replace />;
    }
    return <ModuleRedirect />;
  }

  return <Outlet />;
}
