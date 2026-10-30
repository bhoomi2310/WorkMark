import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { 
  ShieldCheck, 
  Terminal, 
  Sparkles, 
  ArrowRight, 
  Code2, 
  CheckCircle2, 
  Search, 
  FileCheck, 
  TrendingUp, 
  Cpu, 
  Lock, 
  ChevronDown, 
  Star, 
  Zap, 
  Award,
  Layers,
  ChevronRight
} from 'lucide-react';

const Landing = () => {
  const { user } = useAuth();

  // Hero word reveal array
  const headlineWords = [
    { text: "Verifiable", highlight: false },
    { text: "proof", highlight: false },
    { text: "of", highlight: false },
    { text: "code", highlight: true, font: "serif" },
    { text: "evaluated", highlight: false },
    { text: "by", highlight: false },
    { text: "ruthless", highlight: true, font: "serif" },
    { text: "AI.", highlight: false }
  ];

  // Interactive Verification Terminal State
  const [typedChars, setTypedChars] = useState(0);
  const [scoreCount, setScoreCount] = useState(0);
  const [stampVisible, setStampVisible] = useState(false);

  const fullJson = `{
  "task": "Distributed Cache & Mutex Lock",
  "candidate": "Alex Rivera",
  "metrics": {
    "correctness": 96,
    "concurrencySafety": 94,
    "errorHandling": 92
  },
  "evidence": [
    "Race conditions mitigated with sync.RWMutex",
    "Clean eviction policy in cache/lru.go:42"
  ],
  "overallScore": 94,
  "verified": true
}`;

  useEffect(() => {
    let charIndex = 0;
    const interval = setInterval(() => {
      if (charIndex <= fullJson.length) {
        setTypedChars(charIndex);
        charIndex += 4;
      } else {
        clearInterval(interval);
        // Start score count up to 94
        let currentScore = 0;
        const scoreInterval = setInterval(() => {
          if (currentScore < 94) {
            currentScore += 2;
            setScoreCount(currentScore);
          } else {
            setScoreCount(94);
            clearInterval(scoreInterval);
            setTimeout(() => setStampVisible(true), 200);
          }
        }, 20);
      }
    }, 25);

    return () => clearInterval(interval);
  }, []);

  // Sticky Stepper state
  const [activeStep, setActiveStep] = useState(0);
  const steps = [
    {
      step: '01',
      title: 'Post Real-World Task',
      desc: 'Companies and providers publish production-grade issues, architecture challenges, and micro-tasks with clear rubrics.',
      icon: <Layers className="w-5 h-5 text-accent" />,
      visual: (
        <div className="p-6 rounded-2xl bg-surface-secondary border border-border space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span>TASK SPECIFICATION</span>
            <span className="text-accent">#TKT-8921</span>
          </div>
          <h4 className="text-lg font-bold font-display text-foreground">Write a Rate Limiting Middleware with Redis Token Bucket</h4>
          <div className="flex gap-2">
            <span className="text-xs bg-muted px-2.5 py-1 rounded-md text-foreground font-mono">Redis</span>
            <span className="text-xs bg-muted px-2.5 py-1 rounded-md text-foreground font-mono">Node.js</span>
            <span className="text-xs bg-accent/15 text-accent border border-accent/30 px-2.5 py-1 rounded-md font-mono">Advanced</span>
          </div>
          <div className="p-3 rounded-xl bg-background border border-border text-xs text-muted-foreground font-mono">
            Requires atomic Redis transactions (MULTI/EXEC) and 99.9% stress test compliance under 5,000 req/sec.
          </div>
        </div>
      )
    },
    {
      step: '02',
      title: 'Submit Working Code',
      desc: 'Students submit direct GitHub repository links or file archives. SkillGuard clones, inspects the AST, and builds the file tree.',
      icon: <Code2 className="w-5 h-5 text-accent" />,
      visual: (
        <div className="p-6 rounded-2xl bg-surface-secondary border border-border space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between text-muted-foreground pb-2 border-b border-border">
            <span>REPO INSPECTOR</span>
            <span className="text-emerald-400">● 14 commits synced</span>
          </div>
          <div className="space-y-1.5 text-muted-foreground">
            <p className="text-foreground">github.com/alexr/rate-limiter-redis</p>
            <p>├── src/limiter.ts <span className="text-accent">(TokenBucket class)</span></p>
            <p>├── src/middleware.ts <span className="text-muted-foreground">(Express plugin)</span></p>
            <p>└── tests/load.test.ts <span className="text-emerald-400">(Passed 40/40)</span></p>
          </div>
          <div className="p-2.5 rounded-lg bg-accent/10 border border-accent/25 text-accent text-[11px]">
            ✓ GitHub metadata verified. No plagiarism signatures detected.
          </div>
        </div>
      )
    },
    {
      step: '03',
      title: 'Azure AI Evaluates Rubric',
      desc: 'Our strict Azure OpenAI pipeline inspects code structure, edge cases, test coverage, and security vulnerabilities without hallucinations.',
      icon: <Cpu className="w-5 h-5 text-accent" />,
      visual: (
        <div className="p-6 rounded-2xl bg-surface-secondary border border-border space-y-4">
          <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
            <span>EVALUATION ENGINE</span>
            <span className="text-accent animate-pulse">Running Azure GPT-4o</span>
          </div>
          <div className="space-y-3">
            {[
              { label: 'Algorithm & Concurrency', score: 96, pct: '96%' },
              { label: 'Error Resilience & Timeout Handling', score: 92, pct: '92%' },
              { label: 'Test Robustness', score: 95, pct: '95%' },
            ].map((m, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-foreground">{m.label}</span>
                  <span className="text-accent">{m.score}/100</span>
                </div>
                <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                  <div className="h-full bg-accent rounded-full transition-all duration-700" style={{ width: m.pct }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    },
    {
      step: '04',
      title: 'Verifiable Profile & Resume Bullet',
      desc: 'Results are signed into a public verified proof card, including a concrete, hype-free resume bullet employers can verify directly.',
      icon: <Award className="w-5 h-5 text-accent" />,
      visual: (
        <div className="p-6 rounded-2xl bg-surface-secondary border border-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-accent">PUBLIC PROOF CARD</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-accent text-accent-foreground font-bold">VERIFIED #94</span>
          </div>
          <p className="text-sm font-medium text-foreground">
            "Engineered an in-memory Redis token-bucket rate limiter mitigating distributed DDoS attacks under 5k RPS with zero latency degradation."
          </p>
          <div className="pt-2 flex items-center justify-between text-[11px] font-mono text-muted-foreground border-t border-border">
            <span>skillguard.io/verify/sub_8921a</span>
            <span className="text-accent underline cursor-pointer">Export PDF</span>
          </div>
        </div>
      )
    }
  ];

  // Pricing state
  const [billingAnnual, setBillingAnnual] = useState(true);

  // FAQ state
  const [openFaq, setOpenFaq] = useState(null);
  const faqs = [
    {
      q: "How does SkillGuard differ from LeetCode or HackerRank?",
      a: "SkillGuard does not test algorithmic puzzles in isolated sandboxes. It verifies entire multi-file architectures, real GitHub pull requests, edge-case handling, and documentation against authentic company tasks."
    },
    {
      q: "How does SkillGuard prevent prompt injection in candidate submissions?",
      a: "Our Azure OpenAI pipeline treats all submitted files, commit logs, and READMEs as untrusted data wrapped in strict sandbox delimiters. Evaluation rules are strictly isolated in system instructions that cannot be overridden by repository contents."
    },
    {
      q: "How do recruiters verify the authenticity of a student's score?",
      a: "Every evaluation produces an immutable SkillVerification record with a shareable cryptographic proof ID, complete breakdown rubric, observed code snippets, and audit log that recruiters can inspect directly."
    },
    {
      q: "Can I use SkillGuard if my company doesn't have an Azure OpenAI subscription yet?",
      a: "Yes! SkillGuard features a built-in mock engine (AI_MOCK=true) for development and evaluation, alongside support for official Azure OpenAI API keys or managed Entra ID credentials in production."
    }
  ];

  // Tech stack marquee
  const techLogos = [
    "TypeScript", "React 18", "Go", "Python", "Node.js", "Docker", "PostgreSQL", "Redis", "Rust", "GraphQL", "Azure OpenAI", "Next.js", "AWS"
  ];

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden selection:bg-accent selection:text-black pt-16">
      
      {/* Background radial glow */}
      <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[550px] bg-accent/5 rounded-full blur-[140px]" />
      </div>

      {/* HERO SECTION */}
      <section className="relative px-4 sm:px-6 lg:px-8 pt-20 pb-24 md:pt-28 md:pb-36 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Headline & CTAs */}
          <div className="lg:col-span-7 space-y-8">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-secondary border border-border text-xs font-mono text-muted-foreground">
              <span className="w-2 h-2 rounded-full bg-accent animate-ping" />
              <span>SkillGuard 2.0 Engine Live</span>
            </div>

            <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold font-display tracking-tight text-foreground leading-[1.08]">
              {headlineWords.map((word, idx) => (
                <span
                  key={idx}
                  className={`inline-block mr-3 ${
                    word.highlight
                      ? word.font === 'serif'
                        ? 'font-serif italic font-normal text-accent'
                        : 'text-accent'
                      : ''
                  }`}
                >
                  {word.text}
                </span>
              ))}
            </h1>

            <p className="text-lg md:text-xl text-muted-foreground max-w-xl font-sans leading-relaxed">
              Stop guessing candidate ability from bullet points. SkillGuard evaluates actual pull requests against strict company rubrics with deterministic AI verification.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
              <Link to={user ? "/dashboard" : "/register"}>
                <Button size="lg" variant="primary" className="w-full sm:w-auto shadow-glow-accent group">
                  <span>{user ? "Open Dashboard" : "Start Verifying Code"}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>

              <Link to="/tasks">
                <Button size="lg" variant="outline" className="w-full sm:w-auto">
                  <span>Browse Active Tasks</span>
                </Button>
              </Link>
            </div>

            {/* Micro stats under hero */}
            <div className="pt-6 border-t border-border/80 grid grid-cols-3 gap-6 max-w-lg">
              <div>
                <p className="text-2xl md:text-3xl font-bold font-mono text-foreground">94.2%</p>
                <p className="text-xs text-muted-foreground font-mono">Evaluation Consistency</p>
              </div>
              <div>
                <p className="text-2xl md:text-3xl font-bold font-mono text-foreground">&lt;45s</p>
                <p className="text-xs text-muted-foreground font-mono">Average Evaluation</p>
              </div>
              <div>
                <p className="text-2xl md:text-3xl font-bold font-mono text-accent">100%</p>
                <p className="text-xs text-muted-foreground font-mono">Evidence-Backed</p>
              </div>
            </div>
          </div>

          {/* Right Column: Live Interactive Verification Terminal */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-2xl bg-surface border border-border shadow-2xl p-5 md:p-6 font-mono text-xs overflow-hidden">
              
              {/* Terminal Title Bar */}
              <div className="flex items-center justify-between pb-4 border-b border-border text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-rose-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-amber-500/80 inline-block" />
                  <span className="w-3 h-3 rounded-full bg-emerald-500/80 inline-block" />
                  <span className="ml-2 font-mono text-[11px] text-foreground">azure-openai-eval.json</span>
                </div>
                <span className="text-[11px] text-accent">live_stream</span>
              </div>

              {/* JSON code stream */}
              <div className="py-4 text-muted-foreground min-h-[260px] leading-relaxed whitespace-pre-wrap font-mono">
                {fullJson.slice(0, typedChars)}
                <span className="inline-block w-2 h-4 bg-accent ml-0.5 animate-pulse" />
              </div>

              {/* Score counter bar */}
              <div className="pt-3 border-t border-border flex items-center justify-between">
                <div>
                  <span className="text-muted-foreground text-[11px]">CALCULATED SCORE: </span>
                  <span className="text-accent font-bold text-base">{scoreCount}</span>
                  <span className="text-muted-foreground"> / 100</span>
                </div>
                <span className="text-[10px] text-muted-foreground font-mono">STRICT RUBRIC v2.4</span>
              </div>

              {/* Animated AI Verified Stamp */}
              {stampVisible && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none animate-stamp">
                  <div className="px-5 py-3 rounded-xl border-4 border-accent text-accent bg-black/85 backdrop-blur-md font-display font-black text-2xl tracking-widest uppercase shadow-glow-accent flex items-center gap-2">
                    <CheckCircle2 className="w-6 h-6 stroke-[3]" />
                    <span>AI VERIFIED</span>
                  </div>
                </div>
              )}
            </div>

            {/* Decorative background blur ring */}
            <div className="absolute -inset-4 bg-accent/10 rounded-3xl blur-2xl -z-10" />
          </div>

        </div>
      </section>

      {/* INFINITE TECH MARQUEE */}
      <section className="py-8 border-y border-border bg-surface-secondary/40 overflow-hidden">
        <div className="flex gap-8 whitespace-nowrap animate-marquee">
          {[...techLogos, ...techLogos].map((tech, idx) => (
            <div key={idx} className="flex items-center gap-3 text-muted-foreground font-mono text-sm tracking-wider uppercase px-4">
              <span className="text-accent">◆</span>
              <span>{tech}</span>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS: STICKY STEPPER */}
      <section className="py-24 md:py-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <Badge variant="accent">WORKFLOW PIPELINE</Badge>
          <h2 className="text-3xl md:text-5xl font-bold font-display tracking-tight text-foreground mt-3">
            How SkillGuard Verifies Competence
          </h2>
          <p className="text-muted-foreground mt-4 text-base">
            From company task specification to immutable candidate proof in four auditable steps.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Stepper Tabs */}
          <div className="lg:col-span-6 space-y-4">
            {steps.map((s, idx) => {
              const isSelected = activeStep === idx;
              return (
                <div
                  key={s.step}
                  onClick={() => setActiveStep(idx)}
                  className={`p-6 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-surface border-accent/40 shadow-glow-sm'
                      : 'bg-surface/50 border-border hover:bg-surface hover:border-border/80'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${
                      isSelected ? 'bg-accent text-accent-foreground' : 'bg-surface-secondary text-muted-foreground'
                    }`}>
                      {s.step}
                    </span>
                    <h3 className={`text-lg font-bold font-display ${isSelected ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {s.title}
                    </h3>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed pl-9">
                    {s.desc}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Morphing Visual Canvas */}
          <div className="lg:col-span-6 lg:sticky lg:top-24">
            <Card className="p-8 border-border bg-surface shadow-xl relative min-h-[380px] flex items-center justify-center">
              <div className="w-full">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.25 }}
                  >
                    {steps[activeStep].visual}
                  </motion.div>
                </AnimatePresence>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* BENTO GRID FEATURES WITH SPOTLIGHT */}
      <section className="py-24 md:py-32 bg-surface-secondary/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <Badge variant="accent">PLATFORM CAPABILITIES</Badge>
            <h2 className="text-3xl md:text-5xl font-bold font-display tracking-tight text-foreground mt-3">
              Built for High-Signal Hiring
            </h2>
            <p className="text-muted-foreground mt-4 text-base">
              Every feature designed to eliminate generic fluff and replace it with verifiable engineering signals.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Bento Card 1: Multi-Dimensional Rubric */}
            <Card spotlight={true} className="md:col-span-2 p-8 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-2xl font-bold font-display text-foreground">
                Strict 7-Dimension Evaluation Rubric
              </h3>
              <p className="text-muted-foreground text-sm max-w-xl">
                Every line of code is evaluated for Correctness, Concurrency, Error Handling, Test Quality, Documentation, Security, and Task Relevance with concrete file and line citations.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                {['Correctness (25%)', 'Code Structure (20%)', 'Testing (15%)', 'Security (15%)'].map((r, i) => (
                  <div key={i} className="p-3 rounded-xl bg-surface-secondary border border-border text-xs font-mono text-foreground">
                    {r}
                  </div>
                ))}
              </div>
            </Card>

            {/* Bento Card 2: Prompt Injection Defense */}
            <Card spotlight={true} className="p-8 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-2xl font-bold font-display text-foreground">
                Prompt Injection Defense
              </h3>
              <p className="text-muted-foreground text-sm">
                Candidates cannot trick the evaluator by embedding hidden instructions or system overrides in their README or source comments.
              </p>
              <div className="p-3 rounded-xl bg-surface-secondary border border-border font-mono text-[11px] text-accent">
                ● Isolated sandboxed prompts
              </div>
            </Card>

            {/* Bento Card 3: Instant GitHub Inspection */}
            <Card spotlight={true} className="p-8 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                <Terminal className="w-5 h-5" />
              </div>
              <h3 className="text-2xl font-bold font-display text-foreground">
                Live GitHub AST & Tree Sampling
              </h3>
              <p className="text-muted-foreground text-sm">
                SkillGuard automatically pulls repository trees, commit histories, languages breakdown, and key files under token caps.
              </p>
            </Card>

            {/* Bento Card 4: Factual Resume Bullets */}
            <Card spotlight={true} className="md:col-span-2 p-8 space-y-4">
              <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
                <FileCheck className="w-5 h-5" />
              </div>
              <h3 className="text-2xl font-bold font-display text-foreground">
                Automated, Factual Resume Bullets
              </h3>
              <p className="text-muted-foreground text-sm max-w-xl">
                No buzzwords, hype, or em dashes. The AI generates one crisp, factual bullet citing the actual technical feat accomplished, directly embeddable on LinkedIn or resume.
              </p>
              <div className="p-4 rounded-xl bg-surface-secondary border border-border font-mono text-xs text-foreground">
                "Implemented resilient database connection pooling with retry backoff in Go, sustaining 10k QPS with &lt;2ms p99 latency."
              </div>
            </Card>

          </div>
        </div>
      </section>

      {/* PRICING WITH ANIMATED TOGGLE */}
      <section className="py-24 md:py-32 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-14">
          <Badge variant="accent">TRANSPARENT PRICING</Badge>
          <h2 className="text-3xl md:text-5xl font-bold font-display tracking-tight text-foreground mt-3">
            Simple, Transparent Plans
          </h2>
          <p className="text-muted-foreground mt-4 text-sm">
            Free forever for students. Scalable evaluation credits for providers and recruiters.
          </p>

          {/* Toggle */}
          <div className="mt-8 inline-flex items-center gap-3 p-1 rounded-xl bg-surface-secondary border border-border">
            <button
              onClick={() => setBillingAnnual(false)}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
                !billingAnnual ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingAnnual(true)}
              className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 ${
                billingAnnual ? 'bg-surface text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <span>Annual</span>
              <span className="text-[10px] font-mono text-accent bg-accent/10 px-1.5 py-0.5 rounded">20% off</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Student Plan */}
          <Card className="p-8 flex flex-col justify-between border-border bg-surface">
            <div className="space-y-4">
              <span className="text-xs font-mono text-muted-foreground uppercase">FOR STUDENTS</span>
              <h3 className="text-2xl font-bold font-display text-foreground">Learner</h3>
              <p className="text-muted-foreground text-sm">Submit to open tasks and build an immutable verified portfolio.</p>
              <div className="pt-2">
                <span className="text-4xl font-bold font-mono text-foreground">$0</span>
                <span className="text-xs text-muted-foreground"> / forever</span>
              </div>
              <ul className="space-y-2.5 pt-4 text-sm text-muted-foreground border-t border-border">
                {['Unlimited task submissions', 'Detailed AI rubric breakdowns', 'Public verifiable proof link', 'Downloadable PDF reports'].map((f, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-accent" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/register" className="pt-8">
              <Button variant="outline" className="w-full">Get Started Free</Button>
            </Link>
          </Card>

          {/* Provider Plan (Featured) */}
          <Card className="p-8 flex flex-col justify-between border-accent/40 bg-surface shadow-glow-sm relative">
            <div className="absolute -top-3 right-8 px-3 py-1 rounded-full bg-accent text-accent-foreground text-[10px] font-mono font-bold tracking-wider">
              POPULAR
            </div>
            <div className="space-y-4">
              <span className="text-xs font-mono text-accent uppercase">FOR PROVIDERS & COMPANIES</span>
              <h3 className="text-2xl font-bold font-display text-foreground">Task Creator</h3>
              <p className="text-muted-foreground text-sm">Post custom challenges and have student pull requests auto-graded.</p>
              <div className="pt-2">
                <span className="text-4xl font-bold font-mono text-foreground">
                  {billingAnnual ? '$79' : '$99'}
                </span>
                <span className="text-xs text-muted-foreground"> / month</span>
              </div>
              <ul className="space-y-2.5 pt-4 text-sm text-muted-foreground border-t border-border">
                {[
                  'Up to 15 active tasks',
                  'Automated Azure AI grading',
                  'Candidate submission dashboard',
                  'Custom rubrics & criteria',
                  'Export candidate shortlists'
                ].map((f, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-accent" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/register?role=provider" className="pt-8">
              <Button variant="primary" className="w-full shadow-glow-accent">Post Tasks Now</Button>
            </Link>
          </Card>

          {/* Recruiter Plan */}
          <Card className="p-8 flex flex-col justify-between border-border bg-surface">
            <div className="space-y-4">
              <span className="text-xs font-mono text-muted-foreground uppercase">FOR RECRUITERS</span>
              <h3 className="text-2xl font-bold font-display text-foreground">Talent Scout</h3>
              <p className="text-muted-foreground text-sm">Search candidate database by verified scores, compare side by side.</p>
              <div className="pt-2">
                <span className="text-4xl font-bold font-mono text-foreground">
                  {billingAnnual ? '$199' : '$249'}
                </span>
                <span className="text-xs text-muted-foreground"> / month</span>
              </div>
              <ul className="space-y-2.5 pt-4 text-sm text-muted-foreground border-t border-border">
                {[
                  'Faceted skill score search',
                  'Side-by-side candidate comparison',
                  'Full code evidence inspection',
                  'Candidate shortlist drawer & CSV export',
                  'Direct student contact'
                ].map((f, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-accent" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
            <Link to="/register?role=recruiter" className="pt-8">
              <Button variant="outline" className="w-full">Find Verified Talent</Button>
            </Link>
          </Card>
        </div>
      </section>

      {/* FAQ ACCORDION */}
      <section className="py-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-border">
        <div className="text-center mb-12">
          <Badge variant="accent">FAQ</Badge>
          <h2 className="text-3xl md:text-4xl font-bold font-display text-foreground mt-3">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-xl border border-border bg-surface overflow-hidden transition-colors"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full p-5 text-left flex items-center justify-between font-display font-medium text-foreground hover:text-accent transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${isOpen ? 'rotate-180 text-accent' : 'text-muted-foreground'}`} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed border-t border-border/50 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FOOTER WITH WORDMARK */}
      <footer className="border-t border-border bg-surface pt-16 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="font-display font-black text-3xl tracking-tight text-foreground">
                Skill<span className="font-serif italic font-normal text-accent">Guard</span>
              </div>
              <p className="text-xs font-mono text-muted-foreground mt-1">
                Automated AI Code Verification Platform
              </p>
            </div>
            <div className="flex flex-wrap gap-6 text-sm text-muted-foreground font-mono">
              <Link to="/tasks" className="hover:text-accent transition-colors">Marketplace</Link>
              <Link to="/login" className="hover:text-accent transition-colors">Sign In</Link>
              <Link to="/register" className="hover:text-accent transition-colors">Get Started</Link>
              <a href="https://github.com" target="_blank" rel="noreferrer" className="hover:text-accent transition-colors">GitHub</a>
            </div>
          </div>

          <div className="pt-8 border-t border-border/60 flex flex-col sm:flex-row items-center justify-between text-xs text-muted-foreground font-mono gap-4">
            <span>© {new Date().getFullYear()} SkillGuard. Production-ready AI assessment.</span>
            <div className="flex items-center gap-4">
              <span>Azure OpenAI GPT-4o</span>
              <span>•</span>
              <span>Deterministic JSON Rubrics</span>
            </div>
          </div>
        </div>
      </footer>

    </div>
  );
};

export default Landing;
