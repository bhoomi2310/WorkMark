import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { submissionService, authService, schedulingService, profileService, inviteService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import CategoryScoreDonut from '../components/CategoryScoreDonut';
import ConnectedProfilesSection from '../components/ConnectedProfilesSection';
import {
  AnimatedProgressBar,
  ChartDrawIn,
  HeadlineWipe,
  ScoreCountUp,
  TiltCard,
} from '../components/MotionPrimitives';
import { getScoreBand, RUBRIC_DIMENSIONS } from '../lib/scoreBands';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';
import {
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  RotateCw,
  FileCode,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Send,
} from 'lucide-react';
import { Github } from '../components/ui/GithubIcon';
import { toast } from 'sonner';

const StudentDashboard = () => {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [submissions, setSubmissions] = useState([]);
  const [userData, setUserData] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [receivedInvites, setReceivedInvites] = useState([]);
  const [profileBundle, setProfileBundle] = useState({
    platforms: [],
    connectedProfiles: [],
    categoryScore: null,
  });
  const [slotPickerInterviewId, setSlotPickerInterviewId] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingSlotId, setBookingSlotId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setError('');
      const [submissionsData, userProfile, interviewList, profilesData, myInvitesData] = await Promise.all([
        submissionService.getMySubmissions(),
        authService.getMe(),
        schedulingService.getInterviews().catch(() => []),
        profileService.getMyProfiles().catch(() => null),
        inviteService.getMyInvites().catch(() => ({ invites: [] })),
      ]);
      setSubmissions(Array.isArray(submissionsData) ? submissionsData : []);
      setUserData(userProfile);
      setInterviews(Array.isArray(interviewList) ? interviewList : []);
      setReceivedInvites(Array.isArray(myInvitesData?.invites) ? myInvitesData.invites : []);
      if (profilesData) {
        setProfileBundle({
          platforms: profilesData.platforms || [],
          connectedProfiles: profilesData.connectedProfiles || [],
          categoryScore: profilesData.categoryScore || null,
        });
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load student dashboard';
      if (!silent) {
        setError(msg);
        toast.error(msg);
      }
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const activeStatusKey = submissions.map((s) => `${s._id}:${s.status}`).join(',');

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const hasActiveEvaluation = submissions.some(
      (s) => s.status === 'pending' || s.status === 'evaluating'
    );
    if (!hasActiveEvaluation) return undefined;

    const interval = setInterval(() => {
      fetchData(true);
    }, 4000);
    return () => clearInterval(interval);
  }, [activeStatusKey, fetchData, submissions]);

  const hasFailedProfileSync = profileBundle.connectedProfiles.some((profile) => Boolean(profile.lastSyncError));

  useEffect(() => {
    if (!hasFailedProfileSync) return undefined;

    const interval = setInterval(() => {
      if (!document.hidden) fetchData(true);
    }, 60_000);
    return () => clearInterval(interval);
  }, [fetchData, hasFailedProfileSync]);

  const handleOpenSlotPicker = async (interviewId) => {
    if (slotPickerInterviewId === interviewId) {
      setSlotPickerInterviewId(null);
      return;
    }
    try {
      setSlotPickerInterviewId(interviewId);
      setLoadingSlots(true);
      const data = await schedulingService.getAvailableSlotsForInterview(interviewId);
      setAvailableSlots(data.slots || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load open interview times');
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleBookSlot = async (interviewId, slotId) => {
    try {
      setBookingSlotId(slotId);
      const res = await schedulingService.bookInterviewSlot(interviewId, slotId);
      setSlotPickerInterviewId(null);
      if (res.emailDelivery?.candidate?.status === 'sent') {
        toast.success('Interview time booked and confirmation emailed');
      } else {
        toast.success('Interview time booked');
      }
      await fetchData(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to book slot');
    } finally {
      setBookingSlotId(null);
    }
  };

  const handleRetry = async (submissionId) => {
    try {
      toast.info('Re-queuing submission for evaluation…');
      await submissionService.retryEvaluation(submissionId);
      toast.success('Evaluation re-queued');
      fetchData(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to retry evaluation');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true">
        <div className="h-16 w-72 bg-muted rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-96 bg-surface border border-border rounded-xl animate-pulse" />
          <div className="lg:col-span-4 h-96 bg-surface border border-border rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  // Aggregate real verified skills
  const skillAggregates = {};
  (userData?.verifiedSkills || []).forEach((vs) => {
    const skillName = vs.skill;
    if (!skillAggregates[skillName]) {
      skillAggregates[skillName] = { skill: skillName, scores: [] };
    }
    skillAggregates[skillName].scores.push(vs.score);
  });

  const radarData = Object.values(skillAggregates).map((sa) => ({
    skill: sa.skill,
    score: Math.round(sa.scores.reduce((a, b) => a + b, 0) / sa.scores.length),
    fullMark: 100,
    count: sa.scores.length,
  }));

  const evaluatedSubmissions = submissions.filter((s) => s.status === 'evaluated');
  const avgScore =
    evaluatedSubmissions.length > 0
      ? Math.round(
          evaluatedSubmissions.reduce(
            (sum, s) => sum + (s.evaluationResult?.overallScore || 0),
            0
          ) / evaluatedSubmissions.length
        )
      : null;

  const avgBand = getScoreBand(avgScore);
  const evaluatingSubmissions = submissions.filter(
    (s) => s.status === 'evaluating' || s.status === 'pending'
  );
  const failedSubmissions = submissions.filter((s) => s.status === 'failed');
  const latestEvaluated = evaluatedSubmissions.find((s) => s.evaluationResult) || null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-1">
          <p className="text-xs font-mono text-muted-foreground">
            {userData?.profile?.institution || 'Candidate Workspace'}
          </p>
          <HeadlineWipe as="h1" className="text-3xl sm:text-4xl font-bold font-display text-foreground">
            {user?.name}
          </HeadlineWipe>
          <p className="text-sm text-muted-foreground">
            Track code evaluations, verified skill scores, and shareable credentials.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setRefreshing(true);
              fetchData(true);
            }}
            icon={<RotateCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />}
          >
            {refreshing ? 'Refreshing…' : 'Refresh'}
          </Button>
          <Link to="/tasks">
            <Button variant="primary" size="sm" icon={<ArrowRight className="w-3.5 h-3.5" />}>
              Browse challenges
            </Button>
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-[#B42318]/10 border border-[#B42318]/30 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-sm text-[#B42318] dark:text-[#F87171]">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button size="sm" variant="outline" onClick={() => fetchData()}>
            Retry
          </Button>
        </div>
      )}

      {/* Live Queue Status Banner */}
      {evaluatingSubmissions.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="rounded-xl bg-accent-muted border border-accent/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-accent-text shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-foreground">
                Evaluation in progress ({evaluatingSubmissions.length} queued)
              </p>
              <p className="text-xs text-muted-foreground">
                Grading “{evaluatingSubmissions[0].taskId?.title || 'Submitted challenge'}” against the 7-dimension rubric. Auto-refreshing every 4s.
              </p>
            </div>
          </div>
          <Badge variant="accent">Live polling</Badge>
        </div>
      )}

      {/* Candidate Interview Requests & Schedule */}
      {interviews.length > 0 && (
        <Card className="p-6 space-y-4 border-l-4 border-l-accent">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-accent-text" aria-hidden="true" />
              <h2 className="font-bold font-display text-lg text-foreground">Interviews</h2>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              {interviews.filter((iv) => iv.status === 'requested').length} awaiting selection
            </span>
          </div>

          <div className="divide-y divide-border">
            {interviews.map((iv) => {
              const inlineProposed = (iv.proposedSlotIds || []).filter(
                (s) => s && s.status === 'open' && new Date(s.startTime) > new Date()
              );
              const usesLegacyPicker = iv.status === 'requested' && inlineProposed.length === 0;

              return (
                <div key={iv._id} className="py-3.5 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">
                          {iv.title || 'Interview'} with {iv.ownerId?.name || 'Hiring Reviewer'}
                        </span>
                        <Badge
                          variant={
                            iv.status === 'confirmed'
                              ? 'success'
                              : iv.status === 'requested'
                              ? 'warning'
                              : iv.status === 'cancelled'
                              ? 'danger'
                              : 'accent'
                          }
                        >
                          {iv.status === 'requested' ? 'Confirm time' : iv.status}
                        </Badge>
                      </div>
                      {iv.taskId?.title && (
                        <p className="text-xs text-muted-foreground">Challenge: {iv.taskId.title}</p>
                      )}
                      {iv.slotId && (
                        <p className="text-xs font-mono text-foreground">
                          {new Date(iv.slotId.startTime).toLocaleString()} –{' '}
                          {new Date(iv.slotId.endTime).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                      {iv.meetingLink && (
                        <a
                          href={iv.meetingLink}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-mono text-accent-text hover:underline"
                        >
                          <span>Join meeting link</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                      {iv.notes && <p className="text-xs text-muted-foreground">{iv.notes}</p>}
                    </div>

                    {usesLegacyPicker && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleOpenSlotPicker(iv._id)}
                        icon={<Calendar className="w-3.5 h-3.5" />}
                      >
                        {slotPickerInterviewId === iv._id ? 'Hide available times' : 'Choose a time'}
                      </Button>
                    )}
                  </div>

                  {iv.status === 'requested' && inlineProposed.length > 0 && (
                    <div className="p-3.5 rounded-lg bg-surface-secondary border border-border space-y-2.5">
                      <p className="text-xs font-semibold text-foreground">
                        {inlineProposed.length === 1
                          ? 'Proposed interview time'
                          : 'Pick one of the proposed times'}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {inlineProposed.map((slot) => (
                          <div
                            key={slot._id}
                            className="p-3 rounded-lg bg-surface border border-border flex items-center justify-between gap-2"
                          >
                            <span className="text-xs font-mono text-foreground">
                              {new Date(slot.startTime).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}{' '}
                              –{' '}
                              {new Date(slot.endTime).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            <Button
                              size="sm"
                              variant="primary"
                              loading={bookingSlotId === slot._id}
                              onClick={() => handleBookSlot(iv._id, slot._id)}
                            >
                              Confirm
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {usesLegacyPicker && slotPickerInterviewId === iv._id && (
                    <div className="p-4 rounded-lg bg-surface-secondary border border-border space-y-3">
                      <p className="text-xs font-semibold text-foreground">
                        Available open slots
                      </p>
                      {loadingSlots ? (
                        <div className="h-12 rounded bg-muted animate-pulse" />
                      ) : availableSlots.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          No open future times available right now. Check back shortly or contact the reviewer.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {availableSlots.map((slot) => (
                            <div
                              key={slot._id}
                              className="p-3 rounded-lg bg-surface border border-border flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <span className="text-xs font-semibold text-foreground block truncate">
                                  {slot.title}
                                </span>
                                <span className="text-[11px] font-mono text-muted-foreground block">
                                  {new Date(slot.startTime).toLocaleString([], {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                loading={bookingSlotId === slot._id}
                                onClick={() => handleBookSlot(iv._id, slot._id)}
                              >
                                Confirm
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Candidate Assessment Invites (External OAs & Direct Challenges) */}
      {receivedInvites.length > 0 && (
        <Card className="p-6 space-y-4 border-l-4 border-l-verified">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Send className="w-4 h-4 text-verified" aria-hidden="true" />
              <h2 className="font-bold font-display text-lg text-foreground">Assessment invites</h2>
            </div>
            <span className="text-xs font-mono text-muted-foreground">
              {receivedInvites.length} received
            </span>
          </div>

          <div className="divide-y divide-border">
            {receivedInvites.map((inv) => {
              const isExternal = inv.inviteType === 'external_oa' || Boolean(inv.externalUrl);
              const isExpired = inv.status === 'expired' || new Date(inv.expiresAt) <= new Date();
              return (
                <div key={inv._id} className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-foreground">
                        {inv.assessmentTitle || inv.taskId?.title || 'Online Assessment'}
                      </span>
                      {inv.assessmentPlatform && (
                        <Badge variant="accent">{inv.assessmentPlatform}</Badge>
                      )}
                      <Badge
                        variant={
                          inv.status === 'completed'
                            ? 'success'
                            : isExpired
                            ? 'danger'
                            : inv.status === 'started' || inv.status === 'opened'
                            ? 'info'
                            : 'warning'
                        }
                      >
                        {isExpired ? 'expired' : inv.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      From {inv.createdBy?.name || 'Hiring Reviewer'} · Expires{' '}
                      {new Date(inv.expiresAt).toLocaleDateString()}
                    </p>
                    {inv.note && <p className="text-xs text-muted-foreground">{inv.note}</p>}
                  </div>

                  {!isExpired && (
                    <div className="shrink-0">
                      {isExternal && inv.externalUrl ? (
                        <Button
                          size="sm"
                          variant="primary"
                          icon={<ExternalLink className="w-3.5 h-3.5" />}
                          onClick={async () => {
                            try {
                              await inviteService.launchMyInvite(inv._id);
                              fetchData(true);
                            } catch {
                              // non-blocking
                            }
                            window.open(inv.externalUrl, '_blank', 'noopener,noreferrer');
                          }}
                        >
                          Open {inv.assessmentPlatform || 'Assessment'}
                        </Button>
                      ) : inv.taskId?._id ? (
                        <Link to={`/tasks/${inv.taskId._id}/submit`}>
                          <Button size="sm" variant="primary" icon={<ArrowRight className="w-3.5 h-3.5" />}>
                            Open challenge
                          </Button>
                        </Link>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Real Computed Summary Strip */}
      <dl className="rounded-xl border border-border bg-border grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden">
        <div className="bg-surface p-5 space-y-1 min-w-0">
          <dt className="text-xs font-medium text-muted-foreground">Average verified score</dt>
          <dd className="flex flex-wrap items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-foreground">
              {avgScore !== null ? <ScoreCountUp value={avgScore} /> : '—'}
            </span>
            {avgScore !== null && (
              <Badge variant={avgBand.badgeVariant}>
                {avgBand.label} ({avgBand.code})
              </Badge>
            )}
          </dd>
        </div>

        <div className="bg-surface p-5 space-y-1 min-w-0">
          <dt className="text-xs font-medium text-muted-foreground">Verified completions</dt>
          <dd className="flex flex-wrap items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-foreground">
              <ScoreCountUp value={evaluatedSubmissions.length} />
            </span>
            <span className="text-xs text-muted-foreground">
              of {submissions.length} submitted
            </span>
          </dd>
        </div>

        <div className="bg-surface p-5 space-y-1 min-w-0">
          <dt className="text-xs font-medium text-muted-foreground">Verified skill pins</dt>
          <dd className="flex flex-wrap items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-foreground">
              <ScoreCountUp value={userData?.verifiedSkills?.length || 0} />
            </span>
            <span className="text-xs text-muted-foreground">
              across {radarData.length} skills
            </span>
          </dd>
        </div>

        <div className="bg-surface p-5 space-y-1 min-w-0">
          <dt className="text-xs font-medium text-muted-foreground">Queue attention</dt>
          <dd className="flex flex-wrap items-baseline gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-foreground">
              <ScoreCountUp value={failedSubmissions.length} />
            </span>
            <span className="text-xs text-muted-foreground">
              {failedSubmissions.length === 1 ? 'failed job' : 'failed jobs'}
            </span>
          </dd>
        </div>
      </dl>

      {/* Asymmetric Main Workspace: 8 cols Ledger + Brief Scorecard + 4 cols Skill Profile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Submission Ledger */}
          <Card className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border">
              <div>
                <h2 className="font-bold font-display text-xl text-foreground">
                  Submission ledger
                </h2>
                <p className="text-xs text-muted-foreground">
                  Each evaluated submission generates a scorecard, resume bullet, and public proof link.
                </p>
              </div>
              <Link to="/tasks">
                <Button size="sm" variant="outline">
                  New submission
                </Button>
              </Link>
            </div>

            {submissions.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <FileCode className="w-10 h-10 text-muted-foreground mx-auto" aria-hidden="true" />
                <h3 className="text-base font-bold font-display text-foreground">
                  No submissions yet
                </h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Pick a coding challenge from the directory, submit a GitHub repository or source archive, and track its live evaluation here.
                </p>
                <div className="pt-2">
                  <Link to="/tasks">
                    <Button size="sm" variant="primary">
                      Explore challenges
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {submissions.map((sub) => {
                  const isEvaluated = sub.status === 'evaluated';
                  const isEvaluating = sub.status === 'evaluating' || sub.status === 'pending';
                  const isFailed = sub.status === 'failed';
                  const score = sub.evaluationResult?.overallScore;
                  const band = getScoreBand(score);

                  return (
                    <div
                      key={sub._id}
                      className="py-4 first:pt-0 last:pb-0 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold font-display text-foreground text-base">
                            {sub.taskId?.title || 'Challenge Task'}
                          </h3>
                          {isEvaluated && (
                            <Badge variant={band.badgeVariant}>
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              <span>
                                {band.label} (<ScoreCountUp value={score} suffix="/100" />)
                              </span>
                            </Badge>
                          )}
                          {isEvaluating && (
                            <Badge variant="warning">
                              <Clock className="w-3 h-3" aria-hidden="true" />
                              <span>{sub.status === 'pending' ? 'Queued' : 'Evaluating'}</span>
                            </Badge>
                          )}
                          {isFailed && (
                            <Badge variant="danger">
                              <AlertCircle className="w-3 h-3" aria-hidden="true" />
                              <span>Evaluation failed</span>
                            </Badge>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-mono">
                          <span>{new Date(sub.submittedAt).toLocaleDateString()}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 min-w-0 truncate max-w-xs sm:max-w-md">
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
                        </div>

                        {sub.evaluationResult?.resumeBullet && (
                          <p className="text-xs text-muted-foreground italic pl-3 border-l-2 border-accent mt-2 max-w-2xl">
                            “{sub.evaluationResult.resumeBullet}”
                          </p>
                        )}

                        {isFailed && sub.lastError && (
                          <p className="text-xs text-[#B42318] dark:text-[#F87171] font-mono">
                            {sub.lastError}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isEvaluated && (
                          <Link to={`/evaluation/${sub._id}`}>
                            <Button size="sm" variant="outline" icon={<ExternalLink className="w-3.5 h-3.5" />}>
                              View scorecard
                            </Button>
                          </Link>
                        )}

                        {isFailed && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleRetry(sub._id)}
                            icon={<RotateCw className="w-3.5 h-3.5" />}
                          >
                            Retry evaluation
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Brief Latest Scorecard Preview */}
          {latestEvaluated && (() => {
            const evalRes = latestEvaluated.evaluationResult;
            const latestBand = getScoreBand(evalRes.overallScore);
            const rubricScores = evalRes.rubricScores || {};
            const strengths = (evalRes.strengths || []).slice(0, 2);

            return (
              <Card className="p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
                  <div className="space-y-1 min-w-0">
                    <span className="text-[11px] font-mono font-semibold text-accent-text uppercase tracking-wider block">
                      Latest scorecard snapshot
                    </span>
                    <h2 className="font-bold font-display text-lg text-foreground truncate">
                      {latestEvaluated.taskId?.title || 'Evaluated Challenge'}
                    </h2>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span className={`text-2xl font-bold font-mono tabular-nums ${latestBand.textClass}`}>
                        <ScoreCountUp value={evalRes.overallScore} suffix="/100" />
                      </span>
                    </div>
                    <Badge variant={latestBand.badgeVariant}>
                      {latestBand.label} ({latestBand.code})
                    </Badge>
                  </div>
                </div>

                {evalRes.rubricScores && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {RUBRIC_DIMENSIONS.map((dim, idx) => {
                      const val = rubricScores[dim.key];
                      if (val === undefined || val === null) return null;
                      return (
                        <div key={dim.key} className="p-3 rounded-lg bg-surface-secondary/70 border border-border/80 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-foreground inline-flex items-center gap-2 min-w-0">
                              <span
                                className="w-2 h-2 rounded-sm shrink-0"
                                style={{ backgroundColor: dim.colorVar }}
                                aria-hidden="true"
                              />
                              <span className="truncate">{dim.label}</span>
                            </span>
                            <span className="font-mono font-bold tabular-nums text-foreground shrink-0">
                              <ScoreCountUp value={val} suffix="/100" />
                            </span>
                          </div>
                          <AnimatedProgressBar
                            value={val}
                            color={dim.colorVar}
                            trackClassName="bg-surface"
                            delay={idx * 0.03}
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {strengths.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-xs font-semibold text-verified block">Key verified strengths</span>
                    <ul className="space-y-1 text-xs text-muted-foreground">
                      {strengths.map((st, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-verified shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{st}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2.5">
                  <Link to={`/verify/${latestEvaluated._id}`} className="text-xs font-mono text-accent-text hover:underline inline-flex items-center gap-1">
                    <span>Public verification proof</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </Link>
                  <Link to={`/evaluation/${latestEvaluated._id}`}>
                    <Button size="sm" variant="outline" icon={<ArrowRight className="w-3.5 h-3.5" />}>
                      Open full scorecard
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })()}
        </div>

        {/* Right Rail: Skill Radar + Accessible Table Fallback + Credential Pins */}
        <div className="lg:col-span-4 space-y-6">
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h2 className="font-bold font-display text-lg text-foreground">
                  Verified skill profile
                </h2>
                <p className="text-xs text-muted-foreground">
                  Aggregated across completed evaluations
                </p>
              </div>
              <ShieldCheck className="w-5 h-5 text-verified shrink-0" aria-hidden="true" />
            </div>

            {radarData.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <Award className="w-8 h-8 text-muted-foreground mx-auto" aria-hidden="true" />
                <p className="text-sm font-medium text-foreground">No verified skills yet</p>
                <p className="text-xs text-muted-foreground">
                  Complete your first challenge to populate your skill radar and credential pins.
                </p>
              </div>
            ) : (
              <>
                {radarData.length >= 3 && (
                  <ChartDrawIn className="h-[240px] w-full" aria-label="Verified skill radar chart">
                    {({ isInView }) =>
                      isInView ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
                            <PolarGrid stroke="var(--border)" />
                            <PolarAngleAxis
                              dataKey="skill"
                              tick={{
                                fill: 'var(--muted-foreground)',
                                fontSize: 11,
                                fontFamily: 'JetBrains Mono',
                              }}
                            />
                            <PolarRadiusAxis
                              angle={30}
                              domain={[0, 100]}
                              stroke="var(--border)"
                              tick={{ fill: 'var(--muted-foreground)', fontSize: 9 }}
                            />
                            <Radar
                              name="Average Score"
                              dataKey="score"
                              stroke="var(--accent-text)"
                              fill="var(--accent)"
                              fillOpacity={0.22}
                              isAnimationActive={!prefersReducedMotion}
                            />
                            <RechartsTooltip
                              contentStyle={{
                                backgroundColor: 'var(--surface)',
                                borderColor: 'var(--border)',
                                color: 'var(--foreground)',
                                borderRadius: '8px',
                                fontFamily: 'JetBrains Mono',
                                fontSize: '12px',
                              }}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full w-full rounded-lg bg-surface-secondary/50" />
                      )
                    }
                  </ChartDrawIn>
                )}

                {/* Accessible Horizontal Score Breakdown */}
                <ul className="divide-y divide-border/70">
                  {radarData.map((row, idx) => {
                    const band = getScoreBand(row.score);
                    return (
                      <li key={row.skill} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-foreground truncate">{row.skill}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className={`font-mono text-[11px] font-semibold ${band.textClass}`}>
                              {band.label}
                            </span>
                            <span className="font-mono tabular-nums font-bold text-foreground">
                              <ScoreCountUp value={row.score} suffix="/100" />
                            </span>
                          </div>
                        </div>
                        <AnimatedProgressBar
                          value={row.score}
                          delay={idx * 0.04}
                        />
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </Card>

          {(userData?.verifiedSkills?.length || 0) > 0 && (
            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-bold font-display text-foreground">
                Verified credential pins ({userData.verifiedSkills.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {userData.verifiedSkills.map((vs, idx) => {
                  const band = getScoreBand(vs.score);
                  return (
                    <Badge key={idx} variant={band.badgeVariant}>
                      <Award className="w-3 h-3" aria-hidden="true" />
                      <span>{vs.skill}</span>
                      <span className="font-mono tabular-nums font-bold">
                        <ScoreCountUp value={vs.score} />
                      </span>
                    </Badge>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Multi-Platform Category Breakdown & Connected Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <TiltCard maxTilt={2.0} className="lg:col-span-6">
          <CategoryScoreDonut
            categoryScore={profileBundle.categoryScore}
          />
        </TiltCard>
        <div className="lg:col-span-6">
          <ConnectedProfilesSection
            platforms={profileBundle.platforms}
            connectedProfiles={profileBundle.connectedProfiles}
            onUpdated={() => fetchData(true)}
          />
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
