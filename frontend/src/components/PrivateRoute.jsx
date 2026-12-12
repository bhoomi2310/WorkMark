import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { WorkMarkPageLoader } from './WorkMarkLoader';

const PrivateRoute = ({ children, allowedRoles = [], requireOnboarding = true }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <WorkMarkPageLoader
        fullScreen
        showWordmark
        label="Verifying session…"
      />
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'evaluator'
        ? '/evaluator/dashboard'
        : user.role === 'admin'
        ? '/admin/dashboard'
        : '/dashboard';
    return <Navigate to={fallback} replace />;
  }

  if (requireOnboarding && !user.onboardingCompleted) {
    return <Navigate to="/account/settings" replace />;
  }

  return children;
};

export default PrivateRoute;

