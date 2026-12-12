import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { toast } from 'sonner';

const Onboarding = () => {
  const { user, fetchUser } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    bio: '',
    skills: [],
    institution: '',
    year: '',
    location: '',
    phone: '',
    website: '',
    linkedin: '',
    github: '',
    portfolio: '',
    experience: '',
    education: '',
    company: '',
  });

  const getRoleHome = (role) => {
    if (role === 'evaluator') return '/evaluator/dashboard';
    if (role === 'admin') return '/admin/dashboard';
    return '/dashboard';
  };

  useEffect(() => {
    if (user?.onboardingCompleted) {
      navigate(getRoleHome(user.role));
    }
    if (user?.profile) {
      setFormData({
        bio: user.profile.bio || '',
        skills: user.profile.skills || [],
        institution: user.profile.institution || '',
        year: user.profile.year || '',
        location: user.profile.location || '',
        phone: user.profile.phone || '',
        website: user.profile.website || '',
        linkedin: user.profile.linkedin || '',
        github: user.profile.github || '',
        portfolio: user.profile.portfolio || '',
        experience: user.profile.experience || '',
        education: user.profile.education || '',
        company: user.profile.company || '',
      });
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSkillsChange = (e) => {
    const skillsArray = e.target.value
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setFormData((prev) => ({ ...prev, skills: skillsArray }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.updateProfile(formData, true);
      await fetchUser();
      toast.success('Profile saved');
      navigate(getRoleHome(user?.role));
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  const isStudent = user?.role === 'student';
  const isEvaluator = user?.role === 'evaluator';
  const isAdmin = user?.role === 'admin';

  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2.5 bg-surface-secondary border border-border text-foreground placeholder:text-muted-foreground rounded-lg text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text';

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold font-display text-foreground">Complete your profile</h1>
        <p className="text-sm text-muted-foreground">
          Add context so evaluators and verification reports display accurate background details.
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-3 gap-2" aria-label="Onboarding steps">
        {[
          { num: 1, label: 'Basic info' },
          { num: 2, label: 'Skills & links' },
          { num: 3, label: 'Background' },
        ].map((s) => (
          <div
            key={s.num}
            className={`p-3 rounded-lg border text-xs font-medium ${
              step === s.num
                ? 'bg-accent-muted border-accent text-accent-text font-semibold'
                : step > s.num
                ? 'bg-verified-bg border-verified/30 text-verified'
                : 'bg-surface border-border text-muted-foreground'
            }`}
          >
            <span className="font-mono mr-1.5">{s.num}.</span>
            <span>{s.label}</span>
          </div>
        ))}
      </div>

      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold font-display text-foreground">Basic information</h2>

              <div className="space-y-1.5">
                <label htmlFor="onb-bio" className="block text-xs font-semibold text-foreground">
                  Short bio
                </label>
                <textarea
                  id="onb-bio"
                  name="bio"
                  rows="4"
                  className={inputClass}
                  placeholder="Describe your engineering focus or role…"
                  value={formData.bio}
                  onChange={handleChange}
                />
              </div>

              {isStudent && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="onb-institution" className="block text-xs font-semibold text-foreground">
                      University or school
                    </label>
                    <input
                      id="onb-institution"
                      type="text"
                      name="institution"
                      className={inputClass}
                      placeholder="Stanford University…"
                      value={formData.institution}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="onb-year" className="block text-xs font-semibold text-foreground">
                      Academic year
                    </label>
                    <input
                      id="onb-year"
                      type="text"
                      name="year"
                      className={inputClass}
                      placeholder="Senior, MS Year 1…"
                      value={formData.year}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              )}

              {(isEvaluator || isAdmin) && (
                <div className="space-y-1.5">
                  <label htmlFor="onb-company" className="block text-xs font-semibold text-foreground">
                    Company or organization
                  </label>
                  <input
                    id="onb-company"
                    type="text"
                    name="company"
                    className={inputClass}
                    placeholder="Organization name…"
                    value={formData.company}
                    onChange={handleChange}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="onb-location" className="block text-xs font-semibold text-foreground">
                  Location
                </label>
                <input
                  id="onb-location"
                  type="text"
                  name="location"
                  className={inputClass}
                  placeholder="City, Country…"
                  value={formData.location}
                  onChange={handleChange}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold font-display text-foreground">Skills &amp; links</h2>

              <div className="space-y-1.5">
                <label htmlFor="onb-skills" className="block text-xs font-semibold text-foreground">
                  Primary skills (comma-separated)
                </label>
                <input
                  id="onb-skills"
                  type="text"
                  className={inputClass}
                  placeholder="TypeScript, React, Node.js, Redis…"
                  value={formData.skills.join(', ')}
                  onChange={handleSkillsChange}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="onb-github" className="block text-xs font-semibold text-foreground">
                    GitHub profile
                  </label>
                  <input
                    id="onb-github"
                    type="url"
                    name="github"
                    spellCheck={false}
                    className={inputClass}
                    placeholder="https://github.com/username…"
                    value={formData.github}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="onb-linkedin" className="block text-xs font-semibold text-foreground">
                    LinkedIn profile
                  </label>
                  <input
                    id="onb-linkedin"
                    type="url"
                    name="linkedin"
                    spellCheck={false}
                    className={inputClass}
                    placeholder="https://linkedin.com/in/username…"
                    value={formData.linkedin}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="onb-portfolio" className="block text-xs font-semibold text-foreground">
                    Portfolio URL
                  </label>
                  <input
                    id="onb-portfolio"
                    type="url"
                    name="portfolio"
                    spellCheck={false}
                    className={inputClass}
                    placeholder="https://portfolio.example.com…"
                    value={formData.portfolio}
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="onb-website" className="block text-xs font-semibold text-foreground">
                    Personal website
                  </label>
                  <input
                    id="onb-website"
                    type="url"
                    name="website"
                    spellCheck={false}
                    className={inputClass}
                    placeholder="https://example.com…"
                    value={formData.website}
                    onChange={handleChange}
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold font-display text-foreground">Additional background</h2>

              <div className="space-y-1.5">
                <label htmlFor="onb-phone" className="block text-xs font-semibold text-foreground">
                  Phone number
                </label>
                <input
                  id="onb-phone"
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  className={inputClass}
                  placeholder="+1 555 123 4567…"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="onb-education" className="block text-xs font-semibold text-foreground">
                  Education
                </label>
                <textarea
                  id="onb-education"
                  name="education"
                  rows="3"
                  className={inputClass}
                  placeholder="Degrees, coursework, certifications…"
                  value={formData.education}
                  onChange={handleChange}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="onb-experience" className="block text-xs font-semibold text-foreground">
                  Experience
                </label>
                <textarea
                  id="onb-experience"
                  name="experience"
                  rows="4"
                  className={inputClass}
                  placeholder="Internships, systems built, open-source work…"
                  value={formData.experience}
                  onChange={handleChange}
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              Previous
            </Button>

            {step < 3 ? (
              <Button type="button" variant="primary" onClick={() => setStep((s) => Math.min(3, s + 1))}>
                Next step
              </Button>
            ) : (
              <Button type="submit" variant="primary" loading={loading}>
                {loading ? 'Saving…' : 'Save profile'}
              </Button>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
};

export default Onboarding;
