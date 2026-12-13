import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import PrivateRoute from './components/PrivateRoute';
import Navbar from './components/Navbar';
import { ScrollProgressBar } from './components/MotionPrimitives';
import { WorkMarkPageLoader } from './components/WorkMarkLoader';
import { CommandPalette } from './components/ui/CommandPalette';
import ChatWidget from './components/ChatWidget';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import LinkedInCallback from './pages/LinkedInCallback';
import AccountSettings from './pages/AccountSettings';
import StudentDashboard from './pages/StudentDashboard';
import TaskMarketplace from './pages/TaskMarketplace';
import TaskDetail from './pages/TaskDetail';
import SubmissionForm from './pages/SubmissionForm';
import EvaluationResult from './pages/EvaluationResult';
import PublicVerify from './pages/PublicVerify';
import EvaluatorDashboard from './pages/EvaluatorDashboard';
import EvaluatorTaskWizard from './pages/EvaluatorTaskWizard';
import EvaluatorSubmissions from './pages/EvaluatorSubmissions';
import RecruiterSearch from './pages/RecruiterSearch';
import StudentProfile from './pages/StudentProfile';
import AdminDashboard from './pages/AdminDashboard';
import AcceptInvite from './pages/AcceptInvite';
import SchedulingWorkspace from './pages/SchedulingWorkspace';

const LegacyRecruiterDashboardRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'evaluator') return <Navigate to="/evaluator/dashboard" replace />;
  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  return <Navigate to="/dashboard" replace />;
};

const InitialBootSplash = () => {
  const { loading: authLoading } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [minElapsed, setMinElapsed] = useState(Boolean(prefersReducedMotion));

  useEffect(() => {
    if (prefersReducedMotion) {
      setMinElapsed(true);
      return;
    }
    const timer = setTimeout(() => setMinElapsed(true), 950);
    return () => clearTimeout(timer);
  }, [prefersReducedMotion]);

  const visible = !prefersReducedMotion && (!minElapsed || authLoading);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="workmark-boot-splash"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            pointerEvents: 'none',
            transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] },
          }}
          className="fixed inset-0 z-[60] bg-background flex items-center justify-center"
        >
          <WorkMarkPageLoader fullScreen showWordmark label="Loading WorkMark" />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error',
    };
  }

  componentDidCatch(error) {
    console.error('WorkMark UI error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background text-foreground flex items-center justify-center px-4">
          <div className="max-w-md w-full rounded-xl bg-surface border border-border p-6 text-center space-y-4 shadow-subtle">
            <h1 className="text-xl font-bold font-display text-foreground">
              Unable to render page
            </h1>
            <p className="text-sm text-muted-foreground">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg bg-accent text-accent-foreground text-sm font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function App() {
  return (
    <AppErrorBoundary>
      <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <InitialBootSplash />
          <div className="min-h-screen bg-background text-foreground overflow-x-clip">
            <ScrollProgressBar />
            <Navbar />
            <CommandPalette />

            <main id="main-content" className="pt-20 pb-12">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/auth/linkedin/callback" element={<LinkedInCallback />} />
              <Route path="/tasks" element={<TaskMarketplace />} />
              <Route path="/tasks/:id" element={<TaskDetail />} />
              <Route path="/verify/:id" element={<PublicVerify />} />
              <Route path="/invites/accept/:token" element={<AcceptInvite />} />

              {/* Onboarding */}
              <Route
                path="/account/settings"
                element={
                  <PrivateRoute requireOnboarding={false}>
                    <AccountSettings />
                  </PrivateRoute>
                }
              />

              {/* Student Routes */}
              <Route
                path="/dashboard"
                element={
                  <PrivateRoute allowedRoles={['student']}>
                    <StudentDashboard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/tasks/:id/submit"
                element={
                  <PrivateRoute allowedRoles={['student']}>
                    <SubmissionForm />
                  </PrivateRoute>
                }
              />
              <Route
                path="/evaluation/:id"
                element={
                  <PrivateRoute>
                    <EvaluationResult />
                  </PrivateRoute>
                }
              />

              {/* Evaluator Routes */}
              <Route
                path="/evaluator/dashboard"
                element={
                  <PrivateRoute allowedRoles={['evaluator']}>
                    <EvaluatorDashboard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/evaluator/tasks/new"
                element={
                  <PrivateRoute allowedRoles={['evaluator']}>
                    <EvaluatorTaskWizard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/evaluator/tasks/:id/submissions"
                element={
                  <PrivateRoute allowedRoles={['evaluator', 'admin']}>
                    <EvaluatorSubmissions />
                  </PrivateRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <PrivateRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </PrivateRoute>
                }
              />

              {/* Talent Search Routes (Evaluator & Admin) */}
              <Route
                path="/recruiter/dashboard"
                element={<LegacyRecruiterDashboardRedirect />}
              />
              <Route
                path="/recruiter/search"
                element={
                  <PrivateRoute allowedRoles={['evaluator', 'admin']}>
                    <RecruiterSearch />
                  </PrivateRoute>
                }
              />
              <Route
                path="/recruiter/student/:id"
                element={
                  <PrivateRoute allowedRoles={['evaluator', 'admin']}>
                    <StudentProfile />
                  </PrivateRoute>
                }
              />
              <Route
                path="/scheduling"
                element={
                  <PrivateRoute allowedRoles={['evaluator', 'admin']}>
                    <SchedulingWorkspace />
                  </PrivateRoute>
                }
              />

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

            <ChatWidget />

            <Toaster
              position="top-right"
              theme="system"
              richColors
              toastOptions={{
                style: {
                  borderRadius: '10px',
                  fontFamily: 'Public Sans, sans-serif',
                }
              }}
            />
          </div>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
    </AppErrorBoundary>
  );
}

export default App;
