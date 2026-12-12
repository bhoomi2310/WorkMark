import React, { useEffect, useState } from 'react';
import { schedulingService, inviteService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SendAssessmentInviteModal } from '../components/SchedulingInviteModals';
import {
  Calendar,
  Clock,
  Mail,
  Plus,
  Send,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Bell,
} from 'lucide-react';
import { toast } from 'sonner';

function getDeliveryBadge(delivery) {
  if (!delivery) return <Badge>No email</Badge>;
  if (delivery.status === 'sent') return <Badge variant="success">Email sent</Badge>;
  if (delivery.status === 'failed') return <Badge variant="danger">Email failed</Badge>;
  return <Badge variant="warning">SMTP not configured</Badge>;
}

const SchedulingWorkspace = () => {
  const [activeTab, setActiveTab] = useState('slots');
  const [slots, setSlots] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [invites, setInvites] = useState([]);
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const [slotTitle, setSlotTitle] = useState('Technical Interview');
  const [startTime, setStartTime] = useState(() => {
    const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
    d.setMinutes(0, 0, 0);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [durationMins, setDurationMins] = useState('30');
  const [slotNotes, setSlotNotes] = useState('');
  const [creatingSlot, setCreatingSlot] = useState(false);

  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [slotsRes, interviewsRes, invitesRes] = await Promise.all([
        schedulingService.getMySlots(),
        schedulingService.getInterviews(),
        inviteService.listInvites(),
      ]);
      setSlots(slotsRes.slots || []);
      setSmtpConfigured(Boolean(slotsRes.smtpConfigured ?? invitesRes.smtpConfigured));
      setInterviews(Array.isArray(interviewsRes) ? interviewsRes : []);
      setInvites(invitesRes.invites || []);
    } catch {
      toast.error('Failed to load scheduling & invite workspace');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddSlot = async (e) => {
    e.preventDefault();
    const start = new Date(startTime);
    if (Number.isNaN(start.getTime())) {
      toast.error('Enter a valid start date and time');
      return;
    }
    const end = new Date(start.getTime() + (Number(durationMins) || 30) * 60 * 1000);
    try {
      setCreatingSlot(true);
      await schedulingService.createSlots({
        title: slotTitle.trim() || 'Technical Interview',
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        notes: slotNotes.trim(),
      });
      toast.success('Open interview slot published');
      setSlotNotes('');
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add interview slot');
    } finally {
      setCreatingSlot(false);
    }
  };

  const handleCancelSlot = async (slotId) => {
    try {
      await schedulingService.cancelSlot(slotId);
      toast.success('Interview slot cancelled');
      await loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel slot');
    }
  };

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
        toast.warning('SMTP is not configured — reminder email not sent');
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
            Publish available interview time windows, track candidate bookings, and monitor assessment link delivery.
          </p>
        </div>
        <Button
          variant="primary"
          size="sm"
          icon={<Send className="w-3.5 h-3.5" />}
          onClick={() => setInviteModalOpen(true)}
        >
          Send assessment link
        </Button>
      </div>

      {!loading && !smtpConfigured && (
        <div
          role="status"
          className="p-4 rounded-xl bg-[#9A5804]/10 border border-[#9A5804]/30 flex items-start gap-3 text-xs text-[#854D0E] dark:text-[#FBBF24]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>SMTP not configured:</strong> Configure <code>SMTP_HOST</code>, <code>SMTP_PORT</code>,{' '}
            <code>SMTP_USER</code>, <code>SMTP_PASS</code>, and <code>SMTP_FROM</code> in{' '}
            <code>backend/.env</code> to send real notification emails. Records below always show real delivery state.
          </span>
        </div>
      )}

      {/* Tabs */}
      <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-surface-secondary border border-border" role="tablist">
        {[
          { id: 'slots', label: `Available Slots (${slots.filter((s) => s.status === 'open').length})` },
          { id: 'interviews', label: `Interviews (${interviews.length})` },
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
        <div className="h-64 rounded-xl bg-surface border border-border animate-pulse" />
      ) : activeTab === 'slots' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-5 p-6 space-y-4">
            <h2 className="text-lg font-bold font-display text-foreground">Add open slot</h2>
            <form onSubmit={handleAddSlot} className="space-y-3.5">
              <div className="space-y-1">
                <label htmlFor="slot-title" className="text-xs font-semibold text-foreground block">
                  Session title
                </label>
                <input
                  id="slot-title"
                  type="text"
                  required
                  value={slotTitle}
                  onChange={(e) => setSlotTitle(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="slot-start" className="text-xs font-semibold text-foreground block">
                  Start date &amp; time
                </label>
                <input
                  id="slot-start"
                  type="datetime-local"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="slot-duration" className="text-xs font-semibold text-foreground block">
                  Duration
                </label>
                <select
                  id="slot-duration"
                  value={durationMins}
                  onChange={(e) => setDurationMins(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                >
                  <option value="20">20 minutes</option>
                  <option value="30">30 minutes</option>
                  <option value="45">45 minutes</option>
                  <option value="60">60 minutes</option>
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="slot-notes" className="text-xs font-semibold text-foreground block">
                  Notes / meeting link <span className="text-muted-foreground font-normal">(optional)</span>
                </label>
                <input
                  id="slot-notes"
                  type="text"
                  placeholder="Optional video link or preparation note"
                  value={slotNotes}
                  onChange={(e) => setSlotNotes(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                />
              </div>

              <Button type="submit" variant="primary" size="sm" loading={creatingSlot} icon={<Plus className="w-3.5 h-3.5" />}>
                Publish slot
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-7 p-6 space-y-4">
            <h2 className="text-lg font-bold font-display text-foreground">Published slots</h2>
            {slots.length === 0 ? (
              <div className="py-12 text-center space-y-2">
                <Calendar className="w-8 h-8 text-muted-foreground mx-auto" aria-hidden="true" />
                <p className="text-sm font-medium text-foreground">No interview slots published yet</p>
                <p className="text-xs text-muted-foreground">Add open time windows so invited candidates can book one.</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {slots.map((slot) => (
                  <div key={slot._id} className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">{slot.title}</span>
                        <Badge
                          variant={
                            slot.status === 'booked'
                              ? 'success'
                              : slot.status === 'cancelled'
                              ? 'danger'
                              : 'accent'
                          }
                        >
                          {slot.status}
                        </Badge>
                      </div>
                      <p className="text-xs font-mono text-muted-foreground">
                        {new Date(slot.startTime).toLocaleString()} – {new Date(slot.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    {slot.status !== 'cancelled' && (
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Cancel slot ${slot.title}`}
                        onClick={() => handleCancelSlot(slot._id)}
                        icon={<Trash2 className="w-3.5 h-3.5" />}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      ) : activeTab === 'interviews' ? (
        <Card className="p-6 space-y-4">
          <h2 className="text-lg font-bold font-display text-foreground">Scheduled &amp; requested interviews</h2>
          {interviews.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Clock className="w-8 h-8 text-muted-foreground mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-foreground">No interview requests yet</p>
              <p className="text-xs text-muted-foreground">Schedule an interview from Talent Search, a candidate profile, or task submissions.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {interviews.map((iv) => (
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
                        {iv.status}
                      </Badge>
                      {getDeliveryBadge(iv.confirmationEmailDelivery || iv.inviteEmailDelivery)}
                    </div>
                    {iv.slotId ? (
                      <p className="text-xs font-mono text-foreground flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-verified" aria-hidden="true" />
                        <span>
                          {new Date(iv.slotId.startTime).toLocaleString()} – {new Date(iv.slotId.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </p>
                    ) : (
                      <p className="text-xs text-muted-foreground">Awaiting candidate slot selection</p>
                    )}
                    {iv.taskId?.title && (
                      <p className="text-xs text-muted-foreground">Challenge: {iv.taskId.title}</p>
                    )}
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
              ))}
            </div>
          )}
        </Card>
      ) : (
        <Card className="p-6 overflow-hidden space-y-4">
          <h2 className="text-lg font-bold font-display text-foreground">Assessment invite tracking</h2>
          {invites.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Mail className="w-8 h-8 text-muted-foreground mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-foreground">No assessment invites sent yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground font-mono">
                    <th className="pb-3 px-3 font-medium">Candidate</th>
                    <th className="pb-3 px-3 font-medium">Challenge</th>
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
                      <td className="py-3.5 px-3 text-foreground">{inv.taskId?.title || 'Challenge'}</td>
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
        open={inviteModalOpen}
        onClose={() => setInviteModalOpen(false)}
        onSent={loadAll}
      />
    </div>
  );
};

export default SchedulingWorkspace;

