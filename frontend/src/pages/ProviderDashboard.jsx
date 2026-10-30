import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { taskService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { 
  Plus, 
  Trash2, 
  Users, 
  ExternalLink, 
  Calendar, 
  Briefcase, 
  RotateCw 
} from 'lucide-react';
import { toast } from 'sonner';

const ProviderDashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const data = await taskService.getMyTasks();
      setTasks(data);
    } catch (error) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await taskService.deleteTask(taskId);
      toast.success('Task removed');
      fetchTasks();
    } catch (err) {
      toast.error('Failed to delete task');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <span className="text-xs font-mono text-accent uppercase font-bold tracking-wider">PROVIDER PORTAL</span>
          <h1 className="text-3xl font-bold font-display text-foreground mt-1">My Posted Challenges</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your company's micro-tasks, review student solutions, and inspect AI scores.
          </p>
        </div>
        <Link to="/provider/tasks/new">
          <Button variant="primary" icon={<Plus className="w-4 h-4" />}>
            Create New Task
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="font-mono text-xs text-muted-foreground">Loading your tasks...</p>
        </div>
      ) : tasks.length === 0 ? (
        <Card className="p-16 text-center space-y-4">
          <Briefcase className="w-12 h-12 text-muted-foreground mx-auto" />
          <h3 className="text-xl font-bold font-display text-foreground">No tasks posted yet</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Create your first micro-internship task challenge. The Azure OpenAI pipeline will automatically grade candidate solutions.
          </p>
          <Link to="/provider/tasks/new" className="inline-block pt-2">
            <Button variant="primary">Create Your First Task</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tasks.map((task) => (
            <Card key={task._id} className="p-6 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>
                  <span className="text-xs font-mono text-muted-foreground">
                    Due: {new Date(task.deadline).toLocaleDateString()}
                  </span>
                </div>

                <h3 className="text-xl font-bold font-display text-foreground line-clamp-2">
                  {task.title}
                </h3>

                <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                  {task.description}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {task.requiredSkills?.map((s, idx) => (
                    <span key={idx} className="px-2 py-0.5 rounded bg-surface-secondary border border-border text-[11px] font-mono text-foreground">
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Card Footer */}
              <div className="pt-4 border-t border-border space-y-3">
                <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
                  <span>Submissions:</span>
                  <span className="text-foreground font-bold text-sm">{task.currentSubmissions || 0}</span>
                </div>

                <div className="flex items-center gap-2">
                  <Link to={`/provider/tasks/${task._id}/submissions`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full" icon={<Users className="w-3.5 h-3.5" />}>
                      View Submissions
                    </Button>
                  </Link>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleDelete(task._id)}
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

export default ProviderDashboard;
