import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { taskService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ArrowLeft, ArrowRight, Plus, X, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

const EvaluatorTaskWizard = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    difficulty: 'intermediate',
    deadline: '',
    maxSubmissions: 50,
    requiredSkills: ['TypeScript', 'Node.js'],
    instructions: '',
    evaluationCriteria: '',
  });

  const [newSkill, setNewSkill] = useState('');

  const addSkill = () => {
    const trimmed = newSkill.trim();
    if (trimmed && !formData.requiredSkills.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        requiredSkills: [...prev.requiredSkills, trimmed],
      }));
      setNewSkill('');
    }
  };

  const removeSkill = (sk) => {
    setFormData((prev) => ({
      ...prev,
      requiredSkills: prev.requiredSkills.filter((s) => s !== sk),
    }));
  };

  const handleSubmit = async () => {
    if (
      !formData.title ||
      !formData.description ||
      !formData.deadline ||
      !formData.instructions ||
      !formData.evaluationCriteria
    ) {
      toast.error('Please complete all required fields');
      return;
    }

    try {
      setLoading(true);
      await taskService.createTask({
        ...formData,
        maxSubmissions: Number(formData.maxSubmissions) || null,
        deadline: new Date(formData.deadline).toISOString(),
      });
      toast.success('Challenge published');
      navigate('/evaluator/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create challenge');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <Link
        to="/evaluator/dashboard"
        className="inline-flex items-center gap-2 min-h-[44px] text-xs font-mono text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Evaluator Workspace</span>
      </Link>

      <div className="space-y-3">
        <h1 className="text-3xl font-bold font-display text-foreground">
          Create a coding challenge
        </h1>

        <div className="grid grid-cols-3 gap-2" aria-label="Challenge creation steps">
          {[
            { num: 1, label: 'Overview' },
            { num: 2, label: 'Skills & Rubric' },
            { num: 3, label: 'Instructions' },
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
      </div>

      {step === 1 && (
        <Card className="p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="task-title" className="block text-xs font-semibold text-foreground">
              Challenge title *
            </label>
            <input
              id="task-title"
              type="text"
              placeholder="Build an Asynchronous Task Queue with Redis…"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-description" className="block text-xs font-semibold text-foreground">
              Problem summary *
            </label>
            <textarea
              id="task-description"
              rows={3}
              placeholder="Explain the engineering context and expected deliverable…"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="task-difficulty" className="block text-xs font-semibold text-foreground">
                Difficulty *
              </label>
              <select
                id="task-difficulty"
                value={formData.difficulty}
                onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                className={inputClass}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-deadline" className="block text-xs font-semibold text-foreground">
                Deadline *
              </label>
              <input
                id="task-deadline"
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-max-subs" className="block text-xs font-semibold text-foreground">
                Max submissions
              </label>
              <input
                id="task-max-subs"
                type="number"
                min={1}
                placeholder="50"
                value={formData.maxSubmissions}
                onChange={(e) => setFormData({ ...formData, maxSubmissions: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              variant="primary"
              disabled={!formData.title.trim() || !formData.description.trim() || !formData.deadline}
              onClick={() => setStep(2)}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Next: Skills &amp; Rubric
            </Button>
          </div>
        </Card>
      )}

      {step === 2 && (
        <Card className="p-6 sm:p-8 space-y-5">
          <div className="space-y-2">
            <label htmlFor="task-skill-input" className="block text-xs font-semibold text-foreground">
              Required skills (used for AI breakdown) *
            </label>
            <div className="flex gap-2">
              <input
                id="task-skill-input"
                type="text"
                placeholder="Docker, Go, PostgreSQL…"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                className={inputClass}
              />
              <Button type="button" variant="outline" onClick={addSkill} icon={<Plus className="w-4 h-4" />}>
                Add
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {formData.requiredSkills.map((sk) => (
                <span
                  key={sk}
                  className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-md bg-surface-secondary border border-border text-xs font-mono text-foreground"
                >
                  <span>{sk}</span>
                  <button
                    type="button"
                    aria-label={`Remove skill ${sk}`}
                    onClick={() => removeSkill(sk)}
                    className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded text-muted-foreground hover:text-[#B42318] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="task-criteria" className="block text-xs font-semibold text-foreground">
              Evaluation criteria &amp; rubric *
            </label>
            <p className="text-xs text-muted-foreground">
              Enter one verifiable requirement per line.
            </p>
            <textarea
              id="task-criteria"
              rows={5}
              placeholder={'1. Atomic locking with timeout\n2. Unit test coverage for edge cases\n3. Graceful fallback on connection error'}
              value={formData.evaluationCriteria}
              onChange={(e) => setFormData({ ...formData, evaluationCriteria: e.target.value })}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div className="flex justify-between pt-2">
            <Button variant="ghost" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              variant="primary"
              disabled={formData.requiredSkills.length === 0 || !formData.evaluationCriteria.trim()}
              onClick={() => setStep(3)}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Next: Instructions
            </Button>
          </div>
        </Card>
      )}

      {step === 3 && (
        <Card className="p-6 sm:p-8 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="task-instructions" className="block text-xs font-semibold text-foreground">
              Candidate instructions *
            </label>
            <p className="text-xs text-muted-foreground">
              Specify expected interfaces, setup notes, or test commands.
            </p>
            <textarea
              id="task-instructions"
              rows={6}
              placeholder="Implement the TokenBucket class in src/limiter.ts and include automated unit tests…"
              value={formData.instructions}
              onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
              className={inputClass}
            />
          </div>

          <dl className="p-4 rounded-xl bg-surface-secondary border border-border space-y-1.5 text-xs">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Title</dt>
              <dd className="text-foreground font-semibold text-right">{formData.title}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Skills</dt>
              <dd className="font-mono text-foreground">{formData.requiredSkills.join(', ')}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Difficulty</dt>
              <dd className="font-mono text-foreground capitalize">{formData.difficulty}</dd>
            </div>
          </dl>

          <div className="flex justify-between pt-2">
            <Button variant="ghost" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button
              variant="primary"
              loading={loading}
              onClick={handleSubmit}
              icon={<CheckCircle2 className="w-4 h-4" />}
            >
              {loading ? 'Publishing…' : 'Publish challenge'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};

export default EvaluatorTaskWizard;
