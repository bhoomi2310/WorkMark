import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';
import Logo from '../components/Logo';
import OAuthButtons from '../components/OAuthButtons';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Mail, Lock, GraduationCap, ClipboardCheck, Shield } from 'lucide-react';
import { toast } from 'sonner';

const Login = () => {
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect') || '';
  const prefilledEmail = searchParams.get('email') || '';
  const [formData, setFormData] = useState({ email: prefilledEmail, password: '' });
  const [loading, setLoading] = useState(false);
  const [demoEnabled, setDemoEnabled] = useState(false);
  useEffect(() => {
    let mounted = true;
    authService.getOAuthProviders().then((providers) => {
      if (mounted) setDemoEnabled(providers.demo === true);
    }).catch(() => {});
    return () => { mounted = false; };
  }, []);
  const [errorMsg, setErrorMsg] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const navigateByRole = (userRole) => {
    if (redirectParam && redirectParam.startsWith('/')) {
      navigate(redirectParam);
      return;
    }
    if (userRole === 'evaluator') navigate('/evaluator/dashboard');
    else if (userRole === 'admin') navigate('/admin/dashboard');
    else navigate('/dashboard');
  };

  const handleChange = (e) => {
    setErrorMsg('');
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const fillDemo = async (demoRole) => {
    if (!demoEnabled) return;
    const creds = {
      student: { email: 'student@demo.com', password: 'demo123' },
      evaluator: { email: 'evaluator@demo.com', password: 'demo123' },
      admin: { email: 'admin@demo.com', password: 'demo123' },
    };
    const { email, password } = creds[demoRole];
    setFormData({ email, password });
    setErrorMsg('');
    setLoading(true);
    try {
      const response = await login(email, password);
      toast.success(`Signed in as ${demoRole}`);
      navigateByRole(response.role);
    } catch (err) {
      const msg = err.response?.data?.message || 'Demo sign-in failed. Verify the backend server is running.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const response = await login(formData.email, formData.password);
      toast.success('Signed in to WorkMark');
      navigateByRole(response.role);
    } catch (error) {
      const msg = error.response?.data?.message || 'Invalid email or password.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block rounded-lg">
            <Logo className="w-9 h-9 mx-auto" showText={true} textClassName="text-2xl" />
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-foreground pt-2">
            Sign in to your workspace
          </h1>
          <p className="text-sm text-muted-foreground">
            Access challenges, verification scorecards, and candidate reviews.
          </p>
        </div>

        {demoEnabled && (
          <Card className="p-4 bg-surface-secondary border-border space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                Pre-seeded demo accounts
              </span>
              <span className="text-[11px] font-mono text-muted-foreground">
                One-click sign in
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { role: 'student', label: 'Student', Icon: GraduationCap },
                { role: 'evaluator', label: 'Evaluator', Icon: ClipboardCheck },
                { role: 'admin', label: 'Admin', Icon: Shield },
              ].map(({ role: r, label, Icon }) => (
                <button
                  key={r}
                  type="button"
                  disabled={loading}
                  onClick={() => fillDemo(r)}
                  className="min-h-[52px] flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-lg bg-surface border border-border text-xs font-medium text-foreground hover:border-accent hover:text-accent-text transition-colors duration-150 disabled:opacity-50 cursor-pointer"
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-6 sm:p-8 space-y-5">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#B42318]/10 border border-[#B42318]/30 text-xs text-[#B42318] dark:text-[#F87171] font-medium"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-semibold text-foreground">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  spellCheck={false}
                  required
                  placeholder="name@company.com…"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold text-foreground">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="login-password"
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  required
                  placeholder="Enter your password…"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" loading={loading} className="w-full">
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <OAuthButtons role="student" mode="signin" />

          <p className="text-center text-xs text-muted-foreground pt-2 border-t border-border">
            Need an account?{' '}
            <Link to="/register" className="text-accent-text hover:underline font-semibold">
              Create one
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
};

export default Login;
