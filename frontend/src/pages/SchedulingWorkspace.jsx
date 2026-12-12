import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { schedulingService, inviteService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SendAssessmentInviteModal } from '../components/SchedulingInviteModals';
import { WorkMarkPageLoader } from '../components/WorkMarkLoader';
import {
  Calendar,
  Mail,
  AlertTriangle,
  CheckCircle2,
  Bell,
  Send,
  ExternalLink,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';

function getDeliveryBadge(delivery) {
  if (!delivery) return <Badge>In-app</Badge>;
  if (delivery.status === 'sent') return <Badge variant="success">Email sent</Badge>;
  if (delivery.status === 'failed') return <Badge variant="danger">Email failed</Badge>;
  return <Badge variant="warning">In-app only (no SMTP)</Badge>;
}

const SchedulingWorkspace = () => {
  const [activeTab, setActiveTab] = useState('interviews');
  const [interviews, setInterviews] = useState([]);
  const [invites, setInvites] = useState([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [assessmentModalOpen, setAssessmentModalOpen] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [slotsRes, interviewsRes, invitesRes] = await Promise.all([
        schedulingService.getMySlots(),
        schedulingService.getInterviews(),
        inviteService.listInvites(),
      ]);
      setSmtpConfigured(
        Boolean(
          slotsRes?.emailConfigured ??
            slotsRes?.smtpConfigured ??
            invitesRes?.emailConfigured ??
            invitesRes?.smtpConfigured
        )
      );
      setInterviews(Array.isArray(interviewsRes) ? interviewsRes : []);
      setInvites(invitesRes?.invites || []);
    } catch {
      toast.error('Failed to load interviews & assessment invites');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleInterviewStatus = async (interviewId, status) => {
    try {
      await schedulingService.updateInterviewStatus(interviewId, status);
      toast.success(`Interview marked ${status}`);
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update interview');
    }
  };

  const handleRemind = async (inviteId) => {
    try {
      const res = await inviteService.sendInviteReminder(inviteId);
      if (res.emailDelivery?.status === 'sent') {
        toast.success('Reminder email sent');
      } else if (res.emailDelivery?.status === 'not_configured') {
        toast.warning('SMTP is not configured — reminder recorded in-app only');
      } else {
        toast.warning(`Reminder failed: ${res.emailDelivery?.detail}`);
      }
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send reminder');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-foreground">
            Interviews &amp; Invites
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage interview invitations sent to promising candidates and track assessment invites.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/recruiter/search">
            <Button variant="outline" size="sm">
              Browse Talent Search
            </Button>
          </Link>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setAssessmentModalOpen(true)}
            icon={<Send className="w-3.5 h-3.5" />}
          >
            Send assessment invite
          </Button>
        </div>
      </div>

      {!loading && !smtpConfigured && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-[#9A5804]/10 border border-[#9A5804]/30 flex items-start gap-3 text-xs text-[#854D0E] dark:text-[#FBBF24]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Email delivery is inactive because an email provider (SMTP or Resend) is not configured on the server. Interview invites still appear on candidate dashboards, and assessment invite links can be copied directly.
          </span>
        </div>
      )}

      {/* Clean 2-tab view: Interview Invites & Assessment Invites */}
      <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-surface-secondary border border-border" role="tablist">
        {[
          { id: 'interviews', label: `Interview Invites (${interviews.length})` },
          { id: 'invites', label: `Assessment Invites (${invites.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-surface text-foreground shadow-subtle'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <WorkMarkPageLoader label="Loading interviews & invites…" className="min-h-[320px]" />
      ) : activeTab === 'interviews' ? (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
            <h2 className="text-lg font-bold font-display text-foreground">
              Sent interview invitations
            </h2>
            <span className="text-xs text-muted-foreground">
              Send directly from any candidate’s submission, scorecard, or audit profile.
            </span>
          </div>

          {interviews.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <Calendar className="w-8 h-8 text-muted-foreground mx-auto" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">No interview invites sent yet</p>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Review evaluated student tasks or browse Talent Search to invite top performers straight to an interview.
                </p>
              </div>
              <Link to="/recruiter/search" className="inline-block">
                <Button size="sm" variant="outline">
                  Inspect candidates
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {interviews.map((iv) => {
                const proposed = (iv.proposedSlotIds || []).filter((s) => s && s.status !== 'cancelled');
                return (
                  <div key={iv._id} className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {iv.candidateId?.name || 'Candidate'}
                        </span>
                        <span className="text-xs font-mono text-muted-foreground">{iv.candidateId?.email}</span>
                        <Badge
                          variant={
                            iv.status === 'confirmed'
                              ? 'success'
                              : iv.status === 'completed'
                              ? 'accent'
                              : iv.status === 'cancelled'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {iv.status === 'requested' ? 'Awaiting confirmation' : iv.status}
                        </Badge>
                        {getDeliveryBadge(iv.confirmationEmailDelivery || iv.inviteEmailDelivery)}
                      </div>

                      {iv.slotId ? (
                        <p className="text-xs font-mono text-foreground flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-verified shrink-0" aria-hidden="true" />
                          <span>
                            Confirmed: {new Date(iv.slotId.startTime).toLocaleString()} –{' '}
                            {new Date(iv.slotId.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </p>
                      ) : proposed.length > 0 ? (
                        <div className="text-xs font-mono text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            Proposed:
                          </span>
                          {proposed.map((s) => (
                            <span key={s._id} className="text-foreground">
                              {new Date(s.startTime).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        {iv.taskId?.title && <span>Task: {iv.taskId.title}</span>}
                        {iv.meetingLink && (
                          <a
                            href={iv.meetingLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-accent-text hover:underline"
                          >
                            <span>Meeting link</span>
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                      {iv.notes && <p className="text-xs text-muted-foreground">{iv.notes}</p>}
                    </div>

                    {['requested', 'confirmed'].includes(iv.status) && (
                      <div className="flex items-center gap-2 shrink-0">
                        {iv.status === 'confirmed' && (
                          <Button size="sm" variant="outline" onClick={() => handleInterviewStatus(iv._id, 'completed')}>
                            Mark completed
                          </Button>
                        )}
                        <Button size="sm" variant="danger" onClick={() => handleInterviewStatus(iv._id, 'cancelled')}>
                          Cancel
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : (
        <Card className="p-6 overflow-hidden space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
            <h2 className="text-lg font-bold font-display text-foreground">Assessment invite tracking</h2>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setAssessmentModalOpen(true)}
              icon={<Send className="w-3.5 h-3.5" />}
            >
              New assessment invite
            </Button>
          </div>
          {invites.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Mail className="w-8 h-8 text-muted-foreground mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-foreground">No assessment invites sent yet</p>
              <p className="text-xs text-muted-foreground">Send an assessment link directly to evaluate any candidate on a task.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground font-mono">
                    <th className="pb-3 px-3 font-medium">Candidate</th>
                    <th className="pb-3 px-3 font-medium">Assessment</th>
                    <th className="pb-3 px-3 font-medium">Invite Status</th>
                    <th className="pb-3 px-3 font-medium">Email Delivery</th>
                    <th className="pb-3 px-3 font-medium">Expires</th>
                    <th className="pb-3 px-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {invites.map((inv) => (
                    <tr key={inv._id}>
                      <td className="py-3.5 px-3">
                        <span className="font-medium text-foreground block">{inv.candidateName || inv.candidateEmail}</span>
                        <span className="font-mono text-[11px] text-muted-foreground">{inv.candidateEmail}</span>
                      </td>
                      <td className="py-3.5 px-3 text-foreground space-y-0.5">
                        <span className="font-medium block">
                          {inv.assessmentTitle || inv.taskId?.title || 'Online Assessment'}
                        </span>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-muted-foreground">
                          <span>{inv.assessmentPlatform || (inv.externalUrl ? 'External OA' : 'WorkMark Challenge')}</span>
                          {inv.externalUrl && (
                            <a
                              href={inv.externalUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-accent-text hover:underline"
                            >
                              <span>OA Link</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <Badge
                          variant={
                            inv.status === 'completed'
                              ? 'success'
                              : inv.status === 'expired' || inv.status === 'failed'
                              ? 'danger'
                              : inv.status === 'started' || inv.status === 'opened'
                              ? 'accent'
                              : 'default'
                          }
                        >
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="py-3.5 px-3">{getDeliveryBadge(inv.emailDelivery)}</td>
                      <td className="py-3.5 px-3 font-mono text-muted-foreground">
                        {new Date(inv.expiresAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        {!['completed', 'expired'].includes(inv.status) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRemind(inv._id)}
                            icon={<Bell className="w-3.5 h-3.5" />}
                          >
                            Send reminder
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <SendAssessmentInviteModal
        open={assessmentModalOpen}
        onClose={() => setAssessmentModalOpen(false)}
        onSent={() => loadAll()}
      />
    </div>
  );
};

export default SchedulingWorkspace;
