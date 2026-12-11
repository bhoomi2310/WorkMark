import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { submissionService, taskService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { 
  ArrowLeft, 
  Users, 
  ExternalLink, 
  FileCode, 
  RotateCw, 
  CheckCircle2, 
  Clock 
} from 'lucide-react';
import { Github } from '../components/ui/GithubIcon';
import { toast } from 'sonner';

const EvaluatorSubmissions = () => {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [taskData, subsData] = await Promise.all([
          taskService.getTask(id),
          submissionService.getTaskSubmissions(id),
        ]);
        setTask(taskData);
        setSubmissions(subsData);
      } catch (err) {
        toast.error('Failed to load submissions');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="font-mono text-xs text-muted-foreground">Loading submissions...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Back button */}
      <Link to="/evaluator/dashboard" className="inline-flex items-center gap-2 text-xs font-mono text-muted-foreground hover:text-foreground">
        <ArrowLeft className="w-4 h-4" />
        <span>Back to My Tasks</span>
      </Link>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <Badge difficulty={task?.difficulty}>{task?.difficulty}</Badge>
          <span className="text-xs font-mono text-muted-foreground">Task Review Table</span>
        </div>
        <h1 className="text-3xl font-bold font-display text-foreground">
          Submissions for: {task?.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          Review candidates who solved this task and inspect their Azure OpenAI verified scorecards.
        </p>
      </div>

      <Card className="p-6 overflow-hidden">
        {submissions.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <Users className="w-10 h-10 text-muted-foreground mx-auto" />
            <h3 className="text-base font-bold font-display text-foreground">No submissions received yet</h3>
            <p className="text-xs text-muted-foreground">Students are currently working on this task.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground uppercase text-[11px]">
                  <th className="pb-3 px-3">CANDIDATE</th>
                  <th className="pb-3 px-3">SOURCE</th>
                  <th className="pb-3 px-3">DATE</th>
                  <th className="pb-3 px-3">STATUS</th>
                  <th className="pb-3 px-3">AI SCORE</th>
                  <th className="pb-3 px-3 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {submissions.map((sub) => {
                  const evalResult = sub.evaluationResult;
                  const isEvaluated = sub.status === 'evaluated';

                  return (
                    <tr key={sub._id} className="hover:bg-surface-secondary/40 transition-colors">
                      <td className="py-4 px-3 font-sans font-medium text-foreground">
                        {sub.studentId?.name || 'Student Candidate'}
                        <span className="block text-[11px] font-mono text-muted-foreground">
                          {sub.studentId?.email}
                        </span>
                      </td>

                      <td className="py-4 px-3">
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          {sub.submissionType === 'github' ? <Github className="w-3.5 h-3.5" /> : <FileCode className="w-3.5 h-3.5" />}
                          <span className="truncate max-w-[200px]">
                            {sub.submissionType === 'github' ? sub.githubRepo?.url : sub.fileUpload?.originalName}
                          </span>
                        </span>
                      </td>

                      <td className="py-4 px-3 text-muted-foreground">
                        {new Date(sub.submittedAt).toLocaleDateString()}
                      </td>

                      <td className="py-4 px-3">
                        {isEvaluated ? (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/15 text-emerald-400 font-bold border border-emerald-500/30">
                            EVALUATED
                          </span>
                        ) : sub.status === 'evaluating' ? (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30 animate-pulse">
                            PROCESSING
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-muted text-muted-foreground">
                            {sub.status}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-3">
                        {isEvaluated ? (
                          <span className="text-accent font-bold text-sm">
                            {evalResult?.overallScore || 'N/A'}/100
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="py-4 px-3 text-right">
                        {isEvaluated ? (
                          <Link to={`/evaluation/${sub._id}`}>
                            <Button size="sm" variant="outline" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                              View Report
                            </Button>
                          </Link>
                        ) : (
                          <span className="text-muted-foreground text-[11px]">Evaluating...</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

    </div>
  );
};

export default EvaluatorSubmissions;