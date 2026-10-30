import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import PrivateRoute from './components/PrivateRoute';
import Navbar from './components/Navbar';
import { CommandPalette } from './components/ui/CommandPalette';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Onboarding from './pages/Onboarding';
import StudentDashboard from './pages/StudentDashboard';
import TaskMarketplace from './pages/TaskMarketplace';
import TaskDetail from './pages/TaskDetail';
import SubmissionForm from './pages/SubmissionForm';
import EvaluationResult from './pages/EvaluationResult';
import PublicVerify from './pages/PublicVerify';
import ProviderDashboard from './pages/ProviderDashboard';
import ProviderTaskWizard from './pages/ProviderTaskWizard';
import ProviderSubmissions from './pages/ProviderSubmissions';
import RecruiterDashboard from './pages/RecruiterDashboard';
import RecruiterSearch from './pages/RecruiterSearch';
import StudentProfile from './pages/StudentProfile';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <div className="min-h-screen bg-background text-foreground transition-colors">
          <Navbar />
          <CommandPalette />
          
          <main className="pt-4">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/tasks" element={<TaskMarketplace />} />
              <Route path="/tasks/:id" element={<TaskDetail />} />
              <Route path="/verify/:id" element={<PublicVerify />} />

              {/* Onboarding */}
              <Route
                path="/onboarding"
                element={
                  <PrivateRoute requireOnboarding={false}>
                    <Onboarding />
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

              {/* Provider Routes */}
              <Route
                path="/provider/dashboard"
                element={
                  <PrivateRoute allowedRoles={['provider']}>
                    <ProviderDashboard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/provider/tasks/new"
                element={
                  <PrivateRoute allowedRoles={['provider']}>
                    <ProviderTaskWizard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/provider/tasks/:id/submissions"
                element={
                  <PrivateRoute allowedRoles={['provider', 'recruiter']}>
                    <ProviderSubmissions />
                  </PrivateRoute>
                }
              />

              {/* Recruiter Routes */}
              <Route
                path="/recruiter/dashboard"
                element={
                  <PrivateRoute allowedRoles={['recruiter']}>
                    <RecruiterDashboard />
                  </PrivateRoute>
                }
              />
              <Route
                path="/recruiter/search"
                element={
                  <PrivateRoute allowedRoles={['recruiter']}>
                    <RecruiterSearch />
                  </PrivateRoute>
                }
              />
              <Route
                path="/recruiter/student/:id"
                element={
                  <PrivateRoute allowedRoles={['recruiter']}>
                    <StudentProfile />
                  </PrivateRoute>
                }
              />

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <Toaster 
            position="top-right" 
            theme="system" 
            richColors 
            toastOptions={{
              style: {
                borderRadius: '16px',
                fontFamily: 'Inter, sans-serif',
              }
            }} 
          />
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
