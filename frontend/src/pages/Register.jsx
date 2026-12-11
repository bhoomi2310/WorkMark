
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Mail, Lock, User, Briefcase, GraduationCap, Building2 } from 'lucide-react';
import { toast } from 'sonner';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'student',
    profile: {
      institution: '',
      company: '',
    }
  });

  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'institution' || name === 'company') {
      setFormData(prev => ({
        ...prev,
        profile: { ...prev.profile, [name]: value }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await register(formData);
      toast.success('Account created successfully!');
      if (response.role === 'evaluator') {
        navigate('/evaluator/dashboard');
      } else if (response.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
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
            Create an Account
          </h1>
          <p className="text-xs text-muted-foreground font-mono">
            Join SkillGuard to verify code or post tasks
          </p>
        </div>

        <Card className="p-8 space-y-6 bg-surface shadow-xl">
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Role selector */}
            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">I AM A:</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { role: 'student', label: 'Student', icon: <GraduationCap className="w-4 h-4" /> },
                  { role: 'evaluator', label: 'Evaluator', icon: <Building2 className="w-4 h-4" /> },
                  { role: 'admin', label: 'Admin', icon: <Briefcase className="w-4 h-4" /> },
                ].map((r) => (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => setFormData({ ...formData, role: r.role })}
                    className={`py-2 px-2 rounded-xl text-xs font-mono flex flex-col items-center gap-1.5 border transition-all ${formData.role === r.role
                        ? 'bg-accent/15 border-accent text-accent font-bold'
                        : 'bg-surface-secondary border-border text-muted-foreground hover:text-foreground'
                      }`}
                  >
                    {r.icon}
                    <span>{r.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Name */}
            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">FULL NAME</label>
              <div className="relative">
                <User className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="name"
                  required
                  placeholder="Alex Rivera"
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">EMAIL</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="alex@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">PASSWORD (MIN 6 CHARS)</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  name="password"
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            {/* Role specific detail */}
            {formData.role === 'student' ? (
              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-2">INSTITUTION / UNIVERSITY</label>
                <input
                  type="text"
                  name="institution"
                  placeholder="Stanford, MIT, Self-Taught, etc."
                  value={formData.profile.institution}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            ) : formData.role === 'evaluator' ? (
              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-2">COMPANY / ORGANIZATION</label>
                <input
                  type="text"
                  name="company"
                  placeholder="Acme Corp, OpenTech Labs, etc."
                  value={formData.profile.company}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-2">DEPARTMENT / ORGANIZATION</label>
                <input
                  type="text"
                  name="company"
                  placeholder="Platform Admin, Security Team, etc."
                  value={formData.profile.company}
                  onChange={handleChange}
                  className="w-full px-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              loading={loading}
              className="w-full mt-2 shadow-glow-accent"
            >
              Create Account
            </Button>
          </form>

          <div className="text-center pt-2 text-xs text-muted-foreground">
            Already have an account?{' '}
            <Link to="/login" className="text-accent hover:underline font-medium">
              Sign In
            </Link>
          </div>
        </Card>

      </div>
    </div>
  );
};

export default Register;
