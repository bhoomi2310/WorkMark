import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { RUBRIC_DIMENSIONS } from '../lib/scoreBands';
import {
  EASE_OUT_QUINT,
  VIEWPORT_ONCE,
  sectionReveal,
  reducedSectionReveal,
  staggerContainer,
  staggerItem,
  reducedStaggerItem,
} from '../lib/motion';
import {
  ArrowRight,
  Code2,
  FileCheck,
  Pause,
  Play,
  RotateCcw,
  ChevronDown,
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
    "src/limiter.ts: Atomic Redis EVAL script",
    "tests/limiter.test.ts: 2,000 concurrent requests"
  ],
  "overallScore": 94,
  "evaluationProvider": "azure",
  "verified": true
}`;

const SAMPLE_LINES = SAMPLE_REPORT_JSON.split('\n');

const WORKFLOW_STAGES = [
  {
    id: 'specify',
    title: 'Publish concrete engineering tasks',
    summary: 'Evaluators define skills, difficulty, and pass criteria.',
    detailTitle: 'Redis Token-Bucket Middleware',
    detailMeta: 'Node.js · TypeScript · Redis',
    detailBody:
      'Implement atomic refill/decrement using Redis Lua scripts, graceful network fallback, and concurrency tests.',
  },
  {
    id: 'inspect',
    title: 'Sandbox and inspect submitted code',
    summary: 'Repositories and archives are isolated before inspection.',
    detailTitle: 'Repository Snapshot #7c82a19',
    detailMeta: '4 source modules · 16 commits · TypeScript',
    detailBody:
      'Untrusted candidate files are delimited inside <UNTRUSTED_SUBMISSION_CODE> boundaries so source text cannot alter grading rules.',
  },
  {
    id: 'verify',
    title: 'Mint a verifiable credential',
    summary: 'Audited scores and file citations generate a public proof URL.',
    detailTitle: 'Audited Scorecard · 94 / 100',
    detailMeta: 'Distinction (A) · Provider: azure',
    detailBody:
      'Every verified result includes a Zod-validated rubric breakdown, cited files, printable PDF, and immutable /verify/:id proof.',
  },
];

const FAQS = [
  {
    q: 'How are scores kept consistent and evidence-based?',
    a: 'Evaluations enforce a strict Zod-validated JSON schema and require concrete file or symbol citations from the submitted repository.',
  },
  {
    q: 'What happens if the primary AI provider is rate-limited?',
    a: 'Jobs fall through sequentially across Azure OpenAI, Gemini, and NVIDIA Nemotron with an automatic circuit-breaker cooldown.',
  },
  {
    q: 'How does WorkMark prevent prompt injection in candidate code?',
    a: 'Candidate files and READMEs are sanitized and enclosed inside <UNTRUSTED_SUBMISSION_CODE> boundaries that forbid overriding rubric rules.',
  },
  {
    q: 'How do hiring teams verify a candidate credential?',
    a: 'Each completed evaluation receives a public /verify/:id credential page and printable PDF report displaying the task, score band, and evidence.',
  },
];

const Landing = () => {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const [visibleLines, setVisibleLines] = useState(() =>
    prefersReducedMotion ? SAMPLE_LINES.length : 0
  );
  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion);
  const [activeStage, setActiveStage] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion) {
      setVisibleLines(SAMPLE_LINES.length);
      setIsPlaying(false);
      return;
    }
    if (!isPlaying || visibleLines >= SAMPLE_LINES.length) return;

    const timer = setInterval(() => {
      setVisibleLines((prev) => {
        const next = prev + 1;
        if (next >= SAMPLE_LINES.length) {
          setIsPlaying(false);
          return SAMPLE_LINES.length;
        }
        return next;
      });
    }, 115);

    return () => clearInterval(timer);
  }, [isPlaying, visibleLines, prefersReducedMotion]);

  const isComplete = visibleLines >= SAMPLE_LINES.length;

  const dashboardRoute =
    user?.role === 'evaluator'
      ? '/evaluator/dashboard'
      : user?.role === 'admin'
      ? '/admin/dashboard'
      : '/dashboard';

  const handleReplay = () => {
    if (prefersReducedMotion) {
      setVisibleLines(SAMPLE_LINES.length);
      return;
    }
    setVisibleLines(0);
    setIsPlaying(true);
  };

  const sectionVariant = prefersReducedMotion ? reducedSectionReveal : sectionReveal;
  const itemVariant = prefersReducedMotion ? reducedStaggerItem : staggerItem;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24 sm:space-y-32 py-12 sm:py-20">
      {/* Hero: Asymmetric 7 / 5 split */}
      <section aria-labelledby="hero-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center pt-2 pb-4 sm:pb-8">
        <div className="lg:col-span-7 space-y-6">
          <h1
            id="hero-heading"
            className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.35rem] tracking-tight text-foreground leading-[1.08] text-balance"
          >
            Verifiable proof of code, audited against strict engineering rubrics.
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
            Submit GitHub repositories or source archives for seven-dimension code evaluation and
            shareable verification certificates.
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
              {!prefersReducedMotion && (
                <button
                  type="button"
                  onClick={() => (isComplete ? handleReplay() : setIsPlaying((p) => !p))}
                  aria-label={isComplete ? 'Replay sample verification' : isPlaying ? 'Pause animation' : 'Play animation'}
                  className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors duration-150"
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

            <div className="p-4 sm:p-5 bg-[#11161D] text-[#E6EDF5] font-mono text-xs leading-relaxed overflow-x-auto min-h-[312px]">
              <pre className="whitespace-pre-wrap break-words" aria-live="off">
                {SAMPLE_LINES.slice(0, visibleLines).map((line, i) => (
                  <motion.span
                    key={i}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: EASE_OUT_QUINT }}
                    className="block"
                  >
                    {line}
                  </motion.span>
                ))}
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
      <motion.section
        aria-labelledby="workflow-heading"
        variants={sectionVariant}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="pt-12 border-t border-border space-y-10"
      >
        <div className="max-w-xl space-y-2">
          <h2 id="workflow-heading" className="font-display font-bold text-2xl sm:text-3xl text-foreground">
            From repository submission to audited credential
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Three deterministic stages separate marketing claims from verified code.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 divide-y divide-border border-t border-b border-border" role="tablist" aria-label="Verification workflow stages">
            {WORKFLOW_STAGES.map((stage, idx) => {
              const selected = activeStage === idx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveStage(idx)}
                  className={`w-full text-left py-4 px-3 border-l-2 transition-colors duration-150 cursor-pointer ${
                    selected
                      ? 'border-l-accent bg-surface-secondary/60 text-foreground'
                      : 'border-l-transparent text-muted-foreground hover:text-foreground hover:bg-surface-secondary/30'
                  }`}
                >
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-xs font-semibold tabular-nums text-accent-text shrink-0">
                      0{idx + 1}
                    </span>
                    <div className="space-y-1 min-w-0">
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
            className="lg:col-span-7 rounded-xl bg-surface border border-border p-6 sm:p-8 shadow-subtle min-h-[210px]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={WORKFLOW_STAGES[activeStage].id}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: EASE_OUT_QUINT }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground min-w-0">
                    {activeStage === 0 && <Layers className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />}
                    {activeStage === 1 && <Code2 className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />}
                    {activeStage === 2 && <FileCheck className="w-4 h-4 text-verified shrink-0" aria-hidden="true" />}
                    <span className="truncate">{WORKFLOW_STAGES[activeStage].detailTitle}</span>
                  </div>
                  <span className="text-xs font-mono text-muted-foreground">
                    {WORKFLOW_STAGES[activeStage].detailMeta}
                  </span>
                </div>

                <p className="text-sm sm:text-base text-foreground leading-relaxed">
                  {WORKFLOW_STAGES[activeStage].detailBody}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.section>

      {/* Weighted Rubric Bar List */}
      <motion.section
        aria-labelledby="rubric-heading"
        variants={sectionVariant}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="pt-12 border-t border-border grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
      >
        <div className="lg:col-span-5 space-y-3">
          <h2 id="rubric-heading" className="font-display font-bold text-2xl sm:text-3xl text-foreground">
            Seven weighted grading dimensions
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
            Every submission is graded across seven evidence-backed criteria, penalizing missing tests or error handling.
          </p>
        </div>

        <motion.ul
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="lg:col-span-7 divide-y divide-border"
        >
          {RUBRIC_DIMENSIONS.map((dim, idx) => {
            const numericWeight = parseFloat(dim.weight) || 0;
            const barScale = Math.min(1, numericWeight / 25);
            return (
              <motion.li key={dim.key} variants={itemVariant} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-foreground">{dim.label}</span>
                  <span className="text-sm font-mono tabular-nums font-semibold text-accent-text shrink-0">
                    {dim.weight}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-secondary overflow-hidden" aria-hidden="true">
                  <motion.div
                    className="h-full rounded-full bg-accent origin-left"
                    initial={prefersReducedMotion ? { scaleX: barScale } : { scaleX: 0 }}
                    whileInView={{ scaleX: barScale }}
                    viewport={VIEWPORT_ONCE}
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.45,
                      delay: prefersReducedMotion ? 0 : idx * 0.04,
                      ease: EASE_OUT_QUINT,
                    }}
                  />
                </div>
              </motion.li>
            );
          })}
        </motion.ul>
      </motion.section>

      {/* FAQ */}
      <motion.section
        aria-labelledby="faq-heading"
        variants={sectionVariant}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="pt-12 border-t border-border grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
      >
        <div className="lg:col-span-4 space-y-2">
          <h2 id="faq-heading" className="font-display font-bold text-2xl sm:text-3xl text-foreground">
            Methodology &amp; trust
          </h2>
          <p className="text-sm text-muted-foreground">
            Direct answers on rubric enforcement, provider resilience, and verification URLs.
          </p>
        </div>

        <div className="lg:col-span-8 divide-y divide-border border-t border-b border-border">
          {FAQS.map((item, idx) => {
            const expanded = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenFaq(expanded ? -1 : idx)}
                  className="w-full min-h-[52px] py-4 flex items-center justify-between gap-4 text-left font-display font-semibold text-base text-foreground hover:text-accent-text transition-colors duration-150 cursor-pointer"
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
                  <p className="pb-4 text-sm text-muted-foreground leading-relaxed">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </motion.section>
    </div>
  );
};

export default Landing;
