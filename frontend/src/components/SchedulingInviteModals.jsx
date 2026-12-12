import React, { useState, useEffect } from 'react';
import { schedulingService, inviteService, taskService } from '../services/api';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { Calendar, Clock, Copy, Mail, Plus, Send, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

function formatLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const ScheduleInterviewModal = ({
  open,
  onClose,
  candidate,
  taskId = null,
  submissionId = null,
  onScheduled,
}) => {
  const [slots, setSlots] = useState([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Quick slot creator when interviewer has no open slots yet
  const [showAddSlot, setShowAddSlot] = useState(false);
  const [slotTitle, setSlotTitle] = useState('Technical Interview');
  const [startInput, setStartInput] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    return formatLocalDateTimeInput(d);
  });
  const [durationMins, setDurationMins] = useState('30');
  const [addingSlot, setAddingSlot] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const loadSlots = async () => {
    try {
      setLoadingSlots(true);
      const data = await schedulingService.getMySlots({ status: 'open' });
      const futureOpen = (data.slots || []).filter((s) => new Date(s.startTime) > new Date());
      setSlots(futureOpen);
      setSmtpConfigured(Boolean(data.smtpConfigured));
      if (futureOpen.length === 0) setShowAddSlot(true);
    } catch {
      toast.error('Failed to load your open interview slots');
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    if (open) loadSlots();
  }, [open]);

  if (!open || !candidate) return null;

  const handleAddSlot = async () => {
    const start = new Date(startInput);
    const mins = Math.max(15, Number(durationMins) || 30);
    if (Number.isNaN(start.getTime())) {
      toast.error('Enter a valid start date and time');
      return;
    }
    const end = new Date(start.getTime() + mins * 60 * 1000);
    try {
      setAddingSlot(true);
      await schedulingService.createSlots({
        title: slotTitle.trim() || 'Technical Interview',
        startTime: start.toISOString(),
        endTime: end.toISOString(),
      });
      toast.success('Added open interview slot');
      setShowAddSlot(false);
      await loadSlots();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add slot');
    } finally {
      setAddingSlot(false);
    }
  };

  const handleRequestInterview = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      const res = await schedulingService.createInterviewRequest({
        candidateId: candidate._id,
        taskId: taskId || undefined,
        submissionId: submissionId || undefined,
        notes,
      });

      if (res.emailDelivery?.status === 'sent') {
        toast.success(`Interview invite sent to ${candidate.email}`);
      } else if (res.emailDelivery?.status === 'not_configured') {
        toast.warning('Interview request created. SMTP is not configured, so no email was sent.');
      } else {
        toast.warning(`Interview request created, but email failed: ${res.emailDelivery?.detail}`);
      }
      if (onScheduled) onScheduled(res);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not create interview request');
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
              Schedule interview
            </h2>
            <p className="text-xs text-muted-foreground">
              Invite <span className="font-semibold text-foreground">{candidate.name}</span> ({candidate.email}) to pick from your open time slots.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close schedule modal"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {!smtpConfigured && !loadingSlots && (
          <div className="p-3 rounded-lg bg-[#9A5804]/10 border border-[#9A5804]/30 text-xs text-[#854D0E] dark:text-[#FBBF24] flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              SMTP email is not configured on this server. The candidate will still see the time picker in their dashboard, but no email will be sent.
            </span>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-accent-text" aria-hidden="true" />
              Your open future slots ({slots.length})
            </span>
            <button
              type="button"
              onClick={() => setShowAddSlot((p) => !p)}
              className="text-xs font-medium text-accent-text hover:underline inline-flex items-center gap-1 min-h-[36px] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showAddSlot ? 'Hide slot form' : 'Add slot'}</span>
            </button>
          </div>

          {loadingSlots ? (
            <div className="h-16 rounded-lg bg-surface-secondary animate-pulse" />
          ) : slots.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              You need at least one open time slot before requesting an interview. Add one below.
            </p>
          ) : (
            <div className="max-h-32 overflow-y-auto divide-y divide-border rounded-lg border border-border bg-surface-secondary/50 px-3">
              {slots.map((s) => (
                <div key={s._id} className="py-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">{s.title}</span>
                  <span className="font-mono text-muted-foreground">
                    {new Date(s.startTime).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}

          {showAddSlot && (
            <div className="p-3.5 rounded-lg bg-surface-secondary border border-border space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="quick-slot-title" className="text-xs font-medium text-foreground block">
                    Session title
                  </label>
                  <input
                    id="quick-slot-title"
                    type="text"
                    value={slotTitle}
                    onChange={(e) => setSlotTitle(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-surface border border-border text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="quick-slot-duration" className="text-xs font-medium text-foreground block">
                    Duration (minutes)
                  </label>
                  <select
                    id="quick-slot-duration"
                    value={durationMins}
                    onChange={(e) => setDurationMins(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-surface border border-border text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                  >
                    <option value="20">20 minutes</option>
                    <option value="30">30 minutes</option>
                    <option value="45">45 minutes</option>
                    <option value="60">60 minutes</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
                <div className="flex-1 space-y-1">
                  <label htmlFor="quick-slot-start" className="text-xs font-medium text-foreground block">
                    Start date &amp; time
                  </label>
                  <input
                    id="quick-slot-start"
                    type="datetime-local"
                    value={startInput}
                    onChange={(e) => setStartInput(e.target.value)}
                    className="w-full min-h-[40px] px-3 rounded-lg bg-surface border border-border text-xs text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                  />
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  loading={addingSlot}
                  onClick={handleAddSlot}
                >
                  Save slot
                </Button>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleRequestInterview} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="interview-notes" className="text-xs font-semibold text-foreground block">
              Note or meeting instructions <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <textarea
              id="interview-notes"
              rows={3}
              placeholder="e.g., 30-minute walkthrough of your submission and follow-up design questions…"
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
              disabled={slots.length === 0}
              icon={<Clock className="w-3.5 h-3.5" />}
            >
              Send interview request
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export const SendAssessmentInviteModal = ({
  open,
  onClose,
  defaultEmail = '',
  defaultName = '',
  defaultTaskId = '',
  onSent,
}) => {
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
    if (!open) return;
    const loadTasks = async () => {
      try {
        setLoadingTasks(true);
        const list = await taskService.getTasks({ status: 'active' });
        const active = Array.isArray(list) ? list : [];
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
  }, [open, defaultTaskId]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!taskId || !candidateEmail.trim()) {
      toast.error('Challenge and candidate email are required');
      return;
    }

    try {
      setSubmitting(true);
      const res = await inviteService.createInvite({
        taskId,
        candidateEmail: candidateEmail.trim(),
        candidateName: candidateName.trim(),
        note: note.trim(),
        expiresInDays: Number(expiresInDays) || 7,
      });
      setCreatedResult(res);
      if (res.emailDelivery?.status === 'sent') {
        toast.success(`Assessment invite emailed to ${candidateEmail.trim()}`);
      } else if (res.emailDelivery?.status === 'not_configured') {
        toast.warning('Invite created. SMTP is not configured, so no email was sent.');
      } else {
        toast.warning(`Invite created, but email failed: ${res.emailDelivery?.detail}`);
      }
      if (onSent) onSent(res);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create assessment invite');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyUrl = () => {
    if (!createdResult?.inviteUrl) return;
    navigator.clipboard?.writeText(createdResult.inviteUrl);
    toast.success('Invite link copied to clipboard');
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
              Send assessment link
            </h2>
            <p className="text-xs text-muted-foreground">
              Create a single-purpose, expiring invite link for any registered or new candidate.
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
            <div className="p-4 rounded-xl bg-surface-secondary border border-border space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-verified" aria-hidden="true" />
                  Invite ready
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
                    : 'SMTP not configured'}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Status recorded: <strong className="text-foreground">{createdResult.invite?.status}</strong>.{' '}
                {createdResult.emailDelivery?.status !== 'sent'
                  ? 'Share the direct link below manually or configure SMTP settings to send emails automatically.'
                  : 'Delivered to candidate inbox.'}
              </p>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  readOnly
                  aria-label="Generated assessment invite link"
                  value={createdResult.inviteUrl}
                  className="flex-1 min-h-[40px] px-3 rounded-lg bg-surface border border-border text-xs font-mono text-foreground"
                />
                <Button type="button" size="sm" variant="outline" onClick={handleCopyUrl} icon={<Copy className="w-3.5 h-3.5" />}>
                  Copy
                </Button>
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" variant="primary" size="sm" onClick={onClose}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="invite-task" className="text-xs font-semibold text-foreground block">
                Challenge
              </label>
              {loadingTasks ? (
                <div className="h-11 rounded-lg bg-surface-secondary animate-pulse" />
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
                Link expires in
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
                placeholder="We enjoyed reviewing your profile and would love to see your work on this challenge."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full p-3 rounded-lg bg-surface-secondary border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm" loading={submitting} icon={<Send className="w-3.5 h-3.5" />}>
                Create &amp; send link
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
};

