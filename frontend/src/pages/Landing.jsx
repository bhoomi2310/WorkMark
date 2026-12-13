import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import CategoryScoreDonut from '../components/CategoryScoreDonut';
import {
  ChartDrawIn,
  HeadlineWipe,
  MagneticButtonWrap,
  PlatformMarquee,
  ScoreCountUp,
  SpotlightSurface,
  TiltCard,
} from '../components/MotionPrimitives';
import { SAMPLE_CATEGORY_META, SAMPLE_CATEGORY_SCORE } from '../lib/sampleCategoryScore';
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
  ClipboardCheck,
  Award,
  CalendarDays,
  Send,
  ChevronDown,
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

const HERO_SCENES = [
  {
    id: 'evaluation',
    step: '01 / Verified Project Credential',
    label: 'Evaluation',
    headline: 'Verify coding skills through real work.',
    caption:
      'WorkMark grades real projects against clear engineering criteria and issues shareable proof backed by file-level evidence.',
  },
  {
    id: 'profile',
    step: '02 / Multi-Platform Profile Score',
    label: 'Profile Score',
    headline: 'One score built from everywhere you prove it.',
    caption:
      'Activity across GitHub, Codeforces, LeetCode, and peer platforms combines cleanly into one score without penalizing unconnected profiles.',
  },
  {
    id: 'interview',
    step: '03 / Direct Assessment & Interviews',
    label: 'Interview',
    headline: 'Turn verified proof into real interviews.',
    caption:
      'Hiring teams inspect verified work, send HackerRank or CodeSignal OA links, and propose interview times in one click.',
  },
];

const SCENE_SCROLL_RATIOS = [0, 0.5, 0.88];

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
  value: 1,
  colorVar: dim.colorVar,
}));

const FAQS = [
  {
    q: 'How is my code graded, and can I see why I received my score?',
    a: 'Every submission is evaluated across seven practical engineering areas—such as correctness, code structure, error handling, tests, and security. Your scorecard explains strengths and areas to improve using real examples from your files.',
  },
  {
    q: 'What formats can I submit for a challenge?',
    a: 'You can submit a link to a public GitHub repository (including a specific branch) or upload your project files or archive directly. Progress updates automatically on your dashboard until the scorecard is ready.',
  },
  {
    q: 'Do I lose points if I do not link every coding profile?',
    a: 'No. Linking GitHub, Codeforces, LeetCode, CodeChef, GeeksforGeeks, or HackerRank adds helpful context to your profile score, while leaving any platform unlinked never lowers your rating.',
  },
  {
    q: 'How do hiring teams review my work and reach out?',
    a: 'Hiring teams can inspect your verified scorecards in Talent Search, send you an online assessment link (such as HackerRank or CodeSignal), or invite you to an interview with proposed time options.',
  },
  {
    q: 'Can anyone change or fake a WorkMark certificate?',
    a: 'No. Once a submission is graded, its public verification page locks in the challenge details, final score, evidence summary, and completion date so anyone opening your link sees an authentic record.',
  },
];

/**
 * Shared Evaluation Terminal Scene Card with staggered line-by-line reveal
 * and optional blinking cursor on completion.
 */
const EvaluationPreviewCard = ({ prefersReducedMotion, visibleLines, isPlaying, setIsPlaying, handleReplay }) => {
  const isComplete = visibleLines >= SAMPLE_RECORD_LINES.length;

  return (
    <div className="flex flex-col h-full bg-surface">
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
            className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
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

      <div className="p-4 sm:p-5 bg-[#11161D] text-[#E6EDF5] font-mono text-xs leading-relaxed overflow-x-auto flex-1 min-h-[275px]">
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
              {line.value && <span className="min-w-0 break-words text-right font-medium">{line.value}</span>}
            </motion.li>
          ))}
        </ul>
        {!prefersReducedMotion && (
          <div className="mt-2 flex items-center gap-1 text-[#7CC0FF]/80" aria-hidden="true">
            <span>&gt;</span>
            <span className="inline-block w-2 h-3.5 bg-[#7CC0FF] animate-pulse" />
          </div>
        )}
      </div>

      <div className="px-4 py-3.5 bg-verified-bg/60 dark:bg-verified-bg/40 border-t border-border flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="font-serif text-xl font-bold tabular-nums text-foreground">
            {isComplete ? (
              <>
                <ScoreCountUp value={94} /> / 100
              </>
            ) : (
              'Checking…'
            )}
          </span>
          {isComplete && <Badge variant="success">Distinction (A)</Badge>}
        </div>
        <span className="text-xs font-medium text-verified">
          {isComplete ? 'Format & evidence verified' : 'Reviewing submission'}
        </span>
      </div>
    </div>
  );
};

const ProfileScorePreviewCard = () => (
  <div className="h-full bg-surface">
    <CategoryScoreDonut
      categoryScore={SAMPLE_CATEGORY_SCORE}
      categoryMeta={SAMPLE_CATEGORY_META}
      title="Sample candidate scorecard"
      preview
    />
  </div>
);

const InterviewPreviewCard = () => (
  <div className="p-4 sm:p-5 space-y-4 h-full bg-surface">
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
          <h3 className="font-display font-semibold text-base text-foreground">
            Assessment & Interview Actions
          </h3>
        </div>
        <Badge variant="info">Hiring workflow</Badge>
      </div>

      <div className="overflow-hidden rounded-lg border border-border">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-secondary p-3.5">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-foreground">Alex Rivera</p>
            <p className="text-xs text-verified font-medium">
              Verified scorecard · 94 / 100
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            Invite to interview
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 bg-surface">
          <div>
            <span className="text-sm font-semibold text-foreground block">
              HackerRank Backend OA
            </span>
            <span className="text-xs text-muted-foreground">
              External OA link · Expires in 7 days
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-secondary px-3 py-2 text-xs font-medium text-foreground">
            <Send className="size-3.5" aria-hidden="true" />
            Send assessment
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2.5 text-xs">
        <div className="p-3 rounded-lg bg-surface-secondary border border-border">
          <span className="text-[11px] font-mono text-muted-foreground block">OA invite status</span>
          <span className="font-semibold text-foreground">Opened · Started</span>
        </div>
        <div className="p-3 rounded-lg bg-surface-secondary border border-border">
          <span className="text-[11px] font-mono text-muted-foreground block">Interview proposed</span>
          <span className="font-semibold text-foreground">Thu · 10:30 AM</span>
        </div>
      </div>
    </div>
  </div>
);

/**
 * Desktop/Tablet Pinned-Scroll Hero Reveal:
 * Each scene has its own eyebrow + clip-path wiped headline + supporting copy,
 * synchronized with the sticky morphing preview card on the right.
 */
const PinnedHeroDesktop = ({
  user,
  dashboardRoute,
  terminalProps,
}) => {
  const scrollContainerRef = useRef(null);
  const [activeScene, setActiveScene] = useState(0);

  const { scrollYProgress } = useScroll({
    target: scrollContainerRef,
    offset: ['start start', 'end end'],
  });

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    const next = latest < 0.34 ? 0 : latest < 0.68 ? 1 : 2;
    setActiveScene((prev) => (prev === next ? prev : next));
  });

  const scrollToScene = (idx) => {
    if (!scrollContainerRef.current) return;
    const rect = scrollContainerRef.current.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollableSpan = Math.max(0, scrollContainerRef.current.offsetHeight - window.innerHeight);
    const ratio = SCENE_SCROLL_RATIOS[idx] ?? 0;
    window.scrollTo({
      top: Math.round(docTop + scrollableSpan * ratio),
      behavior: 'smooth',
    });
  };

  const progressScaleX = useTransform(scrollYProgress, [0, 1], [0.06, 1]);

  const currentSceneMeta = HERO_SCENES[activeScene];

  return (
    <section
      ref={scrollContainerRef}
      aria-labelledby="hero-heading"
      className="relative h-[265vh]"
    >
      <div className="sticky top-20 min-h-[calc(100vh-5.5rem)] flex items-center py-6">
        <div className="w-full grid grid-cols-12 gap-12 items-center">
          {/* Left Narrative Column — balanced vertically with active headline per scene */}
          <div className="col-span-6 space-y-6">
            <div className="min-h-[250px] flex flex-col justify-center">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSceneMeta.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: EASE_OUT_QUINT }}
                  className="space-y-4"
                >
                  <span className="inline-block font-mono text-xs font-semibold text-accent-text uppercase tracking-wider">
                    {currentSceneMeta.step}
                  </span>

                  <HeadlineWipe
                    as="h1"
                    id="hero-heading"
                    immediate
                    className="font-display font-bold text-5xl xl:text-[3.35rem] tracking-tight text-foreground leading-[1.08] text-balance"
                  >
                    {currentSceneMeta.headline}
                  </HeadlineWipe>

                  <p className="text-lg text-muted-foreground max-w-xl leading-relaxed">
                    {currentSceneMeta.caption}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Persistent Primary CTA with Magnetic hover response */}
            <div className="flex flex-wrap items-center gap-3">
              {user ? (
                <MagneticButtonWrap>
                  <Link to={dashboardRoute}>
                    <Button size="lg" variant="primary" icon={<ArrowRight className="w-4 h-4" />}>
                      Open your workspace
                    </Button>
                  </Link>
                </MagneticButtonWrap>
              ) : (
                <>
                  <MagneticButtonWrap>
                    <Link to="/tasks">
                      <Button size="lg" variant="primary" icon={<ArrowRight className="w-4 h-4" />}>
                        Browse challenges
                      </Button>
                    </Link>
                  </MagneticButtonWrap>
                  <Link to="/register">
                    <Button size="lg" variant="outline">
                      Create account
                    </Button>
                  </Link>
                </>
              )}
            </div>

            {/* Clickable Scene Progress Dots */}
            <nav aria-label="Hero showcase scenes" className="pt-3 max-w-md space-y-2">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                {HERO_SCENES.map((s, idx) => {
                  const isCurrent = activeScene === idx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => scrollToScene(idx)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`min-h-[36px] inline-flex items-center gap-1.5 px-1.5 rounded transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text ${
                        isCurrent
                          ? 'text-accent-text font-semibold'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full transition-transform duration-150 ${
                          isCurrent ? 'bg-accent scale-125' : 'bg-border'
                        }`}
                        aria-hidden="true"
                      />
                      <span>0{idx + 1} · {s.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="h-1 w-full rounded-full bg-surface-secondary overflow-hidden" aria-hidden="true">
                <motion.div
                  className="h-full w-full bg-accent origin-left rounded-full"
                  style={{ scaleX: progressScaleX }}
                />
              </div>
            </nav>
          </div>

          {/* Right Pinned Morphing Card */}
          <div className="col-span-6">
            <TiltCard maxTilt={3.0}>
              <div className="rounded-xl bg-surface border border-border border-t-4 border-t-accent shadow-elevated overflow-hidden">
                <div className="px-4 py-2.5 bg-surface-secondary border-b border-border flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold text-foreground">
                    {currentSceneMeta.step}
                  </span>
                </div>

                <div className="min-h-[430px] bg-surface overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={HERO_SCENES[activeScene].id}
                      initial={{ opacity: 0, y: 10, scale: 0.985 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.985 }}
                      transition={{ duration: 0.16, ease: EASE_OUT_QUINT }}
                      className="min-h-[430px] h-full"
                    >
                      {activeScene === 0 && <EvaluationPreviewCard {...terminalProps} />}
                      {activeScene === 1 && <ProfileScorePreviewCard />}
                      {activeScene === 2 && <InterviewPreviewCard />}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </TiltCard>
          </div>
        </div>
      </div>
    </section>
  );
};

/**
 * Mobile & Reduced-Motion Hero Fallback:
 * Standard non-sticky header followed by all three cards stacked sequentially.
 */
const StackedHeroFallback = ({
  user,
  dashboardRoute,
  terminalProps,
  prefersReducedMotion,
}) => {
  const cardVariant = prefersReducedMotion ? reducedSectionReveal : sectionReveal;

  return (
    <section aria-labelledby="hero-heading" className="space-y-10 pt-2 pb-4">
      <div className="space-y-5 max-w-2xl">
        <HeadlineWipe
          as="h1"
          id="hero-heading"
          immediate
          className="font-display font-bold text-4xl sm:text-5xl tracking-tight text-foreground leading-[1.08] text-balance"
        >
          Verify coding skills through real work.
        </HeadlineWipe>

        <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
          WorkMark grades real projects against clear engineering criteria and gives candidates
          a credential they can share. Hiring teams can review the evidence, see coding profile
          activity, and take the next step in one place.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {user ? (
            <MagneticButtonWrap>
              <Link to={dashboardRoute}>
                <Button size="lg" variant="primary" icon={<ArrowRight className="w-4 h-4" />}>
                  Open your workspace
                </Button>
              </Link>
            </MagneticButtonWrap>
          ) : (
            <>
              <MagneticButtonWrap>
                <Link to="/tasks">
                  <Button size="lg" variant="primary" icon={<ArrowRight className="w-4 h-4" />}>
                    Browse challenges
                  </Button>
                </Link>
              </MagneticButtonWrap>
              <Link to="/register">
                <Button size="lg" variant="outline">
                  Create account
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <motion.div
          variants={cardVariant}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
        >
          <TiltCard className="h-full">
            <div className="h-full rounded-xl bg-surface border border-border border-t-4 border-t-accent shadow-elevated overflow-hidden">
              <EvaluationPreviewCard {...terminalProps} />
            </div>
          </TiltCard>
        </motion.div>

        <motion.div
          variants={cardVariant}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
        >
          <TiltCard className="h-full">
            <div className="h-full rounded-xl bg-surface border border-border border-t-4 border-t-accent shadow-elevated overflow-hidden">
              <ProfileScorePreviewCard />
            </div>
          </TiltCard>
        </motion.div>

        <motion.div
          variants={cardVariant}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
        >
          <TiltCard className="h-full">
            <div className="h-full rounded-xl bg-surface border border-border border-t-4 border-t-accent shadow-elevated overflow-hidden">
              <InterviewPreviewCard />
            </div>
          </TiltCard>
        </motion.div>
      </div>
    </section>
  );
};

const Landing = () => {
  const { user } = useAuth();
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  const [visibleLines, setVisibleLines] = useState(() =>
    prefersReducedMotion ? SAMPLE_RECORD_LINES.length : 0
  );
  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion);
  const [activeStage, setActiveStage] = useState(0);
  const [activeDimIdx, setActiveDimIdx] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  const { scrollY } = useScroll();
  const bgParallaxY = useTransform(scrollY, [0, 2200], [0, -68]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(min-width: 1024px)');
    const sync = () => setIsDesktop(Boolean(mq.matches));
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setVisibleLines(SAMPLE_RECORD_LINES.length);
      setIsPlaying(false);
      return undefined;
    }
    if (!isPlaying || visibleLines >= SAMPLE_RECORD_LINES.length) return undefined;

    const timer = setInterval(() => {
      setVisibleLines((prev) => {
        const next = prev + 1;
        if (next >= SAMPLE_RECORD_LINES.length) {
          setIsPlaying(false);
          return SAMPLE_RECORD_LINES.length;
        }
        return next;
      });
    }, 125);

    return () => clearInterval(timer);
  }, [isPlaying, visibleLines, prefersReducedMotion]);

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

  const terminalProps = {
    prefersReducedMotion,
    visibleLines,
    isPlaying,
    setIsPlaying,
    handleReplay,
  };

  return (
    <SpotlightSurface className="overflow-x-clip">
      {/* Subtle parallax-drifting dot-grid backdrop (disabled under reduced motion) */}
      <motion.div
        style={prefersReducedMotion ? undefined : { y: bgParallaxY }}
        className="pointer-events-none absolute inset-x-0 -top-8 h-[860px]"
        aria-hidden="true"
      >
        <div className="wm-ambient-grid h-full w-full opacity-60 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
      </motion.div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20 sm:space-y-28 py-8 sm:py-14">
        {/* Hero: Pinned scroll-morph on desktop (when motion allowed), stacked cards on mobile or reduced-motion */}
        {isDesktop && !prefersReducedMotion ? (
          <PinnedHeroDesktop
            user={user}
            dashboardRoute={dashboardRoute}
            terminalProps={terminalProps}
          />
        ) : (
          <StackedHeroFallback
            user={user}
            dashboardRoute={dashboardRoute}
            terminalProps={terminalProps}
            prefersReducedMotion={prefersReducedMotion}
          />
        )}

        {/* Merged Platform Signal & Ecosystem Section */}
        <motion.section
          aria-labelledby="profiles-heading"
          variants={sectionVariant}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="pt-12 border-t border-border space-y-8"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end">
            <div className="lg:col-span-6 space-y-2.5">
              <span className="inline-block font-sans text-xs font-bold text-accent-text uppercase tracking-wider">
                Multi-platform evidence · Synced hourly
              </span>
              <HeadlineWipe
                as="h2"
                id="profiles-heading"
                className="text-balance font-display font-bold text-2xl sm:text-3xl text-foreground"
              >
                Let your coding activity speak for itself
              </HeadlineWipe>
            </div>
            <p className="lg:col-span-6 font-sans text-sm sm:text-base font-medium text-foreground/85 leading-relaxed max-w-prose">
              WorkMark connects your activity on GitHub, Codeforces, LeetCode, CodeChef,
              GeeksforGeeks, and HackerRank alongside graded projects. Your score only reflects the
              accounts you choose to link—leaving a platform unconnected never lowers your rating.
            </p>
          </div>

          <PlatformMarquee />
        </motion.section>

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
            <HeadlineWipe
              as="h2"
              id="workflow-heading"
              className="font-display font-bold text-2xl sm:text-3xl text-foreground"
            >
              From finished work to trusted proof
            </HeadlineWipe>
            <p className="font-sans text-sm sm:text-base font-medium text-foreground/85 leading-relaxed">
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
                        <span className="font-display font-bold text-base text-foreground block">
                          {stage.title}
                        </span>
                        <span className="font-sans text-xs font-medium text-foreground/75 leading-relaxed block">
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
          {/* Left Column: Heading + 7 Grading Parameters */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <HeadlineWipe
                as="h2"
                id="rubric-heading"
                className="font-display font-bold text-2xl sm:text-3xl text-foreground"
              >
                Seven grading dimensions
              </HeadlineWipe>
              <p className="font-sans text-sm sm:text-base font-medium text-foreground/85 leading-relaxed">
                Every submission is graded across seven clear categories—rewarding working solutions,
                clean structure, and solid tests instead of guesswork.
              </p>
            </div>

            <motion.ul
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={VIEWPORT_ONCE}
              className="divide-y divide-border border-t border-b border-border"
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
                  </motion.li>
                );
              })}
            </motion.ul>
          </div>

          {/* Right Column: Large Interactive Pie Chart */}
          <div className="lg:col-span-6 flex items-center justify-center">
            <ChartDrawIn className="relative h-[320px] sm:h-[380px] lg:h-[420px] w-full max-w-[420px] mx-auto">
              {({ isInView }) => (
                <div
                  className="relative h-full w-full"
                  role="img"
                  aria-label="Seven grading categories"
                >
                  {isInView ? (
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
                          innerRadius="54%"
                          outerRadius="92%"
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
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center">
                      <div className="w-72 h-72 rounded-full border-[22px] border-muted" />
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-8">
                    <span
                      className="font-mono text-3xl sm:text-4xl font-bold tabular-nums"
                      style={{
                        color:
                          activeDimIdx !== null
                            ? RUBRIC_PIE_DATA[activeDimIdx]?.colorVar
                            : 'var(--foreground)',
                      }}
                    >
                      {activeDimIdx === null ? <ScoreCountUp value={7} /> : ''}
                    </span>
                    <span className="text-xs sm:text-sm font-mono text-muted-foreground leading-snug max-w-[175px] text-balance">
                      {activeDimIdx !== null
                        ? RUBRIC_PIE_DATA[activeDimIdx]?.name
                        : 'categories'}
                    </span>
                  </div>
                </div>
              )}
            </ChartDrawIn>
          </div>
        </motion.section>

        {/* Restored FAQ Section (Methodology & Trust) */}
        <motion.section
          aria-labelledby="faq-heading"
          variants={sectionVariant}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_ONCE}
          className="pt-12 border-t border-border grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
        >
          <div className="lg:col-span-4 space-y-2.5">
            <HeadlineWipe
              as="h2"
              id="faq-heading"
              className="font-display font-bold text-2xl sm:text-3xl text-foreground"
            >
              Frequently asked questions
            </HeadlineWipe>
            <p className="font-sans text-sm sm:text-base font-medium text-foreground/85 leading-relaxed">
              Clear answers about submissions, scoring, linked coding profiles, and hiring invites.
            </p>
          </div>

          <motion.div
            variants={staggerContainer}
            className="lg:col-span-8 space-y-3"
          >
            {FAQS.map((item, idx) => {
              const expanded = openFaq === idx;
              const panelId = `faq-panel-${idx}`;
              const triggerId = `faq-trigger-${idx}`;
              return (
                <motion.div
                  key={item.q}
                  variants={prefersReducedMotion ? reducedStaggerItem : staggerItem}
                  className={`rounded-xl bg-surface border overflow-hidden transition-[border-color,box-shadow] duration-300 ease-out ${
                    expanded
                      ? 'border-accent/40 shadow-subtle'
                      : 'border-border hover:border-foreground/20'
                  }`}
                >
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpenFaq(expanded ? -1 : idx)}
                    className="w-full min-h-[52px] px-5 py-4 flex items-center justify-between gap-4 text-left font-display font-semibold text-base text-foreground hover:bg-surface-secondary/50 transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-text"
                  >
                    <span>{item.q}</span>
                    <motion.span
                      animate={{ rotate: expanded ? 180 : 0 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.38, ease: EASE_OUT_QUINT }}
                      className={`inline-flex items-center justify-center shrink-0 transition-colors duration-200 ${
                        expanded ? 'text-accent-text' : 'text-muted-foreground'
                      }`}
                      aria-hidden="true"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {expanded && (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        initial={prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : {
                                height: { duration: 0.38, ease: EASE_OUT_QUINT },
                                opacity: { duration: 0.24, ease: 'easeOut' },
                              }
                        }
                        className="overflow-hidden"
                      >
                        <motion.div
                          initial={prefersReducedMotion ? false : { y: -6 }}
                          animate={{ y: 0 }}
                          exit={prefersReducedMotion ? false : { y: -4 }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : { duration: 0.32, ease: EASE_OUT_QUINT }
                          }
                          className="px-5 pb-4 pt-3 text-sm font-sans text-foreground/85 leading-relaxed border-t border-border/60"
                        >
                          {item.a}
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </motion.div>
        </motion.section>
      </div>
    </SpotlightSurface>
  );
};

export default Landing;
