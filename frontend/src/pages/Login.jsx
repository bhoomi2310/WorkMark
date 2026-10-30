import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Mail, Lock, Sparkles, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const role = new URLSearchParams(location.search).get('role') || 'student';

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const fillDemo = (demoRole) => {
    if (demoRole === 'student') {
      setFormData({ email: 'student@demo.com', password: 'demo123' });
    } else if (demoRole === 'provider') {
      setFormData({ email: 'provider@demo.com', password: 'demo123' });
    } else if (demoRole === 'recruiter') {
      setFormData({ email: 'recruiter@demo.com', password: 'demo123' });
    }
    toast.info(`Filled credentials for ${demoRole}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await login(formData.email, formData.password);
      toast.success('Welcome back to SkillGuard!');
      if (response.role === 'provider') {
        navigate('/provider/dashboard');
      } else if (response.role === 'recruiter') {
        navigate('/recruiter/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (import.meta.env.VITE_GOOGLE_CLIENT_ID && !window.google) {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);

      script.onload = () => {
        if (window.google) {
          window.google.accounts.id.initialize({
            client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
            callback: handleGoogleCallback,
          });

          const buttonDiv = document.getElementById('google-signin-button');
          if (buttonDiv && window.google.accounts.id) {
            window.google.accounts.id.renderButton(buttonDiv, {
              theme: 'filled_black',
              size: 'large',
              width: '100%',
              text: 'signin_with',
            });
          }
        }
      };
    }
  }, []);

  const handleGoogleCallback = async (response) => {
    setGoogleLoading(true);
    try {
      const result = await googleLogin(response.credential, role);
      toast.success('Signed in with Google!');
      if (result.role === 'provider') {
        navigate('/provider/dashboard');
      } else if (result.role === 'recruiter') {
        navigate('/recruiter/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      toast.error('Google authentication failed');
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block">
            <Logo className="w-10 h-10 mx-auto" showText={true} textClassName="text-2xl" />
          </Link>
          <h1 className="text-2xl font-bold font-display text-foreground pt-2">
            Welcome back
          </h1>
          <p className="text-xs text-muted-foreground font-mono">
            Sign in to access your verified profile & tasks
          </p>
        </div>

        {/* Demo Fast Fill Buttons */}
        <div className="p-3.5 rounded-2xl bg-surface border border-accent/30 space-y-2">
          <span className="text-[11px] font-mono text-accent uppercase font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Quick Demo Fill
          </span>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('student')}
              className="py-1.5 px-2 rounded-lg bg-surface-secondary text-xs font-mono text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => fillDemo('provider')}
              className="py-1.5 px-2 rounded-lg bg-surface-secondary text-xs font-mono text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              Provider
            </button>
            <button
              type="button"
              onClick={() => fillDemo('recruiter')}
              className="py-1.5 px-2 rounded-lg bg-surface-secondary text-xs font-mono text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              Recruiter
            </button>
          </div>
        </div>

        {/* Form Card */}
        <Card className="p-8 space-y-6 bg-surface shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">EMAIL</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="name@company.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">PASSWORD</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              loading={loading}
              className="w-full mt-2 shadow-glow-accent"
            >
              Sign In
            </Button>
          </form>

          {/* Google Auth container if configured */}
          <div id="google-signin-button" className="w-full pt-2 flex justify-center" />

          <div className="text-center pt-2 text-xs text-muted-foreground">
            Don't have an account?{' '}
            <Link to="/register" className="text-accent hover:underline font-medium">
              Create an account
            </Link>
          </div>
        </Card>

      </div>
    </div>
  );
};

export default Login;
