import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { submissionService } from '../services/api';
import Logo from '../components/Logo';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { HeadlineWipe, ScoreCountUp, TiltCard } from '../components/MotionPrimitives';
import { getScoreBand, RUBRIC_DIMENSIONS } from '../lib/scoreBands';
import { Printer, ArrowRight, CheckCircle2 } from 'lucide-react';

const PublicVerify = () => {
  const { id } = useParams();
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProof = async () => {
      try {
        setLoading(true);
        const data = await submissionService.getPublicVerification(id);
        setSubmission(data);
      } catch {
        setError('Verification record not found or evaluation has not completed yet.');
      } finally {
        setLoading(false);
      }
    };
    fetchProof();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 space-y-4" aria-busy="true">
        <div className="h-10 w-64 bg-muted rounded animate-pulse" />
        <div className="h-[480px] bg-surface border border-border rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
        <h1 className="text-2xl font-bold font-display text-foreground">Verification record not found</h1>
        <p className="text-sm text-muted-foreground">{error}</p>
        <Link to="/" className="inline-block">
          <Button variant="outline">Return to WorkMark</Button>
        </Link>
      </div>
    );
  }

  const evalResult = submission.evaluationResult || {};
  const band = getScoreBand(evalResult.overallScore);
  const skillEntries = evalResult.skillBreakdown
    ? Object.entries(
        evalResult.skillBreakdown instanceof Map
          ? Object.fromEntries(evalResult.skillBreakdown)
          : evalResult.skillBreakdown
      )
    : [];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Print/utility bar */}
      <div className="flex items-center justify-between gap-4 no-print">
        <Logo className="w-7 h-7" showText={true} />
        <Button
          variant="outline"
          size="sm"
          onClick={() => window.print()}
          icon={<Printer className="w-3.5 h-3.5" />}
        >
          Print certificate
        </Button>
      </div>

      {/* Archival Credential Certificate */}
      <TiltCard maxTilt={1.8}>
        <article
          aria-label="Verified WorkMark Credential Certificate"
          className="rounded-xl bg-surface border-2 border-foreground/20 p-2 shadow-elevated"
        >
          <div className="rounded-lg border border-border p-6 sm:p-10 space-y-8">
            {/* Certificate Masthead */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-border">
              <div className="space-y-2">
                <HeadlineWipe as="h1" className="font-serif font-bold text-3xl sm:text-4xl text-foreground leading-tight">
                  {submission.taskId?.title || 'Verified Engineering Assessment'}
                </HeadlineWipe>
                <p className="text-sm text-muted-foreground">
                  Issued to{' '}
                  <strong className="text-foreground font-semibold">
                    {submission.studentId?.name}
                  </strong>
                  {submission.studentId?.profile?.institution
                    ? ` · ${submission.studentId.profile.institution}`
                    : ''}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-surface-secondary border border-border text-right shrink-0 space-y-1">
                <span className="text-xs font-mono text-muted-foreground block">Composite score</span>
                <div className="font-mono text-4xl font-bold tabular-nums text-foreground">
                  <ScoreCountUp value={evalResult.overallScore} />
                  <span className="text-sm font-normal text-muted-foreground"> / 100</span>
                </div>
                <Badge variant={band.badgeVariant}>
                  {band.label} ({band.code})
                </Badge>
              </div>
            </div>

          {/* Factual Resume Citation */}
          {evalResult.resumeBullet && (
            <blockquote className="p-5 rounded-lg bg-surface-secondary border-l-4 border-accent font-serif text-base sm:text-lg text-foreground leading-relaxed">
              “{evalResult.resumeBullet}”
            </blockquote>
          )}

          {/* Rubric Scores */}
          {evalResult.rubricScores && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold font-display text-foreground">
                Rubric Assessment Summary
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {RUBRIC_DIMENSIONS.map((dim) => {
                  const score = evalResult.rubricScores[dim.key];
                  if (score === undefined) return null;
                  const dimBand = getScoreBand(score);
                  return (
                    <div
                      key={dim.key}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-surface-secondary border border-border text-xs"
                    >
                      <span className="text-foreground font-medium inline-flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: dim.colorVar }}
                          aria-hidden="true"
                        />
                        <span>{dim.label}</span>
                      </span>
                      <span className={`font-mono font-bold tabular-nums ${dimBand.textClass}`}>
                        <ScoreCountUp value={score} suffix="/100" /> ({dimBand.label})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Verified Skills */}
          {skillEntries.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold font-display text-foreground">Verified Skills</h2>
              <div className="flex flex-wrap gap-2">
                {skillEntries.map(([skill, score], idx) => {
                  const skBand = getScoreBand(score);
                  return (
                    <Badge key={idx} variant={skBand.badgeVariant}>
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      <span>{skill}</span>
                      <span className="font-mono tabular-nums font-bold">
                        <ScoreCountUp value={score} suffix="%" />
                      </span>
                    </Badge>
                  );
                })}
              </div>
            </div>
          )}

          {/* Provenance & Metadata */}
          <dl className="pt-6 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs font-mono text-muted-foreground">
            <div>
              <dt>Certificate ID</dt>
              <dd className="text-foreground mt-0.5 break-all">{submission._id}</dd>
            </div>
            <div>
              <dt>Evaluation Provider</dt>
              <dd className="text-foreground mt-0.5 uppercase">
                {evalResult.evaluationProvider || 'azure'} · {evalResult.aiModel || 'gpt-4o'}
              </dd>
            </div>
            <div>
              <dt>Issued Date</dt>
              <dd className="text-foreground mt-0.5">
                {new Date(submission.evaluatedAt || submission.createdAt).toLocaleDateString()}
              </dd>
            </div>
          </dl>
        </div>
      </article>
      </TiltCard>

      <div className="text-center pt-2 no-print">
        <Link to="/register" className="inline-block">
          <Button variant="ghost" size="sm" icon={<ArrowRight className="w-3.5 h-3.5" />}>
            Earn your own verified code credential
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default PublicVerify;
