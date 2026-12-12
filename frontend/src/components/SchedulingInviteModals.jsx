import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { schedulingService, inviteService, taskService } from '../services/api';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import {
  Calendar,
  Copy,
  Link2,
  Mail,
  Plus,
  Send,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';

function formatLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function makeDefaultProposedOption(offsetDays = 1) {
  const d = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  return {
    startInput: formatLocalDateTimeInput(d),
    durationMins: '30',
  };
}

export const ScheduleInterviewModal = ({
  open,
  onClose,
  candidate,
  taskId = null,
  submissionId = null,
  taskTitle = '',
  onScheduled,
}) => {
  const [title, setTitle] = useState('Technical Interview');
  const [timeOptions, setTimeOptions] = useState(() => [makeDefaultProposedOption(1)]);
  const [meetingLink, setMeetingLink] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    setTitle(taskTitle ? `Interview · ${taskTitle}` : 'Technical Interview');
    setTimeOptions([makeDefaultProposedOption(1)]);
    setMeetingLink('');
    setNotes('');
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose, taskTitle]);

  if (!open || !candidate) return null;

  const updateTimeOption = (idx, field, val) => {
    setTimeOptions((prev) =>
      prev.map((opt, i) => (i === idx ? { ...opt, [field]: val } : opt))
    );
  };

  const addTimeOption = () => {
    if (timeOptions.length >= 3) return;
    setTimeOptions((prev) => [...prev, makeDefaultProposedOption(prev.length + 1)]);
  };

  const removeTimeOption = (idx) => {
    if (timeOptions.length <= 1) return;
    setTimeOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRequestInterview = async (e) => {
    e.preventDefault();
    const proposedSlots = [];
    for (const opt of timeOptions) {
      const start = new Date(opt.startInput);
      const mins = Math.max(15, Number(opt.durationMins) || 30);
      if (Number.isNaN(start.getTime())) {
        toast.error('Please enter valid date and time options.');
        return;
      }
      if (start.getTime() < Date.now() - 60 * 1000) {
        toast.error('Proposed interview times must be in the future.');
        return;
      }
      const end = new Date(start.getTime() + mins * 60 * 1000);
      proposedSlots.push({
        title: title.trim() || 'Technical Interview',
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        notes: meetingLink.trim(),
      });
    }

    try {
      setSubmitting(true);
      const res = await schedulingService.createInterviewRequest({
        candidateId: candidate._id,
        taskId: taskId || undefined,
        submissionId: submissionId || undefined,
        title: title.trim() || 'Technical Interview',
        meetingLink: meetingLink.trim(),
        notes: notes.trim(),
        proposedSlots,
      });

      if (res.emailDelivery?.status === 'sent') {
        toast.success(`Interview invite emailed to ${candidate.email}`);
      } else if (res.emailDelivery?.status === 'not_configured') {
        toast.success(`Interview invite sent to ${candidate.name}'s dashboard (email not configured).`);
      } else {
        toast.warning(`Interview invite saved, but email failed: ${res.emailDelivery?.detail}`);
      }
      if (onScheduled) onScheduled(res);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send interview invite');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="schedule-interview-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <Card
        className="w-full max-w-lg p-6 sm:p-7 space-y-5 bg-surface border border-border shadow-elevated max-h-[90vh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-border">
          <div className="space-y-1">
            <h2 id="schedule-interview-title" className="text-xl font-bold font-display text-foreground">
              Send interview invite
            </h2>
            <p className="text-xs text-muted-foreground">
              Invite <span className="font-semibold text-foreground">{candidate.name}</span> ({candidate.email}) with one or more proposed times.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close interview invite modal"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleRequestInterview} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="interview-title" className="text-xs font-semibold text-foreground block">
              Session title
            </label>
            <input
              id="interview-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[42px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-accent-text" aria-hidden="true" />
                Proposed time{timeOptions.length > 1 ? 's' : ''}
              </span>
              {timeOptions.length < 3 && (
                <button
                  type="button"
                  onClick={addTimeOption}
                  className="text-xs font-semibold text-accent-text hover:underline inline-flex items-center gap-1 min-h-[32px] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add alternate time</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              {timeOptions.map((opt, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row gap-2 sm:items-center">
                  <input
                    type="datetime-local"
                    required
                    aria-label={`Proposed date and time ${idx + 1}`}
                    value={opt.startInput}
                    onChange={(e) => updateTimeOption(idx, 'startInput', e.target.value)}
                    className="flex-1 min-h-[42px] px-3 rounded-lg bg-surface-secondary border border-border text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                  />
                  <select
                    aria-label={`Duration for option ${idx + 1}`}
                    value={opt.durationMins}
                    onChange={(e) => updateTimeOption(idx, 'durationMins', e.target.value)}
                    className="min-h-[42px] px-3 rounded-lg bg-surface-secondary border border-border text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                  >
                    <option value="20">20 min</option>
                    <option value="30">30 min</option>
                    <option value="45">45 min</option>
                    <option value="60">60 min</option>
                  </select>
                  {timeOptions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeTimeOption(idx)}
                      aria-label={`Remove time option ${idx + 1}`}
                      className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-surface-secondary cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="interview-link" className="text-xs font-semibold text-foreground block">
              Video meeting link <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="interview-link"
                type="url"
                placeholder="https://meet.google.com/… or Zoom link"
                value={meetingLink}
                onChange={(e) => setMeetingLink(e.target.value)}
                className="w-full min-h-[42px] pl-9 pr-3 rounded-lg bg-surface-secondary border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="interview-notes" className="text-xs font-semibold text-foreground block">
              Message to candidate <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <textarea
              id="interview-notes"
              rows={2}
              placeholder="Liked your submission — let's walk through your architecture choices and next steps."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-lg bg-surface-secondary border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={submitting}
              icon={<Send className="w-3.5 h-3.5" />}
            >
              Send interview invite
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

const OA_PLATFORMS = ['HackerRank', 'CodeSignal', 'Codility', 'LeetCode', 'Other'];

export const SendAssessmentInviteModal = ({
  open,
  onClose,
  defaultEmail = '',
  defaultName = '',
  defaultTaskId = '',
  onSent,
}) => {
  const { user } = useAuth();
  const [inviteMode, setInviteMode] = useState('external_oa');
  const [assessmentPlatform, setAssessmentPlatform] = useState('HackerRank');
  const [assessmentTitle, setAssessmentTitle] = useState('');
  const [externalUrl, setExternalUrl] = useState('');

  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [taskId, setTaskId] = useState(defaultTaskId || '');

  const [candidateEmail, setCandidateEmail] = useState(defaultEmail || '');
  const [candidateName, setCandidateName] = useState(defaultName || '');
  const [note, setNote] = useState('');
  const [expiresInDays, setExpiresInDays] = useState('7');
  const [submitting, setSubmitting] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);

  useEffect(() => {
    if (!open) return;
    setInviteMode('external_oa');
    setAssessmentPlatform('HackerRank');
    setAssessmentTitle('');
    setExternalUrl('');
    setTaskId(defaultTaskId || '');
    setCandidateEmail(defaultEmail || '');
    setCandidateName(defaultName || '');
    setNote('');
    setCreatedResult(null);
  }, [open, defaultEmail, defaultName, defaultTaskId]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || inviteMode !== 'workmark_task') return;
    const loadTasks = async () => {
      try {
        setLoadingTasks(true);
        const list =
          user?.role === 'evaluator'
            ? await taskService.getMyTasks()
            : await taskService.getTasks({ status: 'active' });
        const active = (Array.isArray(list) ? list : []).filter((t) => t.status === 'active');
        setTasks(active);
        if (!defaultTaskId && active.length > 0) {
          setTaskId((prev) => prev || active[0]._id);
        }
      } catch {
        toast.error('Failed to load active challenges');
      } finally {
        setLoadingTasks(false);
      }
    };
    loadTasks();
  }, [open, inviteMode, defaultTaskId, user?.role]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!candidateEmail.trim()) {
      toast.error('Candidate email is required');
      return;
    }

    if (inviteMode === 'external_oa') {
      const trimmedUrl = externalUrl.trim();
      if (!trimmedUrl) {
        toast.error('Please paste the HackerRank / external OA link');
        return;
      }
      try {
        const parsed = new URL(trimmedUrl);
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          toast.error('Assessment link must start with https:// or http://');
          return;
        }
      } catch {
        toast.error('Please enter a valid assessment URL (including https://)');
        return;
      }
    } else if (!taskId) {
      toast.error('Please select a WorkMark challenge');
      return;
    }

    try {
      setSubmitting(true);
      const payload =
        inviteMode === 'external_oa'
          ? {
              inviteType: 'external_oa',
              assessmentPlatform,
              assessmentTitle:
                assessmentTitle.trim() || `${assessmentPlatform} Online Assessment`,
              externalUrl: externalUrl.trim(),
              candidateEmail: candidateEmail.trim(),
              candidateName: candidateName.trim(),
              note: note.trim(),
              expiresInDays: Number(expiresInDays) || 7,
            }
          : {
              inviteType: 'workmark_task',
              taskId,
              candidateEmail: candidateEmail.trim(),
              candidateName: candidateName.trim(),
              note: note.trim(),
              expiresInDays: Number(expiresInDays) || 7,
            };

      const res = await inviteService.createInvite(payload);
      setCreatedResult(res);
      if (res.emailDelivery?.status === 'sent') {
        toast.success(`Assessment invite emailed to ${candidateEmail.trim()}`);
      } else if (res.emailDelivery?.status === 'not_configured') {
        toast.success('Assessment invite saved & ready to share (email not configured).');
      } else {
        toast.warning(`Invite created, but email failed: ${res.emailDelivery?.detail}`);
      }
      if (onSent) onSent(res);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send assessment invite');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyUrl = (urlToCopy) => {
    if (!urlToCopy) return;
    navigator.clipboard?.writeText(urlToCopy);
    toast.success('Link copied to clipboard');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-invite-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <Card
        className="w-full max-w-lg p-6 sm:p-7 space-y-5 bg-surface border border-border shadow-elevated max-h-[90vh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-border">
          <div className="space-y-1">
            <h2 id="send-invite-title" className="text-xl font-bold font-display text-foreground">
              Send assessment invite
            </h2>
            <p className="text-xs text-muted-foreground">
              Send an external online assessment link (HackerRank, CodeSignal, Codility, etc.) directly to a candidate.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close invite modal"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {createdResult ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-surface-secondary border border-border space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-verified" aria-hidden="true" />
                  Assessment invite sent
                </span>
                <Badge
                  variant={
                    createdResult.emailDelivery?.status === 'sent'
                      ? 'success'
                      : createdResult.emailDelivery?.status === 'failed'
                      ? 'danger'
                      : 'warning'
                  }
                >
                  {createdResult.emailDelivery?.status === 'sent'
                    ? 'Email sent'
                    : createdResult.emailDelivery?.status === 'failed'
                    ? 'Email failed'
                    : 'In-app / manual link'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {createdResult.emailDelivery?.status === 'sent'
                  ? 'Emailed to the candidate and visible on their WorkMark dashboard.'
                  : 'Visible on the candidate’s WorkMark dashboard. You can also share the link directly below.'}
              </p>

              <div className="space-y-1.5">
                <span className="text-[11px] font-mono text-muted-foreground block">
                  Tracked invite link
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    aria-label="Generated assessment invite link"
                    value={createdResult.inviteUrl}
                    className="flex-1 min-h-[40px] px-3 rounded-lg bg-surface border border-border text-xs font-mono text-foreground"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopyUrl(createdResult.inviteUrl)}
                    icon={<Copy className="w-3.5 h-3.5" />}
                  >
                    Copy
                  </Button>
                </div>
              </div>

              {createdResult.invite?.externalUrl && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-mono text-muted-foreground block">
                    Direct OA URL ({createdResult.invite.assessmentPlatform || 'External'})
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      aria-label="Direct external OA link"
                      value={createdResult.invite.externalUrl}
                      className="flex-1 min-h-[40px] px-3 rounded-lg bg-surface border border-border text-xs font-mono text-foreground"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopyUrl(createdResult.invite.externalUrl)}
                      icon={<Copy className="w-3.5 h-3.5" />}
                    >
                      Copy
                    </Button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="primary" size="sm" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="inline-flex p-1 rounded-lg bg-surface-secondary border border-border w-full">
              <button
                type="button"
                onClick={() => setInviteMode('external_oa')}
                className={`flex-1 min-h-[36px] px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  inviteMode === 'external_oa'
                    ? 'bg-surface text-foreground shadow-subtle'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                External OA Link (HackerRank / etc.)
              </button>
              <button
                type="button"
                onClick={() => setInviteMode('workmark_task')}
                className={`flex-1 min-h-[36px] px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  inviteMode === 'workmark_task'
                    ? 'bg-surface text-foreground shadow-subtle'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                WorkMark Challenge
              </button>
            </div>

            {inviteMode === 'external_oa' ? (
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-foreground block">Platform</span>
                  <div className="flex flex-wrap gap-1.5">
                    {OA_PLATFORMS.map((plat) => (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => setAssessmentPlatform(plat)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          assessmentPlatform === plat
                            ? 'bg-accent text-accent-foreground border-accent'
                            : 'bg-surface-secondary text-muted-foreground border-border hover:text-foreground'
                        }`}
                      >
                        {plat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="oa-url" className="text-xs font-semibold text-foreground block">
                    Assessment link (URL)
                  </label>
                  <div className="relative">
                    <Link2 className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      id="oa-url"
                      type="url"
                      required
                      placeholder="https://www.hackerrank.com/tests/..."
                      value={externalUrl}
                      onChange={(e) => setExternalUrl(e.target.value)}
                      className="w-full min-h-[44px] pl-9 pr-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="oa-title" className="text-xs font-semibold text-foreground block">
                    Assessment title <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <input
                    id="oa-title"
                    type="text"
                    placeholder={`e.g. ${assessmentPlatform} Backend Engineer OA`}
                    value={assessmentTitle}
                    onChange={(e) => setAssessmentTitle(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="invite-task" className="text-xs font-semibold text-foreground block">
                  WorkMark challenge
                </label>
                {loadingTasks ? (
                  <div className="h-11 rounded-lg bg-surface-secondary animate-pulse" />
                ) : tasks.length === 0 ? (
                  <div className="p-3 rounded-lg bg-[#9A5804]/10 border border-[#9A5804]/30 text-xs text-[#854D0E] dark:text-[#FBBF24] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>No active WorkMark challenges owned by you yet.</span>
                  </div>
                ) : (
                  <select
                    id="invite-task"
                    required
                    value={taskId}
                    onChange={(e) => setTaskId(e.target.value)}
                    className="w-full min-h-[44px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                  >
                    <option value="" disabled>
                      Select a challenge…
                    </option>
                    {tasks.map((t) => (
                      <option key={t._id} value={t._id}>
                        {t.title} ({t.difficulty})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="invite-email" className="text-xs font-semibold text-foreground block">
                  Candidate email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="invite-email"
                    type="email"
                    required
                    placeholder="candidate@example.com"
                    value={candidateEmail}
                    onChange={(e) => setCandidateEmail(e.target.value)}
                    className="w-full min-h-[44px] pl-9 pr-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="invite-name" className="text-xs font-semibold text-foreground block">
                  Candidate name <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <input
                  id="invite-name"
                  type="text"
                  placeholder="Alex Rivera"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="invite-expiry" className="text-xs font-semibold text-foreground block">
                Invite expires in
              </label>
              <select
                id="invite-expiry"
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
              >
                <option value="3">3 days</option>
                <option value="7">7 days</option>
                <option value="14">14 days</option>
                <option value="30">30 days</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="invite-note" className="text-xs font-semibold text-foreground block">
                Personal note <span className="text-muted-foreground font-normal">(optional)</span>
              </label>
              <textarea
                id="invite-note"
                rows={2}
                placeholder="We liked your submitted work and would like to invite you to this next assessment round."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full p-3 rounded-lg bg-surface-secondary border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={submitting}
                disabled={inviteMode === 'workmark_task' && tasks.length === 0}
                icon={<Send className="w-3.5 h-3.5" />}
              >
                Send assessment invite
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
};
