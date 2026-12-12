# WorkMark — Verifiable Proof of Code & AI Skill Verification

A full-stack MERN platform bridging micro-internship engineering challenges and AI-powered code evaluation using strict deterministic rubrics, multi-platform developer scoring, and verifiable public credentials.

---

## Key Highlights & Architecture

- **Editorial Design System**: Warm stone light theme (`#F7F6F2`) and dark slate mode, deep navy accent (`#0F4C81`), `Bricolage Grotesque` / `Source Serif 4` / `Public Sans` / `JetBrains Mono` typography, and CSS variable tokens.
- **Interactive Landing & Motion**: Scroll-driven 3-scene hero narrative (`Evaluation`, `Profile Score`, `Interview`), interactive 7-dimension rubric donut chart, real-brand platform marquee, custom `WorkMarkLoader` SVG trace animation, cursor spotlight, and global `Cmd+K` / `Ctrl+K` command palette — all with `prefers-reduced-motion` fallbacks.
- **Multi-Provider AI Evaluation Chain (`Azure OpenAI -> Google Gemini -> NVIDIA Nemotron`)**:
  - **Sequential Failover**: Tries providers in configurable `AI_PROVIDER_ORDER` (one active provider per evaluation job) with per-provider circuit-breaker cooldowns and audit logging (`evaluationProvider` + `evaluationProviderAttempts` stored on `SkillVerification`).
  - **Strict Structured Outputs**: Azure OpenAI (`response_format: json_schema`, `strict: true`), Google Gemini (`@google/genai` controlled JSON schema), and NVIDIA NIM Nemotron Ultra (strict JSON prompt + single Zod-validated repair retry), all normalized to a shared Zod schema.
  - **Startup Fail-Fast**: Validates required credentials for every configured provider on server boot outside `NODE_ENV=test` (`AI_MOCK=true` is restricted strictly to automated tests).
  - **Prompt-Injection Defense**: Submitted source files and READMEs are isolated in `<UNTRUSTED_SUBMISSION_CODE>` blocks with sanitization.
- **Robust Async Evaluation Queue**: Concurrency-limited in-process queue (`pending` -> `evaluating` -> `evaluated` / `failed`) with retries, timeouts, and automatic orphaned-job recovery on boot.
- **GitHub Code Inspector**: Fetches file trees, commit frequency, language breakdown, and samples key source files cleanly (supports optional `GITHUB_TOKEN` for higher rate limits).
- **Gemini AI Assistant**: Floating `WorkMark Assistant` chat widget (`POST /api/chat`) powered by Gemini to answer user questions about challenges, evaluation methodology, and platform workflows.
- **Three Role-Based Workspaces**:
  - **Student Portal**: Latest scorecard snapshot, verified skill radar & credential pins, multi-platform Connected Profiles & category score donut (`Verified Work`, `Dev / AI / ML`, `DSA`), live evaluation polling, interview booking, external OA/task invite tracking, and printable PDF certificates.
  - **Evaluator & Talent Search Suite**: 3-step challenge creator (`EvaluatorTaskWizard`), candidate submission review (`EvaluatorSubmissions`), faceted talent search (`RecruiterSearch`) with head-to-head category comparison and CSV export, direct interview invites with inline proposed time options, and assessment link invites (WorkMark challenges + external OAs such as HackerRank).
  - **Admin Console**: Platform-wide user management (role filters & deletion with safety guards), paginated submission audit, task moderation, and live AI provider health/cooldown monitoring.
- **Provider-Based Email Delivery**: Supports `EMAIL_PROVIDER=smtp` (Gmail / standard SMTP for local development) and `EMAIL_PROVIDER=resend` (Resend HTTPS API for Render/cloud deployments where SMTP ports may be blocked), with bounded retries, timeouts, and sanitized error logging.
- **Authentication**: Email/password JWT auth, Google Identity Services OAuth, and LinkedIn OpenID Connect OAuth.

---

## Tech Stack

### Frontend
- **React 18** + **Vite 7**
- **Tailwind CSS** with dark/light mode CSS variables
- **framer-motion** for scroll narrative, draw-in charts, and reduced-motion-safe interactions
- **cmdk** for `Cmd+K` command palette
- **sonner** for toast notifications
- **Recharts** for skill radar & category donut visualizations
- **jsPDF** & **html2canvas** for PDF certificate exports

### Backend
- **Node.js** + **Express.js** (ES Modules)
- **MongoDB** + **Mongoose** with indexes and connection caching
- **OpenAI SDK** (`openai`, Azure OpenAI + NVIDIA NIM endpoints) & **Google GenAI SDK** (`@google/genai`)
- **google-auth-library** (Google ID token verification)
- **Nodemailer** & **Axios** (SMTP and Resend HTTPS email delivery)
- **Zod** for runtime evaluation schema validation
- **Helmet**, **express-rate-limit**, **CORS**, **morgan**, and **Multer**

---

## Quick Start

### 1. Install Dependencies
```bash
# Install Backend
cd backend && npm install

# Install Frontend
cd ../frontend && npm install
```

### 2. Configure Environment Files
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Configure `MONGODB_URI`, `JWT_SECRET`, and live credentials for the providers listed in `AI_PROVIDER_ORDER` in `backend/.env` (when running outside `NODE_ENV=test`, the server checks AI provider keys on startup). Configure `EMAIL_PROVIDER` (`smtp` or `resend`), `EMAIL_FROM`, and matching email credentials for notifications.

### 3. Seed Demo Data & Challenges
```bash
cd backend
npm run seed:demo
```
This resets demo records and seeds:
- **Student**: `student@demo.com` / `demo123`
- **Evaluator** (*Vanguard Cloud Systems*): `evaluator@demo.com` / `demo123` (plus partner company evaluators across *Vertex AI Labs*, *Lattice Data Studio*, *PixelCraft Web*, *SignalGrid Systems*, and *Northstar Commerce*)
- **Admin**: `admin@demo.com` / `demo123`
- **20 Challenges** across distributed systems, HTML/CSS, System Design, Agentic AI, ML, AI-assisted debugging, and beginner starter tasks.

*(Individual idempotent seeders are also available without wiping existing data: `npm run seed:aiml`, `npm run seed:domains`, `npm run seed:debug`, `npm run seed:starter`, `npm run seed:companies`.)*

### 4. Run Development Servers
```bash
# Terminal 1 (Backend - defaults to Port 5001 in backend/.env.example):
cd backend
npm run dev

# Terminal 2 (Frontend - Port 3000):
cd frontend
npm run dev
```

### 5. Run Tests & Production Build
```bash
# Backend unit & integration tests (uses NODE_ENV=test deterministic fixtures)
cd backend && npm test

# Frontend production bundle
cd frontend && npm run build
```

---

## Repository Structure

```text
WorkMark/
├── backend/
│   ├── config/
│   │   └── database.js                    # Cached MongoDB connection
│   ├── controllers/
│   │   ├── adminController.js             # Admin submissions, users & AI status
│   │   ├── authController.js              # Register, login, Google & LinkedIn OAuth
│   │   ├── chatController.js              # Gemini AI assistant endpoint
│   │   ├── inviteController.js            # WorkMark & external OA invite lifecycle
│   │   ├── profileIntegrationController.js# Connected external coding profiles
│   │   ├── recruiterController.js         # Candidate search, comparison & export
│   │   ├── schedulingController.js        # Direct interview requests & slot booking
│   │   ├── submissionController.js        # GitHub/ZIP submissions & queue trigger
│   │   └── taskController.js              # Challenge CRUD & evaluator filtering
│   ├── middleware/
│   │   ├── auth.js                        # JWT verification & role authorization
│   │   └── errorHandler.js                # Centralized Express error handler
│   ├── models/
│   │   ├── AssessmentInvite.js
│   │   ├── CategoryScore.js
│   │   ├── ConnectedProfile.js
│   │   ├── Interview.js
│   │   ├── InterviewSlot.js
│   │   ├── SkillVerification.js
│   │   ├── Submission.js
│   │   ├── Task.js
│   │   └── User.js
│   ├── routes/
│   │   ├── adminRoutes.js
│   │   ├── authRoutes.js
│   │   ├── chatRoutes.js
│   │   ├── inviteRoutes.js
│   │   ├── profileRoutes.js
│   │   ├── recruiterRoutes.js
│   │   ├── schedulingRoutes.js
│   │   ├── submissionRoutes.js
│   │   ├── taskRoutes.js
│   │   └── userRoutes.js
│   ├── scripts/
│   │   ├── seedDemoUsers.js               # Full demo users, companies & 20 challenges
│   │   ├── seedAiMlChallenges.js          # Beginner Agentic AI & ML challenges
│   │   ├── seedHtmlSystemDesignChallenges.js # HTML/CSS & System Design challenges
│   │   ├── seedDebuggingChallenges.js     # AI-assisted codebase debugging challenges
│   │   ├── seedStarterChallenges.js       # Plain-language beginner starter tasks
│   │   ├── seedPartnerCompanies.js        # Multi-company evaluator partner setup
│   │   └── testBackend.js
│   ├── services/
│   │   ├── connectors/                    # GitHub, Codeforces, LeetCode, CodeChef, GfG, HackerRank
│   │   ├── aiProviderOrchestrator.js      # Sequential fallback + circuit breaker
│   │   ├── azureOpenAI.js                 # Azure OpenAI evaluator + Zod schema
│   │   ├── geminiEvaluator.js             # Gemini controlled-JSON evaluator
│   │   ├── nemotronEvaluator.js           # NVIDIA NIM Nemotron + repair retry
│   │   ├── categoryScoringService.js      # Category formulas & cumulative score
│   │   ├── emailService.js                # SMTP (Gmail) & Resend HTTPS delivery
│   │   ├── evaluationQueue.js             # Async worker queue & startup recovery
│   │   ├── githubService.js               # Repo inspection & code sampling
│   │   └── profileSyncService.js          # Hourly profile sync scheduler
│   ├── tests/                             # Node test runner unit & route tests
│   ├── Dockerfile                         # Containerized backend image (Render/Docker)
│   ├── server.js                          # Express entrypoint
│   └── vercel.json                        # Optional serverless config
│
├── frontend/
│   ├── public/
│   │   └── favicon.svg                    # WorkMark SVG mark
│   ├── src/
│   │   ├── assets/                        # Local brand logo assets
│   │   ├── components/
│   │   │   ├── ui/                        # Button, Badge, Card, CommandPalette, GithubIcon
│   │   │   ├── CategoryScoreDonut.jsx     # Cumulative score & category breakdown donut
│   │   │   ├── ChatWidget.jsx             # Gemini AI Assistant widget
│   │   │   ├── ConnectedProfilesSection.jsx # Profile linking & manual sync controls
│   │   │   ├── Logo.jsx                   # WorkMark brand mark
│   │   │   ├── MotionPrimitives.jsx       # Shared Framer Motion reveals & marquee
│   │   │   ├── Navbar.jsx                 # Navigation, theme toggle & Cmd+K trigger
│   │   │   ├── OAuthButtons.jsx           # Google GSI & LinkedIn OAuth buttons
│   │   │   ├── PlatformLogos.jsx          # SVG & bundled platform icons
│   │   │   ├── PrivateRoute.jsx           # Role-based route guard
│   │   │   ├── SchedulingInviteModals.jsx # Interview invite & assessment link modals
│   │   │   └── WorkMarkLoader.jsx         # Branded SVG trace & rubric loader
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── pages/
│   │   │   ├── Landing.jsx                # Pinned-scroll hero, rubric donut & FAQ
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── LinkedInCallback.jsx
│   │   │   ├── AccountSettings.jsx
│   │   │   ├── StudentDashboard.jsx
│   │   │   ├── TaskMarketplace.jsx
│   │   │   ├── TaskDetail.jsx
│   │   │   ├── SubmissionForm.jsx
│   │   │   ├── EvaluationResult.jsx
│   │   │   ├── PublicVerify.jsx
│   │   │   ├── EvaluatorDashboard.jsx
│   │   │   ├── EvaluatorTaskWizard.jsx
│   │   │   ├── EvaluatorSubmissions.jsx
│   │   │   ├── RecruiterSearch.jsx
│   │   │   ├── StudentProfile.jsx
│   │   │   ├── SchedulingWorkspace.jsx
│   │   │   ├── AcceptInvite.jsx
│   │   │   └── AdminDashboard.jsx
│   │   ├── services/
│   │   │   └── api.js                     # Centralized Axios client
│   │   ├── App.jsx
│   │   └── index.css
│   └── tailwind.config.js
│
├── vercel.json                            # Root Vercel frontend build & headers config
├── DEPLOYMENT.md                          # Render & Vercel deployment guide
└── SETUP_CHECKLIST.md                     # Environment setup checklist
```

---

## Multi-Platform Profile Aggregation & Category Scoring Formulas

WorkMark computes four underlying backend category scores (`0–100` each) alongside a normalized **Cumulative Score** and **Score Coverage %**, configured via environment weights (and surfaced in the UI as **Verified Work**, **Dev / AI / ML**, and **DSA**):

- Default category weights (`backend/.env`):
  - `SCORE_WEIGHT_DEV=0.25` (25%)
  - `SCORE_WEIGHT_DSA=0.25` (25%)
  - `SCORE_WEIGHT_VERIFIED_WORK=0.40` (40%)
  - `SCORE_WEIGHT_ML_AI=0.10` (10%)

### Integration Tiers & Sync Frequency (`PROFILE_SYNC_INTERVAL_HOURS=1`)
- **Tier A (Official REST APIs)**: `github`, `codeforces`
- **Tier B (Best-Effort Read-Only Public Endpoints / HTML, Cached, No Cookies/Auth)**: `leetcode`, `codechef`, `geeksforgeeks`, `hackerrank` (labeled best-effort in UI; gracefully degrade to `"Unavailable, last checked <time>"`)
- **Tier C (Link-Only, 0% Weight)**: `neetcode`, `codolio`, `linkedin`
- **Sync Schedule**: Tier A/B profiles automatically re-sync **every 1 hour** (`PROFILE_SYNC_INTERVAL_HOURS=1`) with manual `"Sync now"` / `"Sync all"` triggers rate-limited to once every **5 minutes** per user per platform.

### Category Formulas (`backend/services/categoryScoringService.js`)
1. **Development (`dev`, 0–100)** — requires synced **GitHub** metrics (`status === 'connected'`):
   - Repository breadth (`0–25`): `25 * min(1, log10(1 + publicRepos) / log10(26))`
   - Recent activity (`0–35`): `20 * min(1, activeReposLast90d / 5) + 15 * min(1, recentPushEvents90d / 30)`
   - Community validation (`0–20`): `20 * min(1, log10(1 + totalStars) / log10(51))`
   - Language breadth (`0–20`): `20 * min(1, distinctTopLanguages / 5)`
2. **DSA (`dsa`, 0–100)** — normalized across connected Tier A/B DSA platforms (**weights always sum to 100%** across connected platforms):
   - **Codeforces (`30%` nominal, ceiling `100`)**: `MIN(100, 60 * MIN(1, MAX(0, MAX(rating, maxRating) - 600) / 1400) + 40 * MIN(1, (under1200 * 0.5 + d1200_1599 * 1.2 + d1600_1999 * 2.0 + d2000_plus * 3.0 + unrated * 0.7) / 250))`
   - **LeetCode (`30%` nominal, ceiling `100`)**: `MIN(100, 75 * MIN(1, (easySolved * 0.5 + mediumSolved * 1.5 + hardSolved * 3.0) / 350) + (contestRating > 0 ? 25 * MIN(1, MAX(0, contestRating - 1200) / 900) : 10 * MIN(1, totalSolved / 300)))`
   - **CodeChef (`15%` nominal, ceiling `100`)**: `MIN(100, 55 * MIN(1, MAX(0, MAX(rating, highestRating) - 1000) / 1200) + 25 * MIN(1, stars / 6) + 20 * MIN(1, totalSolved / 400))`
   - **GeeksforGeeks (`15%` nominal, ceiling `100`)**: `MIN(100, 55 * MIN(1, codingScore / 1500) + 35 * MIN(1, totalProblemsSolved / 450) + 10 * MIN(1, podLongestStreak / 30))`
   - **HackerRank (`10%` nominal, ceiling `100`)**: `MIN(100, 45 * MIN(1, problemSolvingStars / 6) + 35 * MIN(1, problemSolvingSolved / 150) + 20 * MIN(1, totalBadgeSolved / 300))`
   - **Renormalization**: `DSA Score = round(sum(platformScore[p] * nominalWeight[p]) / sum(nominalWeight[p] for connected DSA platforms))`
3. **Verified Work (`verified_work`, 0–100)** — derived strictly from evaluated WorkMark `SkillVerification` scores (`round(mean(overallScore))`).
4. **ML/AI (`ml_ai`, 0–100)** — **Option 1**:
   - Primary (`80%` when both signals exist, `100%` when WorkMark-only): mean `overallScore` across evaluated WorkMark challenges tagged with ML/AI skills/topics.
   - Supplementary (`20%` when WorkMark ML/AI tasks also exist): verifiable GitHub Python/Jupyter non-fork repositories matching ML topics/keywords.
   - **Cap**: If only GitHub ML/AI repos exist with zero evaluated ML/AI WorkMark tasks, the `ml_ai` category score is capped at `45/100`.
5. **Insufficient Data & Cumulative Normalization**:
   - Unconnected or unavailable categories record `score: null` (`status: 'insufficient_data'`) and are never fabricated as `0`.
   - `coveragePercent = round(sum(weights[c] for sufficient categories) * 100)`.
   - `cumulativeScore = round(sum(score[c] * weights[c]) / sum(weights[c]))` normalized over sufficient categories (or `null` when `coveragePercent === 0`).
