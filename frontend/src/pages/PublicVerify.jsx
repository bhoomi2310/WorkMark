import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { submissionService } from '../services/api';
import Logo from '../components/Logo';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { 
  ShieldCheck, 
  Award, 
  CheckCircle2, 
  ExternalLink, 
  Sparkles,
  ArrowRight
} from 'lucide-react';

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
      } catch (err) {
        setError('Verification record not found or not yet evaluated.');
      } finally {
        setLoading(false);
      }
    };
    fetchProof();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 bg-background">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="font-mono text-xs text-muted-foreground">Authenticating SkillGuard Proof Token...</p>
      </div>
    );
  }

  if (error || !submission) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4 bg-background px-4 text-center">
        <h1 className="text-2xl font-bold font-display text-foreground">Proof Not Found</h1>
        <p className="text-sm text-muted-foreground">{error}</p>
        <Link to="/">
          <Button variant="outline">Return to SkillGuard</Button>
        </Link>
      </div>
    );
  }

  const evalResult = submission.evaluationResult || {};

  return (
    <div className="min-h-screen bg-background text-foreground py-16 px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center">
      <div className="w-full max-w-2xl space-y-6">
        
        {/* Brand header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <Link to="/" className="flex items-center gap-2">
            <Logo className="w-7 h-7" showText={true} />
          </Link>
          <span className="text-xs font-mono text-accent bg-accent/10 px-2.5 py-1 rounded-full border border-accent/20">
            Cryptographic Proof Valid
          </span>
        </div>

        {/* Certificate Card */}
        <Card className="p-8 sm:p-10 rounded-3xl bg-surface border-2 border-accent/40 shadow-glow-accent space-y-6">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-mono text-muted-foreground uppercase tracking-widest block">
                PROOF OF AUDITED COMPETENCE
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold font-display text-foreground mt-1">
                {submission.taskId?.title || 'Engineering Task'}
              </h2>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Issued to: <span className="text-foreground font-semibold">{submission.studentId?.name}</span>
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-mono text-muted-foreground block">VERIFIED SCORE</span>
              <span className="text-4xl font-bold font-mono text-accent">
                {evalResult.overallScore || 'N/A'}
              </span>
              <span className="text-xs font-mono text-muted-foreground">/100</span>
            </div>
          </div>

          {/* Resume bullet quote */}
          {evalResult.resumeBullet && (
            <div className="p-4 rounded-xl bg-surface-secondary border border-border text-sm text-foreground italic leading-relaxed">
              "{evalResult.resumeBullet}"
            </div>
          )}

          {/* Skills Breakdown */}
          {evalResult.skillBreakdown && (
            <div className="space-y-2">
              <span className="text-xs font-mono text-muted-foreground uppercase">Evaluated Skills</span>
              <div className="flex flex-wrap gap-2">
                {Object.entries(
                  evalResult.skillBreakdown instanceof Map 
                    ? Object.fromEntries(evalResult.skillBreakdown) 
                    : evalResult.skillBreakdown
                ).map(([skill, score], i) => (
                  <div key={i} className="px-3 py-1.5 rounded-lg bg-surface-secondary border border-border text-xs font-mono flex items-center gap-2">
                    <span className="text-foreground">{skill}</span>
                    <span className="text-accent font-bold">{score}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-border flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span>Verified by SkillGuard Azure AI</span>
            <span>Date: {new Date(submission.evaluatedAt || submission.createdAt).toLocaleDateString()}</span>
          </div>
        </Card>

        <div className="text-center pt-2">
          <Link to="/register">
            <Button variant="ghost" size="sm" icon={<ArrowRight className="w-3.5 h-3.5" />}>
              Want to verify your own skills? Join SkillGuard
            </Button>
          </Link>
        </div>

      </div>
    </div>
  );
};

export default PublicVerify;

