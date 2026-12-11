import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { taskService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { 
  ArrowLeft, 
  ArrowRight, 
  Plus, 
  X, 
  CheckCircle2, 
  Layers, 
  ShieldCheck, 
  FileText 
} from 'lucide-react';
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
    requiredSkills: ['JavaScript', 'React'],
    instructions: '',
    evaluationCriteria: '',
  });

  const [newSkill, setNewSkill] = useState('');

  const addSkill = () => {
    if (newSkill.trim() && !formData.requiredSkills.includes(newSkill.trim())) {
      setFormData(prev => ({
        ...prev,
        requiredSkills: [...prev.requiredSkills, newSkill.trim()]
      }));
      setNewSkill('');
    }
  };

  const removeSkill = (sk) => {
    setFormData(prev => ({
      ...prev,
      requiredSkills: prev.requiredSkills.filter(s => s !== sk)
    }));
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.description || !formData.deadline || !formData.instructions || !formData.evaluationCriteria) {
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
      toast.success('Task created successfully!');
      navigate('/evaluator/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Back button */}
      <Link to="/evaluator/dashboard" className="inline-flex items-center gap-2 text-xs font-mono text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Evaluator Dashboard</span>
      </Link>

      <div className="space-y-3">
        <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">TASK CREATOR WIZARD</span>
        <h1 className="text-3xl font-bold font-display text-foreground">Post a Micro-Task Challenge</h1>
        
        {/* Step indicator */}
        <div className="grid grid-cols-3 gap-2 pt-2">
          {[
            { num: 1, label: 'Task Overview' },
            { num: 2, label: 'Skills & Criteria' },
            { num: 3, label: 'Instructions & Launch' },
          ].map((s) => (
            <div
              key={s.num}
              className={`p-2.5 rounded-xl border text-xs font-mono transition-all ${
                step === s.num
                  ? 'bg-accent/15 border-accent text-accent font-bold'
                  : step > s.num
                  ? 'bg-surface-secondary border-border text-foreground'
                  : 'bg-surface/50 border-border text-muted-foreground opacity-60'
              }`}
            >
              <span>{s.num}. {s.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* STEP 1: OVERVIEW */}
      {step === 1 && (
        <Card className="p-8 space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">TASK TITLE *</label>
              <input
                type="text"
                placeholder="e.g. Build an Asynchronous Task Queue with Redis"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">SHORT DESCRIPTION *</label>
              <textarea
                rows={3}
                placeholder="Explain the background problem and expected solution..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-2">DIFFICULTY *</label>
                <select
                  value={formData.difficulty}
                  onChange={(e) => setFormData({ ...formData, difficulty: e.target.value })}
                  className="w-full px-3 py-3 rounded-xl bg-surface-secondary border border-border text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-2">DEADLINE *</label>
                <input
                  type="date"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  className="w-full px-3 py-3 rounded-xl bg-surface-secondary border border-border text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-muted-foreground mb-2">MAX SUBMISSIONS</label>
                <input
                  type="number"
                  placeholder="50"
                  value={formData.maxSubmissions}
                  onChange={(e) => setFormData({ ...formData, maxSubmissions: e.target.value })}
                  className="w-full px-3 py-3 rounded-xl bg-surface-secondary border border-border text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <Button
              variant="primary"
              disabled={!formData.title || !formData.description || !formData.deadline}
              onClick={() => setStep(2)}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Next: Skills & Criteria
            </Button>
          </div>
        </Card>
      )}

      {/* STEP 2: SKILLS & CRITERIA */}
      {step === 2 && (
        <Card className="p-8 space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">REQUIRED SKILLS (FOR AI SCORING) *</label>
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  placeholder="e.g. Docker, Golang, PostgreSQL"
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
                />
                <Button type="button" variant="outline" size="sm" onClick={addSkill} icon={<Plus className="w-4 h-4" />}>
                  Add Skill
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                {formData.requiredSkills.map((sk) => (
                  <span key={sk} className="px-3 py-1 rounded-lg bg-surface-secondary border border-border text-xs font-mono flex items-center gap-2">
                    <span className="text-foreground">{sk}</span>
                    <button type="button" onClick={() => removeSkill(sk)} className="text-muted-foreground hover:text-destructive">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">
                EVALUATION CRITERIA & RUBRIC *
              </label>
              <p className="text-xs text-muted-foreground mb-2">
                List the exact requirements the Azure AI should check. Enter one requirement per line.
              </p>
              <textarea
                rows={5}
                placeholder={"1. Atomic locking with timeout\n2. 90%+ Unit test coverage\n3. Proper error handling for network partition"}
                value={formData.evaluationCriteria}
                onChange={(e) => setFormData({ ...formData, evaluationCriteria: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-surface-secondary border border-border text-sm text-foreground font-mono focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <Button variant="ghost" onClick={() => setStep(1)}>
              Back
            </Button>
            <Button
              variant="primary"
              disabled={formData.requiredSkills.length === 0 || !formData.evaluationCriteria}
              onClick={() => setStep(3)}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Next: Instructions
            </Button>
          </div>
        </Card>
      )}

      {/* STEP 3: INSTRUCTIONS & LAUNCH */}
      {step === 3 && (
        <Card className="p-8 space-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-muted-foreground mb-2">DETAILED CANDIDATE INSTRUCTIONS *</label>
              <p className="text-xs text-muted-foreground mb-2">
                Provide instructions for cloning starter files, expected inputs/outputs, setup steps, or API signatures.
              </p>
              <textarea
                rows={6}
                placeholder="Clone the starter repository at https://github.com/example/starter... Implement the interface in src/queue.ts... Run 'npm test' to verify test cases."
                value={formData.instructions}
                onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                className="w-full px-4 py-3 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent leading-relaxed"
              />
            </div>

            <div className="p-4 rounded-xl bg-surface-secondary border border-border space-y-2 text-xs font-mono text-muted-foreground">
              <p className="text-foreground font-bold flex items-center gap-1.5 text-accent">
                <CheckCircle2 className="w-4 h-4" /> Ready to Publish
              </p>
              <p>Title: {formData.title}</p>
              <p>Skills: {formData.requiredSkills.join(', ')}</p>
              <p>Difficulty: {formData.difficulty}</p>
            </div>
          </div>

          <div className="flex justify-between pt-4">
            <Button variant="ghost" onClick={() => setStep(2)}>
              Back
            </Button>
            <Button
              variant="primary"
              loading={loading}
              onClick={handleSubmit}
              className="shadow-glow-accent"
              icon={<CheckCircle2 className="w-4 h-4" />}
            >
              Publish Task to Marketplace
            </Button>
          </div>
        </Card>
      )}

    </div>
  );
};

export default EvaluatorTaskWizard;