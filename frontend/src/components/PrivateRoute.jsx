import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PrivateRoute = ({ children, allowedRoles = [], requireOnboarding = true }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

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

  // Check onboarding status (skip for onboarding page itself)
  if (requireOnboarding && !user.onboardingCompleted && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
};

export default PrivateRoute;

