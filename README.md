# SkillGuard — Verifiable Proof of Code & AI Skill Verification

A production-grade MERN platform bridging micro-internship tasks and AI-powered evaluation using strict deterministic rubrics. Turn code submissions into verified credentials employers trust.

---

## ⚡ Key Highlights & Architecture

- **Distinctive Editorial Design System**: Warm near-black (`#0B0B0F`), warm off-white light mode, electric lime accent (`#C6F432`), Space Grotesk / Instrument Serif typography, and CSS variable design tokens.
- **Interactive Motion Experience**: Word-by-word reveal hero headline, live streaming verification terminal typing JSON and stamping an "AI Verified" badge, sticky stepper, spotlight bento grid, and infinite tech marquee.
- **Enterprise Command Palette**: Global `Cmd+K` / `Ctrl+K` command palette for instant navigation across tasks, dashboards, and role tools.
- **Strict Azure OpenAI Evaluation Pipeline**:
  - Official `openai` package with `AzureOpenAI` client.
  - Modern Structured Outputs (`response_format: json_schema`, `strict: true`) with server-side Zod validation and retry on schema failure.
  - Multi-dimensional rubric: Correctness, Code Quality & Structure, Error Handling, Testing, Documentation, Security, and Task Relevance.
  - Prompt-injection defense: Sandboxed code blocks (`<UNTRUSTED_SUBMISSION_CODE>`) with sanitization to neutralize system override attempts.
  - Built-in Mock Mode (`AI_MOCK=true`) for realistic local development without Azure credentials.
- **Robust Async Evaluation Queue**: Concurrency-limited in-process queue with status tracking (`pending` → `evaluating` → `evaluated` / `failed`), exponential backoff retries, and automatic crash recovery on server boot.
- **GitHub Code Inspector**: Fetches file trees, commit frequency, language breakdown, and samples key source code files under token caps without requiring a personal access token for public repos.
- **Three Dedicated Portals**:
  - **Student Dashboard**: Recharts verified skill radar, score rings, streak tracker, badge wall, live submission status timeline with polling, and downloadable PDF reports.
  - **Provider Portal**: 3-step task creation wizard, task overview, and candidate submission review table.
  - **Recruiter Suite**: Faceted candidate search, head-to-head side-by-side comparison modal, and shortlist drawer with CSV export.

---

## 🛠️ Tech Stack

### Frontend
- **React 18** + **Vite 7**
- **Tailwind CSS** with dark/light mode tokens
- **framer-motion** for micro-interactions & layout animations
- **cmdk** for `Cmd+K` command palette
- **sonner** for toast notifications
- **Recharts** (restyled radar and area charts)
- **jsPDF** & **html2canvas** for verified certificate PDF exports

### Backend
- **Node.js** + **Express.js** (ES Modules)
- **MongoDB** + **Mongoose** with optimized indexes and connection caching
- **OpenAI Azure SDK** (`openai`) with Entra ID support
- **Zod** for runtime schema validation
- **Helmet**, **express-rate-limit**, **CORS**, and **morgan**
- **Multer** for safe in-memory file uploads with type allowlists

---

## 🚀 Quick Start

### 1. Clone & Install
```bash
git clone <repository-url>
cd WorkMark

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
*(Leave `AI_MOCK=true` to test locally without Azure API keys).*

### 3. Seed Demo Users & Tasks
```bash
cd backend
npm run seed:demo
```
This sets up 3 demo accounts:
* **Student**: `student@demo.com` / `demo123`
* **Provider**: `provider@demo.com` / `demo123`
* **Recruiter**: `recruiter@demo.com` / `demo123`

### 4. Run Development Servers
```bash
# Terminal 1 (Backend - Port 5000):
cd backend
npm run dev

# Terminal 2 (Frontend - Port 3000):
cd frontend
npm run dev
```

### 5. Run Automated Tests
```bash
cd backend
npm test
```

---

## 📁 Repository Structure

```
WorkMark/
├── backend/
│   ├── config/
│   │   └── database.js          # Cached MongoDB connection
│   ├── controllers/
│   │   ├── authController.js    # Auth & Google OAuth
│   │   ├── taskController.js    # Task CRUD & pagination
│   │   ├── submissionController.js # Submissions, multer & queue trigger
│   │   └── recruiterController.js # Search, compare & CSV export
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication & authorization
│   │   └── errorHandler.js      # Centralized error handler
│   ├── models/
│   │   ├── User.js              # User schema & password hashing
│   │   ├── Task.js              # Task schema & indexes
│   │   ├── Submission.js        # Submissions & status tracking
│   │   └── SkillVerification.js # AI evaluation audit record
│   ├── routes/
│   │   ├── authRoutes.js        # Auth endpoints
│   │   ├── taskRoutes.js        # Task routes (route collision fixed)
│   │   ├── submissionRoutes.js  # Submission & public verify routes
│   │   └── recruiterRoutes.js   # Recruiter search & export
│   ├── services/
│   │   ├── azureOpenAI.js       # Modern Azure OpenAI client & strict outputs
│   │   ├── evaluationQueue.js   # In-process queue with retry & backoff
│   │   └── githubService.js    # AST inspection, file tree & README
│   ├── tests/
│   │   ├── azureOpenAI.test.js  # Schema & fixture tests
│   │   └── services.test.js     # Auth, GitHub parser & injection tests
│   ├── server.js                # Express app with Helmet, Rate Limiter & Morgan
│   └── vercel.json              # Vercel serverless configuration
│
├── frontend/
│   ├── public/
│   │   └── favicon.svg          # SkillGuard SVG logo mark
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/              # Button, Badge, Card, CommandPalette, GithubIcon
│   │   │   ├── Logo.jsx         # SkillGuard brand mark
│   │   │   ├── Navbar.jsx       # Editorial navbar with theme toggle & Cmd+K
│   │   │   └── PrivateRoute.jsx # Role-based route guard
│   │   ├── context/
│   │   │   ├── AuthContext.jsx  # Auth provider
│   │   │   └── ThemeContext.jsx # Light/dark theme toggle provider
│   │   ├── pages/
│   │   │   ├── Landing.jsx      # High-impact animated editorial landing
│   │   │   ├── Login.jsx        # Sign in with quick-fill demo buttons
│   │   │   ├── Register.jsx     # Registration with role selection
│   │   │   ├── StudentDashboard.jsx # Skill radar, badges, live timeline
│   │   │   ├── TaskMarketplace.jsx  # Filterable animated task grid
│   │   │   ├── TaskDetail.jsx       # Task overview & rubric
│   │   │   ├── SubmissionForm.jsx   # Multi-step form & instant GitHub preview
│   │   │   ├── EvaluationResult.jsx # Score reveal, resume bullet & PDF export
│   │   │   ├── PublicVerify.jsx     # Public cryptographic proof certificate
│   │   │   ├── ProviderDashboard.jsx# Provider tasks & metrics
│   │   │   ├── ProviderTaskWizard.jsx# Multi-step task creator
│   │   │   ├── ProviderSubmissions.jsx# Candidate submissions table
│   │   │   ├── RecruiterDashboard.jsx# Recruiter overview
│   │   │   ├── RecruiterSearch.jsx  # Faceted search, side-by-side comparison
│   │   │   └── StudentProfile.jsx   # Complete candidate audit report
│   │   ├── services/
│   │   │   └── api.js           # Centralized Axios API service layer
│   │   ├── App.jsx              # Application router with Sonner toaster
│   │   └── index.css            # CSS variables & design system tokens
│   └── tailwind.config.js       # Electric lime & Space Grotesk config
│
├── SETUP_CHECKLIST.md           # Step-by-step setup checklist & credentials
└── DEPLOYMENT.md                # Vercel & Render deployment guide
```

---

## 🔒 Security & Reliability

1. **Prompt Injection Defense**: Submitted source files and READMEs are isolated in delimited sandbox blocks (`<UNTRUSTED_SUBMISSION_CODE>`) with pattern sanitization.
2. **Deterministic Evaluation**: Schema validation is enforced server-side using Zod and strict JSON Schema.
3. **Rate Limiting**: Auth endpoints and submissions are protected by `express-rate-limit` against brute-force and spam.
4. **Security Headers**: Standard HTTP security headers configured via `helmet`.
5. **Evaluation Recovery**: Unfinished or interrupted evaluations are automatically recovered and processed on server startup.


---

## Multi-Platform Profile Aggregation & Category Scoring Formulas (Phase 8)

WorkMark computes four separate category scores (`0–100` each) alongside a normalized **Cumulative Score** and **Score Coverage %**, configured via environment weights:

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
