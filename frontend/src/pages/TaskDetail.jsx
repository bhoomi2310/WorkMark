import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { taskService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { 
  ArrowLeft, 
  ArrowRight, 
  Calendar, 
  CheckCircle2, 
  Briefcase, 
  FileText, 
  ShieldCheck, 
  Sparkles,
  Users
} from 'lucide-react';
import { toast } from 'sonner';

const TaskDetail = () => {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTask();
  }, [id]);

  const fetchTask = async () => {
    try {
      setLoading(true);
      const data = await taskService.getTask(id);
      setTask(data);
    } catch (error) {
      toast.error('Failed to load task details');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="font-mono text-xs text-muted-foreground">Loading task specification...</p>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="max-w-2xl mx-auto py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold font-display text-foreground">Task not found</h2>
        <Link to="/tasks">
          <Button variant="outline">Browse Marketplace</Button>
        </Link>
      </div>
    );
  }

  const providerName = task.providerId?.profile?.company || task.providerId?.name || 'SkillGuard Partner';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Back button */}
      <Link to="/tasks" className="inline-flex items-center gap-2 text-xs font-mono text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Tasks</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Main Content Column */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Header */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>
              <span className="text-xs font-mono text-muted-foreground">
                Posted by {providerName}
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold font-display tracking-tight text-foreground">
              {task.title}
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed">
              {task.description}
            </p>
          </div>

          {/* Project Instructions & Scope */}
          <Card className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-foreground font-display font-bold text-lg pb-3 border-b border-border">
              <FileText className="w-5 h-5 text-accent" />
              <span>Project Instructions & Specifications</span>
            </div>
            <div className="text-sm text-foreground/90 whitespace-pre-line leading-relaxed font-sans">
              {task.instructions}
            </div>
          </Card>

          {/* Evaluation Criteria Rubric */}
          <Card className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-foreground font-display font-bold text-lg pb-3 border-b border-border">
              <ShieldCheck className="w-5 h-5 text-accent" />
              <span>Evaluation Criteria & Scoring Rubric</span>
            </div>
            <p className="text-xs text-muted-foreground font-mono">
              The Azure OpenAI pipeline evaluates submitted code directly against these requirements:
            </p>
            <div className="space-y-2.5 pt-2">
              {task.evaluationCriteria.split('\n').filter(Boolean).map((crit, idx) => (
                <div key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-surface-secondary border border-border text-xs text-foreground">
                  <CheckCircle2 className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                  <span>{crit.trim()}</span>
                </div>
              ))}
            </div>
          </Card>

        </div>

        {/* Sidebar Info & Submit Action */}
        <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          
          <Card className="p-6 space-y-6 border-accent/40 shadow-glow-sm">
            <div className="space-y-1">
              <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">
                READY TO SOLVE?
              </span>
              <h3 className="text-xl font-bold font-display text-foreground">
                Submit Your Solution
              </h3>
              <p className="text-xs text-muted-foreground">
                Submit a GitHub repo or code files for instant AI verification.
              </p>
            </div>

            <Link to={`/tasks/${task._id}/submit`} className="block">
              <Button size="lg" variant="primary" className="w-full shadow-glow-accent group">
                <span>Start Submission</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>

            <div className="pt-4 border-t border-border space-y-3 text-xs font-mono text-muted-foreground">
              <div className="flex justify-between">
                <span>Deadline:</span>
                <span className="text-foreground">{new Date(task.deadline).toLocaleDateString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Difficulty:</span>
                <span className="text-accent uppercase">{task.difficulty}</span>
              </div>
              <div className="flex justify-between">
                <span>Max Submissions:</span>
                <span className="text-foreground">{task.maxSubmissions || 'Unlimited'}</span>
              </div>
              <div className="flex justify-between">
                <span>Submissions so far:</span>
                <span className="text-foreground">{task.currentSubmissions || 0}</span>
              </div>
            </div>

            <div className="pt-3 border-t border-border">
              <span className="text-xs font-mono text-muted-foreground uppercase block mb-2">Required Skills</span>
              <div className="flex flex-wrap gap-1.5">
                {task.requiredSkills?.map((s, idx) => (
                  <span key={idx} className="px-2.5 py-1 rounded-md bg-surface-secondary border border-border text-xs font-mono text-foreground">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </Card>

          <div className="p-4 rounded-xl bg-surface-secondary border border-border text-xs text-muted-foreground space-y-2">
            <p className="font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-accent" />
              Deterministic Verification
            </p>
            <p>
              Your submission will be evaluated by Azure OpenAI against strict evidence requirements with zero guesswork.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
};

export default TaskDetail;
