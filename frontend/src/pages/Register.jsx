import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import OAuthButtons from '../components/OAuthButtons';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { User, Mail, Lock, GraduationCap, ClipboardCheck, Shield } from 'lucide-react';
import { toast } from 'sonner';

const Register = () => {
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('invite') || '';
  const inviteTaskId = searchParams.get('taskId') || '';
  const prefilledEmail = searchParams.get('email') || '';
  const prefilledName = searchParams.get('name') || '';

  const [formData, setFormData] = useState({
    name: prefilledName,
    email: prefilledEmail,
    password: '',
    role: 'student',
    profile: {
      institution: '',
      company: '',
    },
  });
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    if (name === 'institution' || name === 'company') {
      setFormData((prev) => ({
        ...prev,
        profile: { ...prev.profile, [name]: value },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    if (!value.trim()) return; // Do not warn on empty untouched blur
    if (name === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setFieldErrors((prev) => ({ ...prev, email: 'Enter a valid email address.' }));
    }
    if (name === 'password' && value.length < 6) {
      setFieldErrors((prev) => ({ ...prev, password: 'Password must be at least 6 characters.' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!formData.name.trim()) errors.name = 'Full name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Enter a valid email address.';
    }
    if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);
    try {
      const response = await register({
        ...formData,
        ...(inviteToken ? { inviteToken } : {}),
      });
      toast.success('Account created');
      if (inviteToken && inviteTaskId && response.role === 'student') {
        navigate(`/tasks/${inviteTaskId}/submit?invite=${encodeURIComponent(inviteToken)}`);
      } else if (response.role === 'evaluator') navigate('/evaluator/dashboard');
      else if (response.role === 'admin') navigate('/admin/dashboard');
      else navigate('/dashboard');
    } catch (error) {
      const msg = error.response?.data?.message || 'Registration failed.';
      toast.error(msg);
      setFieldErrors((prev) => ({ ...prev, submit: msg }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block rounded-lg">
            <Logo className="w-9 h-9 mx-auto" showText={true} textClassName="text-2xl" />
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-foreground pt-2">
            Create your account
          </h1>
          <p className="text-sm text-muted-foreground">
            Choose your workspace role to start solving or evaluating challenges.
          </p>
        </div>

        <Card className="p-6 sm:p-8 space-y-5">
          {fieldErrors.submit && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#B42318]/10 border border-[#B42318]/30 text-xs text-[#B42318] dark:text-[#F87171] font-medium"
            >
              {fieldErrors.submit}
            </div>
          )}

          {inviteToken && (
            <div className="p-3 rounded-lg bg-accent-muted border border-accent/30 text-xs text-accent-text font-medium">
              Complete quick registration below to jump directly into your invited coding challenge.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!inviteToken && (
            <fieldset className="space-y-2">
              <legend className="text-xs font-semibold text-foreground">Account role</legend>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { role: 'student', label: 'Student', Icon: GraduationCap },
                  { role: 'evaluator', label: 'Evaluator', Icon: ClipboardCheck },
                  { role: 'admin', label: 'Admin', Icon: Shield },
                ].map(({ role, label, Icon }) => {
                  const selected = formData.role === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setFormData((prev) => ({ ...prev, role }))}
                      className={`min-h-[54px] py-2 px-2 rounded-lg text-xs font-medium flex flex-col items-center justify-center gap-1.5 border transition-colors duration-150 cursor-pointer ${
                        selected
                          ? 'bg-accent-muted border-accent text-accent-text font-semibold'
                          : 'bg-surface-secondary border-border text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Icon className="w-4 h-4" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            )}

            <div className="space-y-1.5">
              <label htmlFor="register-name" className="block text-xs font-semibold text-foreground">
                Full name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="register-name"
                  type="text"
                  name="name"
                  autoComplete="name"
                  required
                  placeholder="Alex Rivera…"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>
              {fieldErrors.name && (
                <p className="text-xs text-[#B42318] dark:text-[#F87171]">{fieldErrors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-email" className="block text-xs font-semibold text-foreground">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="register-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  spellCheck={false}
                  required
                  placeholder="alex@example.com…"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>
              {fieldErrors.email && (
                <p className="text-xs text-[#B42318] dark:text-[#F87171]">{fieldErrors.email}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="register-password" className="block text-xs font-semibold text-foreground">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="register-password"
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  placeholder="At least 6 characters…"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-[#B42318] dark:text-[#F87171]">{fieldErrors.password}</p>
              )}
            </div>

            {formData.role === 'student' ? (
              <div className="space-y-1.5">
                <label htmlFor="register-institution" className="block text-xs font-semibold text-foreground">
                  University or institution <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <input
                  id="register-institution"
                  type="text"
                  name="institution"
                  autoComplete="organization"
                  placeholder="University of Washington…"
                  value={formData.profile.institution}
                  onChange={handleChange}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="register-company" className="block text-xs font-semibold text-foreground">
                  {formData.role === 'evaluator' ? 'Company or engineering team' : 'Organization or department'}
                </label>
                <input
                  id="register-company"
                  type="text"
                  name="company"
                  autoComplete="organization"
                  placeholder={formData.role === 'evaluator' ? 'Vanguard Cloud Systems…' : 'Platform Operations…'}
                  value={formData.profile.company}
                  onChange={handleChange}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>
            )}

            <Button type="submit" variant="primary" loading={loading} className="w-full">
              {loading ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <OAuthButtons role={formData.role} mode="signup" />

          <p className="text-center text-xs text-muted-foreground pt-2 border-t border-border">
            Already registered?{' '}
            <Link to="/login" className="text-accent-text hover:underline font-semibold">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
};

export default Register;
