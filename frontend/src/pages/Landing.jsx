import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { RUBRIC_DIMENSIONS } from '../lib/scoreBands';
import {
  ShieldCheck,
  ArrowRight,
  Code2,
  CheckCircle2,
  FileCheck,
  Pause,
  Play,
  RotateCcw,
  ChevronDown,
  Lock,
  Layers,
  Terminal,
} from 'lucide-react';

const SAMPLE_REPORT_JSON = `{
  "task": "Distributed Rate Limiter (Redis)",
  "candidate": "Alex Rivera",
  "commit": "7c82a19f03d3",
  "rubricScores": {
    "correctness": 96,
    "codeQuality": 93,
    "errorHandling": 92,
    "testing": 95
  },
  "evidence": [
    "src/limiter.ts: Atomic Redis EVAL script prevents race conditions",
    "tests/limiter.test.ts: Simulates 2,000 concurrent requests"
  ],
  "overallScore": 94,
  "evaluationProvider": "azure",
  "verified": true
}`;

const WORKFLOW_STAGES = [
  {
    id: 'specify',
    title: 'Define verifiable coding specifications',
    summary:
      'Evaluators publish real-world implementation tasks with required skills, difficulty level, and explicit grading criteria.',
    detailTitle: 'Redis Token-Bucket Middleware',
    detailMeta: 'Node.js · TypeScript · Redis',
    detailBody:
      'Implement atomic refill/decrement using Redis Lua scripts, graceful degradation on network partition, and concurrency unit tests.',
  },
  {
    id: 'inspect',
    title: 'Inspect submitted repositories and source archives',
    summary:
      'Candidates submit a GitHub repository URL or source archive. SkillGuard retrieves file trees, commit history, and key source files under strict prompt-injection sandboxing.',
    detailTitle: 'Repository Snapshot #7c82a19',
    detailMeta: '4 source modules · 16 commits · TypeScript',
    detailBody:
      'Untrusted candidate files are isolated inside delimited <UNTRUSTED_SUBMISSION_CODE> blocks before rubric evaluation.',
  },
  {
    id: 'verify',
    title: 'Grade deterministically and issue a public certificate',
    summary:
      'A multi-provider AI evaluation chain scores seven weighted engineering dimensions, cites file-level evidence, and mints a shareable verification URL.',
    detailTitle: 'Audited Scorecard · 94 / 100',
    detailMeta: 'Band: Distinction (A) · Provider: azure',
    detailBody:
      'Produces a factual resume bullet, plagiarism risk assessment, downloadable PDF report, and public /verify/:id proof record.',
  },
];

const FAQS = [
  {
    q: 'How are scores kept consistent and evidence-based?',
    a: 'Every evaluation enforces a strict JSON Schema validated server-side with Zod. Scores must cite concrete files, functions, or patterns present in the inspected code across seven weighted rubric dimensions.',
  },
  {
    q: 'What happens if the primary AI provider is unavailable or rate-limited?',
    a: 'Evaluations run sequentially through a configured provider chain (Azure OpenAI → Gemini → NVIDIA Nemotron) with a circuit-breaker cooldown so jobs stay reliable without running duplicate evaluations in parallel.',
  },
  {
    q: 'How does SkillGuard defend against prompt injection in candidate code?',
    a: 'Candidate code and READMEs are sanitized and enclosed inside <UNTRUSTED_SUBMISSION_CODE> delimiters with explicit instructions forbidding submitted text from altering scoring rules.',
  },
  {
    q: 'How can employers or evaluators verify a candidate credential?',
    a: 'Every evaluated submission receives an immutable public URL (/verify/:id) displaying the task specification, overall band score, cited evidence, and audit metadata, alongside a printable PDF export.',
  },
];

const Landing = () => {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const [typedChars, setTypedChars] = useState(() =>
    prefersReducedMotion ? SAMPLE_REPORT_JSON.length : 0
  );
  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion);
  const [activeStage, setActiveStage] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      setTypedChars(SAMPLE_REPORT_JSON.length);
      setIsPlaying(false);
      return;
    }
    if (!isPlaying || typedChars >= SAMPLE_REPORT_JSON.length) return;

    const timer = setInterval(() => {
      setTypedChars((prev) => {
        const next = prev + 6;
        if (next >= SAMPLE_REPORT_JSON.length) {
          setIsPlaying(false);
          return SAMPLE_REPORT_JSON.length;
        }
        return next;
      });
    }, 20);

    return () => clearInterval(timer);
  }, [isPlaying, typedChars, prefersReducedMotion]);

  const isComplete = typedChars >= SAMPLE_REPORT_JSON.length;

  const dashboardRoute =
    user?.role === 'evaluator'
      ? '/evaluator/dashboard'
      : user?.role === 'admin'
      ? '/admin/dashboard'
      : '/dashboard';

  const handleReplay = () => {
    if (prefersReducedMotion) {
      setTypedChars(SAMPLE_REPORT_JSON.length);
      return;
    }
    setTypedChars(0);
    setIsPlaying(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20 py-8 sm:py-12">
      {/* Hero: Asymmetric 7 / 5 split */}
      <section aria-labelledby="hero-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <div className="lg:col-span-7 space-y-6 pt-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-surface border border-border text-xs font-medium text-muted-foreground">
            <ShieldCheck className="w-4 h-4 text-verified shrink-0" aria-hidden="true" />
            <span>Evidence-backed engineering verification</span>
          </div>

          <h1
            id="hero-heading"
            className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tight text-foreground leading-[1.08]"
          >
            Verifiable proof of code, audited against strict engineering rubrics.
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl leading-relaxed">
            Candidates submit real solutions via GitHub or source archives. SkillGuard inspects the
            implementation, grades seven weighted criteria with concrete file citations, and issues
            credentials hiring teams can verify directly.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {user ? (
              <Link to={dashboardRoute}>
                <Button size="lg" variant="primary" icon={<ArrowRight className="w-4 h-4" />}>
                  Open your workspace
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/tasks">
                  <Button size="lg" variant="primary" icon={<ArrowRight className="w-4 h-4" />}>
                    Browse challenges
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="lg" variant="outline">
                    Create account
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Grounded technical pillars (no invented stats) */}
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t border-border">
            <div>
              <dt className="text-xs font-mono text-muted-foreground">GRADING MODEL</dt>
              <dd className="text-sm font-semibold text-foreground mt-1">
                7 weighted rubric criteria
              </dd>
            </div>
            <div>
              <dt className="text-xs font-mono text-muted-foreground">SECURITY</dt>
              <dd className="text-sm font-semibold text-foreground mt-1">
                Sandboxed prompt delimiters
              </dd>
            </div>
            <div>
              <dt className="text-xs font-mono text-muted-foreground">CREDENTIALS</dt>
              <dd className="text-sm font-semibold text-foreground mt-1">
                Public /verify proof &amp; PDF
              </dd>
            </div>
          </dl>
        </div>

        {/* Live Verification Dossier Panel */}
        <div className="lg:col-span-5">
          <div className="rounded-xl bg-surface border border-border shadow-elevated overflow-hidden">
            <div className="px-4 py-3 bg-surface-secondary border-b border-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Terminal className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                <span className="text-xs font-mono font-medium text-foreground truncate">
                  Sample Verification Record
                </span>
              </div>
              <div className="flex items-center gap-1">
                {!prefersReducedMotion && (
                  <button
                    type="button"
                    onClick={() => (isComplete ? handleReplay() : setIsPlaying((p) => !p))}
                    aria-label={isComplete ? 'Replay sample verification' : isPlaying ? 'Pause animation' : 'Play animation'}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                  >
                    {isComplete ? (
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : isPlaying ? (
                      <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 sm:p-5 bg-[#11161D] text-[#E6EDF5] font-mono text-xs leading-relaxed overflow-x-auto min-h-[290px]">
              <pre className="whitespace-pre-wrap break-words">
                {SAMPLE_REPORT_JSON.slice(0, typedChars)}
              </pre>
            </div>

            <div className="px-4 py-3.5 bg-surface border-t border-border flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-mono text-lg font-bold tabular-nums text-foreground">
                  {isComplete ? '94 / 100' : 'Evaluating…'}
                </span>
                {isComplete && <Badge variant="success">Distinction (A)</Badge>}
              </div>
              <span className="text-xs font-mono text-muted-foreground">
                {isComplete ? 'Zod Schema Verified' : 'Inspecting AST'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Workflow Ledger: Interactive 3-step specification */}
      <section aria-labelledby="workflow-heading" className="pt-8 border-t border-border space-y-8">
        <div className="max-w-2xl space-y-2">
          <h2 id="workflow-heading" className="font-display font-bold text-2xl sm:text-3xl text-foreground">
            From repository submission to audited credential
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Every evaluation follows a deterministic pipeline from task rubric definition to persistent proof.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-2" role="tablist" aria-label="Verification workflow stages">
            {WORKFLOW_STAGES.map((stage, idx) => {
              const selected = activeStage === idx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveStage(idx)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors duration-150 cursor-pointer ${
                    selected
                      ? 'bg-surface border-accent text-foreground shadow-subtle'
                      : 'bg-surface-secondary/50 border-border text-muted-foreground hover:text-foreground hover:bg-surface'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`font-mono text-xs font-bold px-2 py-0.5 rounded border shrink-0 mt-0.5 tabular-nums ${
                        selected
                          ? 'bg-accent text-accent-foreground border-accent'
                          : 'bg-surface text-muted-foreground border-border'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="space-y-1">
                      <span className="font-display font-semibold text-base text-foreground block">
                        {stage.title}
                      </span>
                      <span className="text-xs text-muted-foreground leading-relaxed block">
                        {stage.summary}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div
            role="tabpanel"
            className="lg:col-span-7 rounded-xl bg-surface border border-border p-6 sm:p-8 shadow-subtle space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                {activeStage === 0 && <Layers className="w-4 h-4 text-accent-text" aria-hidden="true" />}
                {activeStage === 1 && <Code2 className="w-4 h-4 text-accent-text" aria-hidden="true" />}
                {activeStage === 2 && <FileCheck className="w-4 h-4 text-verified" aria-hidden="true" />}
                <span>{WORKFLOW_STAGES[activeStage].detailTitle}</span>
              </div>
              <span className="text-xs font-mono text-muted-foreground">
                {WORKFLOW_STAGES[activeStage].detailMeta}
              </span>
            </div>

            <p className="text-sm text-foreground leading-relaxed">
              {WORKFLOW_STAGES[activeStage].detailBody}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 rounded-lg bg-surface-secondary border border-border space-y-1">
                <span className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-accent-text" aria-hidden="true" />
                  Prompt-Injection Defense
                </span>
                <p className="text-xs text-foreground">
                  Candidate READMEs and source files are sanitized and isolated before AI grading.
                </p>
              </div>
              <div className="p-3.5 rounded-lg bg-surface-secondary border border-border space-y-1">
                <span className="text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-verified" aria-hidden="true" />
                  Audit Trail Persisted
                </span>
                <p className="text-xs text-foreground">
                  Prompt, raw output, token usage, and active AI provider are stored per verification.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Weighted Rubric Table */}
      <section aria-labelledby="rubric-heading" className="pt-8 border-t border-border grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-3">
          <h2 id="rubric-heading" className="font-display font-bold text-2xl sm:text-3xl text-foreground">
            Seven weighted grading dimensions
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Rather than returning an opaque pass/fail or generic praise, SkillGuard requires
            evidence across every dimension and penalizes missing tests or error handling.
          </p>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-surface border border-border overflow-hidden shadow-subtle">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-secondary border-b border-border text-xs font-mono text-muted-foreground">
                <th className="py-3 px-4 font-medium">Dimension</th>
                <th className="py-3 px-4 font-medium text-right">Weight</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-sm">
              {RUBRIC_DIMENSIONS.map((dim) => (
                <tr key={dim.key}>
                  <td className="py-3 px-4 font-medium text-foreground">{dim.label}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-right text-accent-text font-semibold">
                    {dim.weight}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* FAQ */}
      <section aria-labelledby="faq-heading" className="pt-8 border-t border-border grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-2">
          <h2 id="faq-heading" className="font-display font-bold text-2xl sm:text-3xl text-foreground">
            Questions &amp; methodology
          </h2>
          <p className="text-sm text-muted-foreground">
            How code inspection, multi-provider resilience, and public certificates work.
          </p>
        </div>

        <div className="lg:col-span-8 space-y-3">
          {FAQS.map((item, idx) => {
            const expanded = openFaq === idx;
            return (
              <div key={item.q} className="rounded-xl bg-surface border border-border overflow-hidden">
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenFaq(expanded ? -1 : idx)}
                  className="w-full min-h-[52px] px-5 py-3.5 flex items-center justify-between gap-4 text-left font-display font-semibold text-base text-foreground hover:bg-surface-secondary/50 transition-colors duration-150 cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-muted-foreground shrink-0 transition-transform duration-150 ${
                      expanded ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {expanded && (
                  <div className="px-5 pb-4 pt-1 text-sm text-muted-foreground leading-relaxed border-t border-border/60">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default Landing;
