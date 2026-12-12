import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { recruiterService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import CategoryScoreDonut from '../components/CategoryScoreDonut';
import ConnectedProfilesSection from '../components/ConnectedProfilesSection';
import { ScheduleInterviewModal, SendAssessmentInviteModal } from '../components/SchedulingInviteModals';
import { HeadlineWipe, ScoreCountUp, TiltCard } from '../components/MotionPrimitives';
import { getScoreBand } from '../lib/scoreBands';
import { ArrowLeft, Mail, Download, Calendar, Send } from 'lucide-react';
import { toast } from 'sonner';

const StudentProfile = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [interviewOpen, setInterviewOpen] = useState(false);
  const [assessmentOpen, setAssessmentOpen] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const data = await recruiterService.getStudentProfile(id);
        setProfile(data);
      } catch {
        toast.error('Failed to load candidate profile');
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [id]);

  const downloadCandidateSummary = async () => {
    try {
      const summary = await recruiterService.getStudentSummary(id);
      const blob = new Blob([JSON.stringify(summary, null, 2)], {
        type: 'application/json',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `workmark-${id}-summary.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Downloaded candidate summary JSON');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to download candidate summary');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true">
        <div className="h-10 w-44 bg-muted rounded animate-pulse" />
        <div className="h-64 bg-surface border border-border rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
        <h1 className="text-2xl font-bold font-display text-foreground">Candidate not found</h1>
        <Link to="/recruiter/search" className="inline-block">
          <Button variant="outline">Back to Talent Search</Button>
        </Link>
      </div>
    );
  }

  const { student, verifications, skillStatistics, categoryScore, connectedProfiles } = profile;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      <Link
        to="/recruiter/search"
        className="inline-flex items-center gap-2 min-h-[44px] text-xs font-mono text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Talent Search</span>
      </Link>

      <Card className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-border">
          <div className="space-y-2">
            <span className="text-xs font-mono text-muted-foreground block">
              {student.profile?.institution || 'Independent candidate'}
            </span>
            <HeadlineWipe as="h1" className="text-3xl sm:text-4xl font-bold font-display text-foreground">
              {student.name}
            </HeadlineWipe>
            <p className="text-xs font-mono text-muted-foreground flex items-center gap-2">
              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{student.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(user?.role === 'evaluator' || user?.role === 'admin') && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setInterviewOpen(true)}
                  icon={<Calendar className="w-3.5 h-3.5" />}
                >
                  Invite to interview
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setAssessmentOpen(true)}
                  icon={<Send className="w-3.5 h-3.5" />}
                >
                  Send assessment invite
                </Button>
              </>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={downloadCandidateSummary}
              icon={<Download className="w-3.5 h-3.5" />}
            >
              Export JSON summary
            </Button>
          </div>
        </div>

        {student.profile?.bio && (
          <p className="text-sm text-muted-foreground leading-relaxed max-w-[75ch]">
            {student.profile.bio}
          </p>
        )}

        <div className="space-y-3 pt-1">
          <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            Verified skill benchmarks
          </h2>
          {(!skillStatistics || skillStatistics.length === 0) ? (
            <p className="text-sm text-muted-foreground">No skill statistics recorded yet.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {skillStatistics.map((s, idx) => {
                const avg = Math.round(s.averageScore);
                const band = getScoreBand(avg);
                return (
                  <div
                    key={idx}
                    className="p-3.5 rounded-lg bg-surface-secondary border border-border space-y-1"
                  >
                    <span className="text-xs font-mono text-foreground font-semibold block">
                      {s.skill}
                    </span>
                    <span className={`text-2xl font-bold font-mono tabular-nums block ${band.textClass}`}>
                      <ScoreCountUp value={avg} suffix="%" />
                    </span>
                    <span className="text-[11px] font-mono text-muted-foreground block">
                      {band.label} · {s.verificationCount} task(s)
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* Category Score Donut & Connected Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <TiltCard maxTilt={2.0} className="lg:col-span-6">
          <CategoryScoreDonut
            categoryScore={categoryScore}
            title="Category Breakdown & Cumulative Score"
          />
        </TiltCard>
        <div className="lg:col-span-6">
          <ConnectedProfilesSection
            connectedProfiles={connectedProfiles || []}
            readOnly={true}
          />
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold font-display text-foreground">
          Verified task history ({verifications?.length || 0})
        </h2>
        {(!verifications || verifications.length === 0) ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            No completed evaluations recorded for this candidate yet.
          </Card>
        ) : (
          <div className="space-y-4">
            {verifications.map((v) => {
              const band = getScoreBand(v.overallScore);
              const canViewSubmissions = v.taskId?._id &&
                (user?.role === 'admin' || (user?.role === 'evaluator' && v.taskId.providerId === user._id));
              return (
                <Card key={v._id} className="p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="font-bold font-display text-lg text-foreground">
                        {v.taskId?.title || 'Challenge'}
                      </h3>
                      <span className="text-xs font-mono text-muted-foreground">
                        Verified {new Date(v.verifiedAt).toLocaleDateString()} · Provider:{' '}
                        {(v.evaluationProvider || 'azure').toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={band.badgeVariant}>
                        {band.label} (<ScoreCountUp value={v.overallScore} suffix="/100" />)
                      </Badge>
                    </div>
                  </div>

                  {canViewSubmissions && (
                    <Link
                      to={`/evaluator/tasks/${v.taskId._id}/submissions`}
                      className="inline-flex min-h-[44px] items-center text-sm font-medium text-accent-text hover:underline"
                    >
                      View challenge submissions
                    </Link>
                  )}

                  {v.resumeBullet && (
                    <blockquote className="p-3.5 rounded-lg bg-surface-secondary border-l-2 border-accent text-sm font-serif text-foreground">
                      “{v.resumeBullet}”
                    </blockquote>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1">
                      <span className="font-bold text-verified font-mono block">Strengths</span>
                      <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                        {v.strengths?.slice(0, 3).map((st, i) => (
                          <li key={i}>{st}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <span className="font-bold text-[#854D0E] dark:text-[#FBBF24] font-mono block">
                        Areas to improve
                      </span>
                      <ul className="list-disc list-inside text-muted-foreground space-y-0.5">
                        {v.weaknesses?.slice(0, 3).map((wk, i) => (
                          <li key={i}>{wk}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>


      {(user?.role === 'evaluator' || user?.role === 'admin') && (
        <>
          <ScheduleInterviewModal
            open={interviewOpen}
            onClose={() => setInterviewOpen(false)}
            candidate={student}
          />
          <SendAssessmentInviteModal
            open={assessmentOpen}
            onClose={() => setAssessmentOpen(false)}
            defaultEmail={student.email || ''}
            defaultName={student.name || ''}
          />
        </>
      )}
    </div>
  );
};

export default StudentProfile;
