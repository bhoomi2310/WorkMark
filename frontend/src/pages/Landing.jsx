import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';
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
  ShieldCheck,
  FileCheck2,
  Pause,
  Play,
  RotateCcw,
  ChevronDown,
  ClipboardCheck,
  Award,
} from 'lucide-react';

const SAMPLE_RECORD_LINES = [
  { label: 'Challenge', value: 'Traffic-Limit API Service', tone: 'accent' },
  { label: 'Candidate', value: 'Alex Rivera', tone: 'neutral' },
  { label: 'Category Scores', value: '', tone: 'section' },
  { label: '  Correctness', value: '96 / 100', tone: 'good' },
  { label: '  Code Structure', value: '93 / 100', tone: 'good' },
  { label: '  Error Handling', value: '92 / 100', tone: 'good' },
  { label: '  Automated Tests', value: '95 / 100', tone: 'good' },
  { label: 'Observed Proof', value: '', tone: 'section' },
  { label: '  ✓', value: 'Prevents burst traffic overload safely', tone: 'verified' },
  { label: '  ✓', value: 'Automated tests simulate 2,000 live requests', tone: 'verified' },
  { label: 'Outcome', value: 'Verified · Distinction (Grade A)', tone: 'verified' },
];

const WORKFLOW_STAGES = [
  {
    id: 'specify',
    title: 'Set clear project expectations',
    summary: 'Reviewers define the task, required skills, and what good work looks like.',
    detailTitle: 'Traffic-Limit API Service',
    detailMeta: 'Backend · Automated Tests',
    accentVar: 'var(--dim-1)',
    detailBody:
      'Build a service that blocks excessive traffic bursts smoothly, recovers cleanly when connections drop, and includes automated checks proving reliability.',
  },
  {
    id: 'inspect',
    title: 'Review code safely in a protected environment',
    summary: 'Submissions open in a locked-down check so nothing unsafe can affect grading.',
    detailTitle: 'Protected Submission Review',
    detailMeta: '4 project files · Safety verified',
    accentVar: 'var(--dim-2)',
    detailBody:
      'Every submitted file is reviewed inside a protected, read-only workspace so hidden text or malicious code cannot manipulate the score or access platform data.',
  },
  {
    id: 'verify',
    title: 'Issue a shareable proof certificate',
    summary: 'Structured scores and specific file examples back up every credential.',
    detailTitle: 'Verified Scorecard · 94 / 100',
    detailMeta: 'Distinction (Grade A) · Ready to share',
    accentVar: 'var(--dim-4)',
    detailBody:
      'Candidates receive a structured, consistent score breakdown, concrete examples from their own files, a printable PDF, and a public link anyone can open to confirm the result has not been altered.',
  },
];

const FAQS = [
  {
    q: 'How are scores kept fair and consistent?',
    a: 'Every evaluation follows a structured seven-part checklist rather than loose AI opinions, backing each grade with concrete examples observed directly in the candidate’s files.',
  },
  {
    q: 'What happens if an AI grading service is temporarily busy?',
    a: 'WorkMark automatically switches to a backup grading service so evaluations finish reliably without double-grading or lost submissions.',
  },
  {
    q: 'How does WorkMark keep grading safe from tampering?',
    a: 'Submitted project files and notes are checked inside a protected review space that ignores hidden instructions attempting to influence scores.',
  },
  {
    q: 'How can hiring teams confirm a certificate is genuine?',
    a: 'Every completed submission includes a permanent public verification link and printable PDF displaying the project, grade band, and supporting evidence.',
  },
];

const LINE_TONES = {
  accent: 'text-[#7CC0FF]',
  neutral: 'text-[#E6EDF5]',
  section: 'text-[#FBBF24] pt-2 font-semibold',
  good: 'text-[#E6EDF5]',
  verified: 'text-[#34D399]',
};

const RUBRIC_PIE_DATA = RUBRIC_DIMENSIONS.map((dim) => ({
  key: dim.key,
  name: dim.label,
  weight: dim.weight,
  value: parseFloat(dim.weight) || 0,
  colorVar: dim.colorVar,
}));

const Landing = () => {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const [visibleLines, setVisibleLines] = useState(() =>
    prefersReducedMotion ? SAMPLE_RECORD_LINES.length : 0
  );
  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion);
  const [activeStage, setActiveStage] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const [activeDimIdx, setActiveDimIdx] = useState(null);

  useEffect(() => {
    if (prefersReducedMotion) {
      setVisibleLines(SAMPLE_RECORD_LINES.length);
      setIsPlaying(false);
      return;
    }
    if (!isPlaying || visibleLines >= SAMPLE_RECORD_LINES.length) return;

    const timer = setInterval(() => {
      setVisibleLines((prev) => {
        const next = prev + 1;
        if (next >= SAMPLE_RECORD_LINES.length) {
          setIsPlaying(false);
          return SAMPLE_RECORD_LINES.length;
        }
        return next;
      });
    }, 130);

    return () => clearInterval(timer);
  }, [isPlaying, visibleLines, prefersReducedMotion]);

  const isComplete = visibleLines >= SAMPLE_RECORD_LINES.length;

  const dashboardRoute =
    user?.role === 'evaluator'
      ? '/evaluator/dashboard'
      : user?.role === 'admin'
      ? '/admin/dashboard'
      : '/dashboard';

  const handleReplay = () => {
    if (prefersReducedMotion) {
      setVisibleLines(SAMPLE_RECORD_LINES.length);
      return;
    }
    setVisibleLines(0);
    setIsPlaying(true);
  };

  const sectionVariant = prefersReducedMotion ? reducedSectionReveal : sectionReveal;
  const itemVariant = prefersReducedMotion ? reducedStaggerItem : staggerItem;
  const activeStageData = WORKFLOW_STAGES[activeStage];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24 sm:space-y-32 py-12 sm:py-20">
      {/* Hero: Asymmetric 7 / 5 split */}
      <section aria-labelledby="hero-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center pt-2 pb-4 sm:pb-8">
        <div className="lg:col-span-7 space-y-6">
          <h1
            id="hero-heading"
            className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.35rem] tracking-tight text-foreground leading-[1.08] text-balance"
          >
            Verifiable proof of code, graded on real engineering criteria.
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
            Candidates submit real coding projects or ZIP uploads. WorkMark checks the work across
            seven practical categories and issues a shareable proof link employers can trust.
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

        {/* Sample Verified Credential Preview */}
        <div className="lg:col-span-5">
          <div className="rounded-xl bg-surface border border-border border-t-4 border-t-accent shadow-elevated overflow-hidden">
            <div className="px-4 py-3 bg-surface-secondary border-b border-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                <span className="text-xs font-serif font-semibold text-foreground truncate">
                  Sample Verified Credential
                </span>
              </div>
              {!prefersReducedMotion && (
                <button
                  type="button"
                  onClick={() => (isComplete ? handleReplay() : setIsPlaying((p) => !p))}
                  aria-label={isComplete ? 'Replay sample credential preview' : isPlaying ? 'Pause animation' : 'Play animation'}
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

            <div className="p-4 sm:p-5 bg-[#11161D] text-[#E6EDF5] font-mono text-xs leading-relaxed overflow-x-auto min-h-[280px]">
              <ul className="space-y-1.5" aria-live="off">
                {SAMPLE_RECORD_LINES.slice(0, visibleLines).map((line, i) => (
                  <motion.li
                    key={i}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.16, ease: EASE_OUT_QUINT }}
                    className={`flex items-baseline justify-between gap-3 ${LINE_TONES[line.tone] || 'text-[#E6EDF5]'}`}
                  >
                    <span className="shrink-0 opacity-85">{line.label}</span>
                    {line.value && <span className="text-right font-medium">{line.value}</span>}
                  </motion.li>
                ))}
              </ul>
            </div>

            <div className="px-4 py-3.5 bg-verified-bg/60 dark:bg-verified-bg/40 border-t border-border flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="font-serif text-xl font-bold tabular-nums text-foreground">
                  {isComplete ? '94 / 100' : 'Checking…'}
                </span>
                {isComplete && <Badge variant="success">Distinction (A)</Badge>}
              </div>
              <span className="text-xs font-medium text-verified">
                {isComplete ? 'Format & evidence verified' : 'Reviewing submission'}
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
            From finished work to trusted proof
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground">
            Three clear steps turn a candidate’s project into a credential any hiring team can trust.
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
                  style={selected ? { borderLeftColor: stage.accentVar } : undefined}
                  className={`w-full text-left py-4 px-3 border-l-2 transition-colors duration-150 cursor-pointer ${
                    selected
                      ? 'bg-surface-secondary/75 text-foreground'
                      : 'border-l-transparent text-muted-foreground hover:text-foreground hover:bg-surface-secondary/35'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      style={selected ? { color: stage.accentVar, borderColor: stage.accentVar } : undefined}
                      className={`font-mono text-xs font-bold px-2 py-0.5 rounded border shrink-0 mt-0.5 tabular-nums ${
                        selected ? 'bg-surface' : 'bg-surface text-muted-foreground border-border'
                      }`}
                    >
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
            style={{ borderTopColor: activeStageData.accentVar }}
            className="lg:col-span-7 rounded-xl bg-surface border border-border border-t-4 p-6 sm:p-8 shadow-subtle min-h-[210px]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStageData.id}
                initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.18, ease: EASE_OUT_QUINT }}
                className="space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-border">
                  <div className="flex items-center gap-2 text-sm font-semibold text-foreground min-w-0">
                    {activeStage === 0 && (
                      <ClipboardCheck className="w-4 h-4 shrink-0" style={{ color: activeStageData.accentVar }} aria-hidden="true" />
                    )}
                    {activeStage === 1 && (
                      <ShieldCheck className="w-4 h-4 shrink-0" style={{ color: activeStageData.accentVar }} aria-hidden="true" />
                    )}
                    {activeStage === 2 && (
                      <FileCheck2 className="w-4 h-4 shrink-0" style={{ color: activeStageData.accentVar }} aria-hidden="true" />
                    )}
                    <span className={activeStage === 2 ? 'font-serif text-base truncate' : 'truncate'}>
                      {activeStageData.detailTitle}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-medium" style={{ color: activeStageData.accentVar }}>
                    {activeStageData.detailMeta}
                  </span>
                </div>

                <p className="text-sm sm:text-base text-foreground leading-relaxed">
                  {activeStageData.detailBody}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </motion.section>

      {/* Weighted Rubric Pie Chart & Breakdown */}
      <motion.section
        aria-labelledby="rubric-heading"
        variants={sectionVariant}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="pt-12 border-t border-border grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
      >
        <div className="lg:col-span-5 space-y-4">
          <div className="space-y-3">
            <h2 id="rubric-heading" className="font-display font-bold text-2xl sm:text-3xl text-foreground">
              Seven weighted grading dimensions
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Every submission is graded across seven clear categories—rewarding working solutions,
              clean structure, and solid tests instead of guesswork.
            </p>
          </div>

          <div
            className="relative h-[260px] w-full max-w-[300px] mx-auto lg:mx-0"
            role="img"
            aria-label="Pie chart showing the seven grading weights totaling 100%"
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={RUBRIC_PIE_DATA}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={64}
                  outerRadius={104}
                  paddingAngle={2}
                  stroke="var(--background)"
                  strokeWidth={2}
                  isAnimationActive={!prefersReducedMotion}
                  onMouseEnter={(_, idx) => setActiveDimIdx(idx)}
                  onMouseLeave={() => setActiveDimIdx(null)}
                >
                  {RUBRIC_PIE_DATA.map((entry, idx) => (
                    <Cell
                      key={entry.key}
                      fill={entry.colorVar}
                      opacity={activeDimIdx === null || activeDimIdx === idx ? 1 : 0.45}
                      className="cursor-pointer transition-opacity duration-150 outline-none"
                    />
                  ))}
                </Pie>
                <RechartsTooltip
                  formatter={(value, name) => [`${value}% weight`, name]}
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--foreground)',
                    borderRadius: '8px',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <span
                className="font-mono text-2xl font-bold tabular-nums"
                style={{
                  color:
                    activeDimIdx !== null
                      ? RUBRIC_PIE_DATA[activeDimIdx]?.colorVar
                      : 'var(--foreground)',
                }}
              >
                {activeDimIdx !== null ? RUBRIC_PIE_DATA[activeDimIdx]?.weight : '100%'}
              </span>
              <span className="text-[11px] font-mono text-muted-foreground leading-tight max-w-[110px] truncate">
                {activeDimIdx !== null
                  ? RUBRIC_PIE_DATA[activeDimIdx]?.name
                  : '7 categories'}
              </span>
            </div>
          </div>
        </div>

        <motion.ul
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="lg:col-span-7 divide-y divide-border border-t border-b border-border"
        >
          {RUBRIC_PIE_DATA.map((dim, idx) => {
            const isHighlighted = activeDimIdx === idx;
            return (
              <motion.li
                key={dim.key}
                variants={itemVariant}
                onMouseEnter={() => setActiveDimIdx(idx)}
                onMouseLeave={() => setActiveDimIdx(null)}
                onFocus={() => setActiveDimIdx(idx)}
                onBlur={() => setActiveDimIdx(null)}
                tabIndex={0}
                aria-label={`${dim.name}: ${dim.weight}`}
                className={`py-3.5 px-3 flex items-center justify-between gap-4 rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text ${
                  isHighlighted ? 'bg-surface-secondary/70' : ''
                }`}
              >
                <span className="text-sm font-medium text-foreground inline-flex items-center gap-3 min-w-0">
                  <span
                    className="w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: dim.colorVar }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{dim.name}</span>
                </span>
                <span
                  className="text-sm font-mono tabular-nums font-bold shrink-0"
                  style={{ color: dim.colorVar }}
                >
                  {dim.weight}
                </span>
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
            Plain answers on grading fairness, safety checks, and employer verification.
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
                  className={`w-full min-h-[52px] py-4 flex items-center justify-between gap-4 text-left font-display font-semibold text-base transition-colors duration-150 cursor-pointer ${
                    expanded ? 'text-accent-text' : 'text-foreground hover:text-accent-text'
                  }`}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                      expanded ? 'rotate-180 text-accent-text' : 'text-muted-foreground'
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
