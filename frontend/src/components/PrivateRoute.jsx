import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PrivateRoute = ({ children, allowedRoles = [], requireOnboarding = true }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen" aria-busy="true">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-accent-text border-t-transparent" />
      </div>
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

