import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { submissionService, taskService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ScheduleInterviewModal, SendAssessmentInviteModal } from '../components/SchedulingInviteModals';
import { ScoreCountUp } from '../components/MotionPrimitives';
import { getScoreBand } from '../lib/scoreBands';
import { ArrowLeft, Users, ExternalLink, FileCode, Calendar, Send } from 'lucide-react';
import { Github } from '../components/ui/GithubIcon';
import { toast } from 'sonner';

const EvaluatorSubmissions = () => {
  const { id } = useParams();
  const [task, setTask] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scheduleTarget, setScheduleTarget] = useState(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteTarget, setInviteTarget] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [taskData, subsData] = await Promise.all([
          taskService.getTask(id),
          submissionService.getTaskSubmissions(id),
        ]);
        setTask(taskData);
        setSubmissions(Array.isArray(subsData) ? subsData : []);
      } catch {
        toast.error('Failed to load challenge submissions');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true">
        <div className="h-10 w-64 bg-muted rounded animate-pulse" />
        <div className="h-72 bg-surface border border-border rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <Link
        to="/evaluator/dashboard"
        className="inline-flex items-center gap-2 min-h-[44px] text-xs font-mono text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Evaluator Workspace</span>
      </Link>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            {task?.difficulty && <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>}
            <span className="text-xs font-mono text-muted-foreground">
              {submissions.length} {submissions.length === 1 ? 'submission' : 'submissions'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-foreground">
            Submissions: {task?.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            Review candidate solutions and inspect full rubric scorecards.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={<Send className="w-3.5 h-3.5" />}
          onClick={() => setInviteOpen(true)}
        >
          Send assessment link
        </Button>
      </div>

      <Card className="p-6 overflow-hidden">
        {submissions.length === 0 ? (
          <div className="py-14 text-center space-y-3">
            <Users className="w-10 h-10 text-muted-foreground mx-auto" aria-hidden="true" />
            <h2 className="text-base font-bold font-display text-foreground">
              No submissions received yet
            </h2>
            <p className="text-xs text-muted-foreground">
              Candidate submissions will appear here once submitted.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground font-mono">
                  <th className="pb-3 px-3 font-medium">Candidate</th>
                  <th className="pb-3 px-3 font-medium">Source</th>
                  <th className="pb-3 px-3 font-medium">Submitted</th>
                  <th className="pb-3 px-3 font-medium">Status</th>
                  <th className="pb-3 px-3 font-medium">Score</th>
                  <th className="pb-3 px-3 font-medium text-right">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {submissions.map((sub) => {
                  const evalResult = sub.evaluationResult;
                  const isEvaluated = sub.status === 'evaluated';
                  const band = getScoreBand(evalResult?.overallScore);

                  return (
                    <tr key={sub._id} className="hover:bg-surface-secondary/50 transition-colors duration-150">
                      <td className="py-4 px-3 font-medium text-foreground">
                        {sub.studentId?.name || 'Candidate'}
                        <span className="block text-[11px] font-mono text-muted-foreground">
                          {sub.studentId?.email}
                        </span>
                      </td>

                      <td className="py-4 px-3 font-mono text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5 max-w-[220px] truncate">
                          {sub.submissionType === 'github' ? (
                            <Github className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          ) : (
                            <FileCode className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span className="truncate">
                            {sub.submissionType === 'github'
                              ? sub.githubRepo?.url
                              : sub.fileUpload?.originalName}
                          </span>
                        </span>
                      </td>

                      <td className="py-4 px-3 font-mono text-muted-foreground">
                        {new Date(sub.submittedAt).toLocaleDateString()}
                      </td>

                      <td className="py-4 px-3">
                        <Badge
                          variant={
                            isEvaluated
                              ? 'success'
                              : sub.status === 'failed'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {sub.status}
                        </Badge>
                      </td>

                      <td className="py-4 px-3 font-mono tabular-nums">
                        {isEvaluated ? (
                          <span className={`font-bold text-sm ${band.textClass}`}>
                            <ScoreCountUp value={evalResult?.overallScore} suffix="/100" /> ({band.code})
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="py-4 px-3 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          {sub.studentId && (
                            <>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                  setScheduleTarget({
                                    candidate: sub.studentId,
                                    submissionId: sub._id,
                                  })
                                }
                                icon={<Calendar className="w-3.5 h-3.5" />}
                              >
                                Invite to interview
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setInviteTarget({
                                    email: sub.studentId.email,
                                    name: sub.studentId.name,
                                  })
                                }
                                icon={<Send className="w-3.5 h-3.5" />}
                              >
                                Send assessment
                              </Button>
                            </>
                          )}
                          {isEvaluated ? (
                            <Link to={`/evaluation/${sub._id}`}>
                              <Button size="sm" variant="outline" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                                View scorecard
                              </Button>
                            </Link>
                          ) : (
                            <span className="text-muted-foreground font-mono">In queue</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ScheduleInterviewModal
        open={Boolean(scheduleTarget)}
        onClose={() => setScheduleTarget(null)}
        candidate={scheduleTarget?.candidate}
        taskId={id}
        taskTitle={task?.title}
        submissionId={scheduleTarget?.submissionId}
      />

      <SendAssessmentInviteModal
        open={inviteOpen || Boolean(inviteTarget)}
        onClose={() => {
          setInviteOpen(false);
          setInviteTarget(null);
        }}
        defaultTaskId={inviteTarget ? '' : id}
        defaultEmail={inviteTarget?.email || ''}
        defaultName={inviteTarget?.name || ''}
      />
    </div>
  );
};

export default EvaluatorSubmissions;
