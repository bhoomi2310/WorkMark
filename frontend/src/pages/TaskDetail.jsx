import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { taskService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';

const TaskDetail = () => {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTask = async () => {
      try {
        setLoading(true);
        const data = await taskService.getTask(id);
        setTask(data);
      } catch {
        toast.error('Failed to load challenge specification');
      } finally {
        setLoading(false);
      }
    };
    fetchTask();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true">
        <div className="h-8 w-40 bg-muted rounded animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 h-96 bg-surface border border-border rounded-xl animate-pulse" />
          <div className="lg:col-span-4 h-72 bg-surface border border-border rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
        <h1 className="text-2xl font-bold font-display text-foreground">Challenge not found</h1>
        <p className="text-sm text-muted-foreground">
          This challenge may have been removed or is no longer available.
        </p>
        <Link to="/tasks" className="inline-block">
          <Button variant="outline">Return to directory</Button>
        </Link>
      </div>
    );
  }

  const providerName =
    task.providerId?.profile?.company || task.providerId?.name || 'SkillGuard Partner';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <Link
        to="/tasks"
        className="inline-flex items-center gap-2 min-h-[44px] text-xs font-mono text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Challenge Directory</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Spec Sheet */}
        <div className="lg:col-span-8 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>
              <span className="text-xs font-mono text-muted-foreground">
                Authored by {providerName}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold font-display text-foreground">
              {task.title}
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed max-w-[72ch]">
              {task.description}
            </p>
          </div>

          <Card className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-foreground font-display font-bold text-lg pb-3 border-b border-border">
              <FileText className="w-5 h-5 text-accent-text" aria-hidden="true" />
              <h2>Technical instructions</h2>
            </div>
            <div className="text-sm text-foreground whitespace-pre-line leading-relaxed max-w-[72ch]">
              {task.instructions}
            </div>
          </Card>

          <Card className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-foreground font-display font-bold text-lg pb-3 border-b border-border">
              <ShieldCheck className="w-5 h-5 text-verified" aria-hidden="true" />
              <h2>Grading rubric &amp; criteria</h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Submissions are inspected directly against these criteria with evidence citations required per score:
            </p>
            <div className="space-y-2.5 pt-1">
              {task.evaluationCriteria
                .split('\n')
                .filter(Boolean)
                .map((crit, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2.5 p-3.5 rounded-lg bg-surface-secondary border border-border text-sm text-foreground"
                  >
                    <CheckCircle2 className="w-4 h-4 text-verified shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{crit.trim()}</span>
                  </div>
                ))}
            </div>
          </Card>
        </div>

        {/* Sticky Submission Summary */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          <Card className="p-6 space-y-5">
            <div className="space-y-1">
              <h2 className="text-xl font-bold font-display text-foreground">
                Submit your solution
              </h2>
              <p className="text-xs text-muted-foreground">
                Connect a public GitHub repository or upload a code file for automated grading.
              </p>
            </div>

            <Link to={`/tasks/${task._id}/submit`} className="block">
              <Button size="lg" variant="primary" className="w-full" icon={<ArrowRight className="w-4 h-4" />}>
                Start submission
              </Button>
            </Link>

            <dl className="pt-4 border-t border-border space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Deadline</dt>
                <dd className="font-mono text-foreground">
                  {new Date(task.deadline).toLocaleDateString()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Difficulty</dt>
                <dd className="font-mono text-foreground capitalize">{task.difficulty}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Submission cap</dt>
                <dd className="font-mono tabular-nums text-foreground">
                  {task.currentSubmissions || 0} / {task.maxSubmissions || '∞'}
                </dd>
              </div>
            </dl>

            <div className="pt-3 border-t border-border space-y-2">
              <span className="text-xs font-semibold text-foreground block">Required skills</span>
              <div className="flex flex-wrap gap-1.5">
                {(task.requiredSkills || []).map((s, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded bg-surface-secondary border border-border text-xs font-mono text-foreground"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
};

export default TaskDetail;
