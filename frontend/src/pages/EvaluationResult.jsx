import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { submissionService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ScheduleInterviewModal, SendAssessmentInviteModal } from '../components/SchedulingInviteModals';
import {
  AnimatedProgressBar,
  HeadlineWipe,
  ScoreCountUp,
  TiltCard,
} from '../components/MotionPrimitives';
import { getScoreBand, RUBRIC_DIMENSIONS } from '../lib/scoreBands';
import {
  CheckCircle2,
  XCircle,
  Copy,
  Share2,
  Download,
  ArrowLeft,
  AlertCircle,
  Calendar,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const EvaluationResult = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [interviewOpen, setInterviewOpen] = useState(false);
  const [assessmentOpen, setAssessmentOpen] = useState(false);
  const reportRef = useRef(null);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        setLoading(true);
        const data = await submissionService.getSubmission(id);
        setSubmission(data);
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!reduced && data.status === 'evaluated' && data.evaluationResult?.overallScore >= 85) {
          confetti({
            particleCount: 65,
            spread: 65,
            origin: { y: 0.6 },
          });
        }
      } catch {
        toast.error('Failed to load evaluation report');
      } finally {
        setLoading(false);
      }
    };
    fetchResult();
  }, [id]);

  const copyResumeBullet = () => {
    if (!submission?.evaluationResult?.resumeBullet) return;
    navigator.clipboard.writeText(submission.evaluationResult.resumeBullet);
    setCopied(true);
    toast.success('Resume bullet copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const shareVerificationLink = () => {
    const url = `${window.location.origin}/verify/${submission?._id}`;
    navigator.clipboard.writeText(url);
    toast.success('Public verification URL copied');
  };

  const downloadPdfReport = async () => {
    if (!reportRef.current) return;
    try {
      setGeneratingPdf(true);
      toast.info('Generating PDF scorecard…');
      const isDark = document.documentElement.classList.contains('dark');
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: isDark ? '#151C24' : '#FFFFFF',
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 210;
      const pageHeight = 295;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(`WorkMark-Scorecard-${submission._id.slice(-6)}.pdf`);
      toast.success('PDF scorecard downloaded');
    } catch {
      toast.error('Failed to generate PDF');
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" aria-busy="true">
        <div className="h-10 w-48 bg-muted rounded animate-pulse" />
        <div className="h-96 bg-surface border border-border rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!submission || !submission.evaluationResult) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto" aria-hidden="true" />
        <h1 className="text-2xl font-bold font-display text-foreground">Evaluation not available</h1>
        <p className="text-sm text-muted-foreground">
          This submission is still queued, actively evaluating, or encountered an error.
        </p>
        <Link to="/dashboard" className="inline-block">
          <Button variant="outline">Return to dashboard</Button>
        </Link>
      </div>
    );
  }

  const evalResult = submission.evaluationResult;
  const task = submission.taskId;
  const overallBand = getScoreBand(evalResult.overallScore);
  const skillEntries = evalResult.skillBreakdown
    ? Object.entries(
        evalResult.skillBreakdown instanceof Map
          ? Object.fromEntries(evalResult.skillBreakdown)
          : evalResult.skillBreakdown
      )
    : [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 min-h-[44px] text-xs font-mono text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          {(user?.role === 'evaluator' || user?.role === 'admin') && submission.studentId && (
            <>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setInterviewOpen(true)}
                icon={<Calendar className="w-3.5 h-3.5" />}
              >
                Invite to interview
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setAssessmentOpen(true)}
                icon={<Send className="w-3.5 h-3.5" />}
              >
                Send assessment invite
              </Button>
            </>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={shareVerificationLink}
            icon={<Share2 className="w-3.5 h-3.5" />}
          >
            Copy verification link
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={generatingPdf}
            loading={generatingPdf}
            onClick={downloadPdfReport}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            {generatingPdf ? 'Generating PDF…' : 'Export PDF report'}
          </Button>
        </div>
      </div>

      {/* Report Container */}
      <div
        ref={reportRef}
        className="space-y-8 p-6 sm:p-10 rounded-xl bg-surface border border-border shadow-elevated"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-border">
          <div className="space-y-2">
            <span className="text-xs font-mono text-muted-foreground block">
              Record #{submission._id.slice(-8)}
            </span>
            <HeadlineWipe as="h1" className="text-3xl sm:text-4xl font-bold font-display text-foreground">
              {task?.title || 'Evaluated Challenge'}
            </HeadlineWipe>
            <p className="text-sm text-muted-foreground">
              Candidate: <strong className="text-foreground">{submission.studentId?.name || 'Candidate'}</strong>
              {' · '}Verified {new Date(evalResult.verifiedAt || submission.evaluatedAt).toLocaleDateString()}
            </p>
          </div>

          <TiltCard maxTilt={3.0} className="shrink-0">
            <div className="p-4 rounded-xl bg-surface-secondary border border-border flex items-center gap-4">
              <div className="text-right">
                <span className="text-xs font-mono text-muted-foreground block">Composite score</span>
                <span className="text-4xl font-bold font-mono tabular-nums text-foreground">
                  <ScoreCountUp value={evalResult.overallScore} />
                </span>
                <span className="text-xs font-mono text-muted-foreground"> / 100</span>
              </div>
            </div>
          </TiltCard>
        </div>

        {/* Resume bullet */}
        <Card className="p-5 bg-surface-secondary space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-accent-text">
              Verified factual resume statement
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={copyResumeBullet}
              icon={<Copy className="w-3.5 h-3.5" />}
            >
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <p className="text-base text-foreground font-serif leading-relaxed">
            “{evalResult.resumeBullet}”
          </p>
        </Card>

        {/* 7-Dimension Rubric Scores */}
        {evalResult.rubricScores && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold font-display text-foreground">
              7-Dimension Rubric Breakdown
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {RUBRIC_DIMENSIONS.map((dim, idx) => {
                const rawScore = evalResult.rubricScores[dim.key] ?? 0;
                const band = getScoreBand(rawScore);
                return (
                  <div
                    key={dim.key}
                    className="p-3.5 rounded-lg bg-surface-secondary border border-border space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-foreground inline-flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: dim.colorVar }}
                          aria-hidden="true"
                        />
                        <span>
                          {dim.label}
                        </span>
                      </span>
                      <span className={`font-mono font-bold tabular-nums ${band.textClass}`}>
                        <ScoreCountUp value={rawScore} suffix="/100" /> · {band.label}
                      </span>
                    </div>
                    <AnimatedProgressBar
                      value={rawScore}
                      barClassName={band.barClass}
                      trackClassName="bg-surface border border-border/50"
                      delay={idx * 0.04}
                      className="h-2 w-full rounded-full overflow-hidden"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Skill Breakdown */}
        {skillEntries.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold font-display text-foreground">Skill proficiency</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {skillEntries.map(([skill, score], idx) => {
                const band = getScoreBand(score);
                return (
                  <div key={idx} className="p-4 rounded-lg bg-surface-secondary border border-border space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-foreground font-semibold">{skill}</span>
                      <span className={`font-bold tabular-nums ${band.textClass}`}>
                        {score}/100
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-surface rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${band.barClass}`}
                        style={{ width: `${Math.min(100, Math.max(0, Number(score) || 0))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Strengths & Weaknesses */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 rounded-xl bg-surface-secondary border border-border space-y-3">
            <h3 className="text-sm font-bold font-display text-verified flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              Observed strengths
            </h3>
            <ul className="space-y-2 text-sm text-foreground">
              {(evalResult.strengths || []).map((s, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-verified font-mono shrink-0" aria-hidden="true">+</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-5 rounded-xl bg-surface-secondary border border-border space-y-3">
            <h3 className="text-sm font-bold font-display text-[#854D0E] dark:text-[#FBBF24] flex items-center gap-2">
              <XCircle className="w-4 h-4" aria-hidden="true" />
              Areas for improvement
            </h3>
            <ul className="space-y-2 text-sm text-foreground">
              {(evalResult.weaknesses || []).map((w, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-[#854D0E] dark:text-[#FBBF24] font-mono shrink-0" aria-hidden="true">!</span>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Audit Footer */}
        <div className="pt-5 border-t border-border flex flex-wrap items-center justify-between text-xs font-mono text-muted-foreground gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              Plagiarism risk:{' '}
              <strong className="text-foreground uppercase">{evalResult.plagiarismRisk || 'low'}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Provider:{' '}
              <strong className="text-foreground uppercase">
                {evalResult.evaluationProvider || 'azure'}
              </strong>{' '}
              ({evalResult.aiModel || 'gpt-4o'})
            </span>
          </div>
          <span>WorkMark Audit Record</span>
        </div>
      </div>

      {(user?.role === 'evaluator' || user?.role === 'admin') && submission.studentId && (
        <>
          <ScheduleInterviewModal
            open={interviewOpen}
            onClose={() => setInterviewOpen(false)}
            candidate={submission.studentId}
            taskId={task?._id}
            taskTitle={task?.title}
            submissionId={submission._id}
          />
          <SendAssessmentInviteModal
            open={assessmentOpen}
            onClose={() => setAssessmentOpen(false)}
            defaultEmail={submission.studentId.email || ''}
            defaultName={submission.studentId.name || ''}
          />
        </>
      )}
    </div>
  );
};

export default EvaluationResult;
