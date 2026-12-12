import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { inviteService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';

const AcceptInvite = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [inviteData, setInviteData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    const validateToken = async () => {
      try {
        setLoading(true);
        setErrorMsg('');
        const data = await inviteService.acceptInvite(token);
        setInviteData(data);
      } catch (err) {
        setErrorMsg(
          err.response?.data?.message || 'This assessment invite link is invalid or has expired.'
        );
      } finally {
        setLoading(false);
      }
    };
    validateToken();
  }, [token]);

  const handleLaunchExternalOa = async () => {
    if (!inviteData?.externalUrl) return;
    if (
      user &&
      user.role === 'student' &&
      user.email?.toLowerCase() === inviteData.candidateEmail?.toLowerCase()
    ) {
      try {
        await inviteService.markInviteStarted(token);
      } catch {
        // Non-blocking: candidate still launches the external OA link
      }
    }
    window.open(inviteData.externalUrl, '_blank', 'noopener,noreferrer');
  };

  const handleStartWorkMarkTask = async () => {
    if (!inviteData?.task?._id) return;
    const taskId = inviteData.task._id;

    if (
      user &&
      user.role === 'student' &&
      user.email?.toLowerCase() === inviteData.candidateEmail?.toLowerCase()
    ) {
      try {
        setStarting(true);
        await inviteService.markInviteStarted(token);
        navigate(`/tasks/${taskId}/submit?invite=${encodeURIComponent(token)}`);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to launch assessment');
      } finally {
        setStarting(false);
      }
      return;
    }

    if (inviteData.accountExists) {
      if (user && user.email?.toLowerCase() !== inviteData.candidateEmail?.toLowerCase()) {
        logout();
      }
      const nextTarget = `/tasks/${taskId}/submit?invite=${encodeURIComponent(token)}`;
      navigate(
        `/login?redirect=${encodeURIComponent(nextTarget)}&email=${encodeURIComponent(
          inviteData.candidateEmail
        )}`
      );
      return;
    }

    if (user) logout();
    navigate(
      `/register?invite=${encodeURIComponent(token)}&email=${encodeURIComponent(
        inviteData.candidateEmail
      )}&name=${encodeURIComponent(inviteData.candidateName || '')}&taskId=${encodeURIComponent(taskId)}`
    );
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12" aria-busy="true">
        <div className="h-72 rounded-xl bg-surface border border-border animate-pulse" />
      </div>
    );
  }

  if (errorMsg || !inviteData) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <Card className="p-8 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-[#B42318] dark:text-[#F87171] mx-auto" aria-hidden="true" />
          <h1 className="text-2xl font-bold font-display text-foreground">Invite unavailable</h1>
          <p className="text-sm text-muted-foreground">{errorMsg}</p>
          <div className="pt-2">
            <Link to="/tasks">
              <Button variant="outline">Browse public challenges</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const {
    inviteType,
    assessmentTitle,
    assessmentPlatform,
    externalUrl,
    note,
    senderName,
    task,
    candidateEmail,
    accountExists,
    expiresAt,
    status,
  } = inviteData;
  const isExternalOa = inviteType === 'external_oa' || Boolean(externalUrl);
  const emailMismatch =
    user && user.email?.toLowerCase() !== candidateEmail?.toLowerCase();

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Card className="p-6 sm:p-8 space-y-6 border-t-4 border-t-accent">
        <div className="space-y-2 pb-5 border-b border-border">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono text-accent-text font-semibold">
              {isExternalOa
                ? `${assessmentPlatform || 'External'} Online Assessment`
                : 'WorkMark Challenge Invite'}
            </span>
            {!isExternalOa && task?.difficulty && (
              <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>
            )}
            {isExternalOa && assessmentPlatform && (
              <Badge variant="accent">{assessmentPlatform}</Badge>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-foreground">
            {isExternalOa ? assessmentTitle : task?.title || 'Coding Challenge'}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {isExternalOa
              ? `Sent by ${senderName || 'a hiring reviewer'}. Launch the assessment link below to complete this round.`
              : task?.description}
          </p>
        </div>

        {note && (
          <div className="p-4 rounded-xl bg-surface-secondary border-l-4 border-l-accent text-sm text-foreground">
            {note}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 rounded-lg bg-surface-secondary border border-border space-y-1">
            <span className="text-muted-foreground block">Invited email</span>
            <span className="font-mono font-semibold text-foreground break-all">{candidateEmail}</span>
          </div>
          <div className="p-3.5 rounded-lg bg-surface-secondary border border-border space-y-1">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              Valid until
            </span>
            <span className="font-mono font-semibold text-foreground block">
              {new Date(expiresAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        {isExternalOa ? (
          <div className="space-y-3 pt-2">
            <Button
              variant="primary"
              size="lg"
              onClick={handleLaunchExternalOa}
              className="w-full"
              icon={<ExternalLink className="w-4 h-4" />}
            >
              Open {assessmentPlatform || 'Assessment'} Link
            </Button>
            <p className="text-xs text-center font-mono text-muted-foreground break-all">
              {externalUrl}
            </p>
          </div>
        ) : (
          <>
            {(task?.requiredSkills || []).length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold text-foreground block">Skills evaluated</span>
                <div className="flex flex-wrap gap-1.5">
                  {task.requiredSkills.map((skill) => (
                    <Badge key={skill}>{skill}</Badge>
                  ))}
                </div>
              </div>
            )}

            {status === 'completed' ? (
              <div className="p-4 rounded-xl bg-verified-bg border border-verified/30 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-sm text-verified font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>You have already submitted work for this invite.</span>
                </div>
                <Link to="/dashboard">
                  <Button size="sm" variant="primary">
                    View dashboard
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-3 pt-2">
                {emailMismatch && (
                  <p className="text-xs text-[#9A5804] dark:text-[#FBBF24]">
                    You are currently signed in as {user.email}. Continuing will switch to {candidateEmail}.
                  </p>
                )}

                <Button
                  variant="primary"
                  size="lg"
                  loading={starting}
                  onClick={handleStartWorkMarkTask}
                  className="w-full"
                  icon={<ArrowRight className="w-4 h-4" />}
                >
                  {user && !emailMismatch
                    ? 'Start submission now'
                    : accountExists
                    ? 'Sign in & open submission'
                    : 'Create account & go to submission'}
                </Button>

                <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {accountExists
                      ? 'Sign in with your WorkMark account to begin.'
                      : 'No extra onboarding steps — signup takes you straight to submitting your code.'}
                  </span>
                </p>
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
};

export default AcceptInvite;
