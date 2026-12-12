import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { taskService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Plus, Trash2, Users, Calendar, Briefcase, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

const EvaluatorDashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await taskService.getMyTasks();
      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load your challenges';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleDelete = async (task) => {
    if (!window.confirm(`Delete challenge "${task.title}"? This action cannot be undone.`)) {
      return;
    }
    try {
      await taskService.deleteTask(task._id);
      toast.success('Challenge deleted');
      fetchTasks();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete challenge');
    }
  };

  const totalSubmissions = tasks.reduce((sum, t) => sum + (t.currentSubmissions || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-foreground">
            Evaluator Workspace
          </h1>
          <p className="text-sm text-muted-foreground">
            Author micro-challenges, monitor submission volume, and inspect candidate scorecards.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/scheduling">
            <Button variant="outline" size="sm" icon={<Calendar className="w-3.5 h-3.5" />}>
              Interviews &amp; Invites
            </Button>
          </Link>
          <Link to="/recruiter/search">
            <Button variant="outline" size="sm" icon={<Users className="w-3.5 h-3.5" />}>
              Talent search
            </Button>
          </Link>
          <Link to="/evaluator/tasks/new">
            <Button variant="primary" size="sm" icon={<Plus className="w-4 h-4" />}>
              New challenge
            </Button>
          </Link>
        </div>
      </div>

      {/* Compact Summary Bar */}
      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card className="p-4 space-y-1">
          <dt className="text-xs text-muted-foreground">Published challenges</dt>
          <dd className="text-2xl font-bold font-mono tabular-nums text-foreground">{tasks.length}</dd>
        </Card>
        <Card className="p-4 space-y-1">
          <dt className="text-xs text-muted-foreground">Total submissions</dt>
          <dd className="text-2xl font-bold font-mono tabular-nums text-foreground">{totalSubmissions}</dd>
        </Card>
        <Card className="p-4 space-y-1 col-span-2 sm:col-span-1">
          <dt className="text-xs text-muted-foreground">Active challenges</dt>
          <dd className="text-2xl font-bold font-mono tabular-nums text-foreground">
            {tasks.filter((t) => t.status === 'active').length}
          </dd>
        </Card>
      </dl>

      {error ? (
        <Card className="p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-[#B42318] dark:text-[#F87171] mx-auto" aria-hidden="true" />
          <p className="text-sm text-foreground font-medium">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchTasks}>
            Retry
          </Button>
        </Card>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-60 rounded-xl bg-surface border border-border p-6 animate-pulse space-y-4">
              <div className="h-4 w-24 bg-muted rounded" />
              <div className="h-6 w-3/4 bg-muted rounded" />
              <div className="h-14 w-full bg-muted rounded" />
            </div>
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <Card className="p-14 text-center space-y-4">
          <Briefcase className="w-10 h-10 text-muted-foreground mx-auto" aria-hidden="true" />
          <h2 className="text-xl font-bold font-display text-foreground">No challenges published yet</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Create your first engineering task with explicit grading criteria. Submitted code will be evaluated automatically.
          </p>
          <Link to="/evaluator/tasks/new" className="inline-block pt-1">
            <Button variant="primary" icon={<Plus className="w-4 h-4" />}>
              Create your first challenge
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {tasks.map((task) => (
            <Card key={task._id} className="p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>
                  <span className="text-xs font-mono text-muted-foreground inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3" aria-hidden="true" />
                    Due {new Date(task.deadline).toLocaleDateString()}
                  </span>
                </div>

                <h2 className="text-lg font-bold font-display text-foreground line-clamp-2">
                  {task.title}
                </h2>

                <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                  {task.description}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(task.requiredSkills || []).map((s, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-surface-secondary border border-border text-xs font-mono text-foreground"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-border space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
                  <span>Submissions</span>
                  <span className="text-foreground font-bold tabular-nums text-sm">
                    {task.currentSubmissions || 0}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Link to={`/evaluator/tasks/${task._id}/submissions`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full" icon={<Users className="w-3.5 h-3.5" />}>
                      Review submissions
                    </Button>
                  </Link>
                  <Button
                    variant="danger"
                    size="sm"
                    aria-label={`Delete challenge ${task.title}`}
                    onClick={() => handleDelete(task)}
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                  />
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default EvaluatorDashboard;
