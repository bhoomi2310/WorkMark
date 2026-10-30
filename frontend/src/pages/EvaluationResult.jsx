import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { submissionService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { 
  Award, 
  CheckCircle2, 
  XCircle, 
  Copy, 
  Share2, 
  Download, 
  ArrowLeft, 
  ShieldCheck, 
  Sparkles, 
  ExternalLink,
  Code2,
  FileText
} from 'lucide-react';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const EvaluationResult = () => {
  const { id } = useParams();
  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const reportRef = useRef(null);

  useEffect(() => {
    fetchResult();
  }, [id]);

  const fetchResult = async () => {
    try {
      setLoading(true);
      const data = await submissionService.getSubmission(id);
      setSubmission(data);
      if (data.status === 'evaluated' && data.evaluationResult?.overallScore >= 80) {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      }
    } catch (error) {
      toast.error('Failed to load evaluation result');
    } finally {
      setLoading(false);
    }
  };

  const copyResumeBullet = () => {
    if (!submission?.evaluationResult?.resumeBullet) return;
    navigator.clipboard.writeText(submission.evaluationResult.resumeBullet);
    setCopied(true);
    toast.success('Resume bullet copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const shareVerificationLink = () => {
    const url = `${window.location.origin}/verify/${submission?._id}`;
    navigator.clipboard.writeText(url);
    toast.success('Public verification link copied!');
  };

  const downloadPdfReport = async () => {
    if (!reportRef.current) return;
    try {
      setGeneratingPdf(true);
      toast.info('Generating official PDF report...');
      
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#0B0B0F',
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

      pdf.save(`SkillGuard-Verification-${submission._id.slice(-6)}.pdf`);
      toast.success('PDF report downloaded successfully');
    } catch (err) {
      toast.error('Failed to generate PDF');
    } finally {
      setGeneratingPdf(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] gap-4">
        <div className="w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        <p className="font-mono text-xs text-muted-foreground">Loading evaluation report...</p>
      </div>
    );
  }

  if (!submission || !submission.evaluationResult) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold font-display text-foreground">Evaluation not available</h2>
        <p className="text-sm text-muted-foreground">
          This submission might still be evaluating or failed.
        </p>
        <Link to="/dashboard">
          <Button variant="outline">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const evalResult = submission.evaluationResult;
  const task = submission.taskId;
  const isPassing = evalResult.overallScore >= 75;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link to="/dashboard" className="inline-flex items-center gap-2 text-xs font-mono text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>
        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            variant="outline"
            onClick={shareVerificationLink}
            icon={<Share2 className="w-3.5 h-3.5" />}
          >
            Share Verification Link
          </Button>
          <Button
            size="sm"
            variant="primary"
            disabled={generatingPdf}
            onClick={downloadPdfReport}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            {generatingPdf ? 'Generating...' : 'Download PDF Report'}
          </Button>
        </div>
      </div>

      {/* Main Report Container (Target for PDF export) */}
      <div ref={reportRef} className="space-y-8 p-6 sm:p-8 rounded-3xl bg-surface border border-border shadow-2xl">
        
        {/* Verification Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-border">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded text-xs font-mono bg-accent text-accent-foreground font-bold">
                AUDITED VERIFICATION
              </span>
              <span className="text-xs font-mono text-muted-foreground">ID: #{submission._id}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold font-display text-foreground">
              {task?.title || 'Evaluated Task'}
            </h1>
            <p className="text-sm text-muted-foreground">
              Candidate: <strong className="text-foreground">{submission.studentId?.name || 'Candidate'}</strong> • Verified on {new Date(evalResult.verifiedAt || submission.evaluatedAt).toLocaleDateString()}
            </p>
          </div>

          {/* Overall Score Badge */}
          <div className="p-4 rounded-2xl bg-surface-secondary border border-border flex items-center gap-4">
            <div className="text-right">
              <span className="text-xs font-mono text-muted-foreground block">COMPOSITE SCORE</span>
              <span className="text-4xl font-bold font-mono text-accent">{evalResult.overallScore}</span>
              <span className="text-xs font-mono text-muted-foreground"> / 100</span>
            </div>
            <div className="w-12 h-12 rounded-xl bg-accent/15 border border-accent/40 flex items-center justify-center text-accent">
              <ShieldCheck className="w-7 h-7" />
            </div>
          </div>
        </div>

        {/* Factual Resume Bullet Card */}
        <Card className="p-6 bg-surface-secondary border-accent/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-accent uppercase font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Verified Factual Resume Bullet
            </span>
            <button
              onClick={copyResumeBullet}
              className="text-xs font-mono text-muted-foreground hover:text-accent flex items-center gap-1 transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? 'Copied!' : 'Copy'}</span>
            </button>
          </div>
          <p className="text-base text-foreground font-sans font-medium leading-relaxed">
            "{evalResult.resumeBullet}"
          </p>
          <p className="text-[11px] text-muted-foreground font-mono">
            Audited line item: ready for immediate placement on resumes, LinkedIn, or recruiter notes.
          </p>
        </Card>

        {/* Skill Breakdown Grid */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold font-display text-foreground">Verified Skill Breakdown</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {evalResult.skillBreakdown && Object.entries(
              evalResult.skillBreakdown instanceof Map 
                ? Object.fromEntries(evalResult.skillBreakdown) 
                : evalResult.skillBreakdown
            ).map(([skill, score], i) => (
              <div key={i} className="p-4 rounded-xl bg-surface-secondary border border-border space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-foreground font-medium">{skill}</span>
                  <span className="text-accent font-bold">{score}/100</span>
                </div>
                <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                  <div className="h-full bg-accent rounded-full" style={{ width: `${score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Strengths & Weaknesses Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Strengths */}
          <div className="p-5 rounded-2xl bg-surface-secondary border border-border space-y-3">
            <h4 className="text-sm font-bold font-mono text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              Observed Strengths & Best Practices
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              {evalResult.strengths?.map((s, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-emerald-400 mt-0.5">✓</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Weaknesses */}
          <div className="p-5 rounded-2xl bg-surface-secondary border border-border space-y-3">
            <h4 className="text-sm font-bold font-mono text-amber-400 flex items-center gap-2">
              <XCircle className="w-4 h-4" />
              Areas for Improvement
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              {evalResult.weaknesses?.map((w, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-amber-400 mt-0.5">⚠</span>
                  <span>{w}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Submission Context & Integrity Audit */}
        <div className="pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between text-xs font-mono text-muted-foreground gap-3">
          <div className="flex items-center gap-3">
            <span>Plagiarism Risk: <strong className="text-foreground uppercase">{evalResult.plagiarismRisk || 'LOW'}</strong></span>
            <span>•</span>
            <span>Model: <strong className="text-foreground">Azure GPT-4o Strict</strong></span>
          </div>
          <span className="text-accent font-semibold">SKILLGUARD IMMUTABLE AUDIT TRAIL</span>
        </div>

      </div>

    </div>
  );
};

export default EvaluationResult;

