# WorkMark - Backend

Express + MongoDB REST API powering WorkMark challenge management, asynchronous multi-provider AI code evaluation, external developer profile aggregation, interview/assessment invite workflows, and admin moderation.

## Quick Start

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and populate required values (see [backend/.env.example](./.env.example))
3. Ensure MongoDB is running
4. For optional demo accounts or catalog data, follow the [production recovery guide](PRODUCTION-RECOVERY.md).
5. Start development server: `npm run dev`

## NPM Scripts

- `npm start` — Run production server (`node server.js`)
- `npm run dev` — Run development server with `nodemon`
- `npm test` — Run backend test suite (`NODE_ENV=test node --test tests/*.test.js`)
- `npm run seed:demo` — Legacy fixture setup for a fresh isolated demo database. Use `node scripts/provisionDemoAccounts.js` for idempotent demo sign-in provisioning.
- `npm run seed:aiml` — Idempotently add beginner Agentic AI & ML challenges
- `npm run seed:domains` — Idempotently add HTML/CSS & System Design challenges
- `npm run seed:debug` — Idempotently add AI-assisted codebase debugging challenges
- `npm run seed:starter` — Idempotently add beginner starter challenges
- `npm run seed:companies` — Update partner fixtures in the isolated demo database

## API Endpoints

### Health
- `GET /api/health` — Service health, active AI provider order, and email delivery readiness

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register new user (supports optional single-use `inviteToken`)
- `POST /api/auth/login` — Login with email/password
- `GET /api/auth/providers` — Report configured OAuth providers (`google`, `linkedin`)
- `POST /api/auth/google` — Google OAuth ID-token sign-in/sign-up
- `GET /api/auth/linkedin/url` — Generate signed LinkedIn OIDC authorization URL
- `POST /api/auth/linkedin` — Exchange LinkedIn OAuth code for JWT
- `GET /api/auth/me` — Get authenticated user
- `PUT /api/auth/profile` — Update user profile & onboarding state

### Challenges (`/api/tasks`)
- `GET /api/tasks` — List active challenges (`?difficulty`, `?skill`, `?search`, `?page`, `?limit`)
- `GET /api/tasks/:id` — Get challenge specification
- `GET /api/tasks/evaluator/my-tasks` — Get challenges authored by the signed-in evaluator
- `POST /api/tasks` — Create challenge (`evaluator`)
- `PUT /api/tasks/:id` — Update owned challenge (`evaluator`)
- `DELETE /api/tasks/:id` — Delete challenge (owning `evaluator` or `admin`)

### Submissions & Public Verification (`/api/submissions`)
- `POST /api/submissions` — Submit GitHub URL or ZIP archive (`student`)
- `GET /api/submissions/my-submissions` — List signed-in student's submissions (`student`)
- `GET /api/submissions/task/:taskId` — List submissions for a task (`evaluator` / `admin`)
- `GET /api/submissions/:id` — Get submission details & evaluation scorecard (`owner` / `evaluator` / `admin`)
- `POST /api/submissions/:id/retry-evaluation` — Retry failed evaluation
- `GET /api/submissions/verify/:id` — Public verification record by verification or submission ID

### Talent Search (`/api/recruiter`) — *Evaluator & Admin*
- `GET /api/recruiter/search` — Search & filter candidates across verified skills and category scores
- `GET /api/recruiter/student/:studentId` — Full candidate dossier
- `GET /api/recruiter/verification/:verificationId` — Full verification audit report
- `GET /api/recruiter/student/:studentId/summary` — Download candidate summary JSON

### Connected Profiles & Category Scoring (`/api/profiles`)
- `GET /api/profiles/me` — Get connected platforms and category scores (`student`)
- `PUT /api/profiles/me/:platform` — Connect or update external platform handle/URL (`student`)
- `POST /api/profiles/me/refresh-all` — Trigger manual sync across Tier A/B platforms (`student`, rate-limited)
- `POST /api/profiles/me/:platform/refresh` — Trigger manual sync for one platform (`student`, rate-limited)
- `DELETE /api/profiles/me/:platform` — Disconnect platform (`student`)
- `GET /api/profiles/student/:studentId` — View candidate's connected profiles & scores (`evaluator` / `admin`)

### Scheduling & Assessment Invites (`/api/scheduling`, `/api/invites`)
- `POST /api/scheduling/slots` / `GET /api/scheduling/slots` / `DELETE /api/scheduling/slots/:slotId` — Manage open interview slots (`evaluator` / `admin`)
- `POST /api/scheduling/interviews` — Send direct interview invite with proposed times (`evaluator` / `admin`)
- `GET /api/scheduling/interviews` — List user's interviews
- `GET /api/scheduling/interviews/:interviewId/slots` — List available time options for an interview
- `POST /api/scheduling/interviews/:interviewId/book` — Confirm an interview time (`student` / `admin`)
- `PUT /api/scheduling/interviews/:interviewId/status` — Mark interview `completed` or `cancelled`
- `POST /api/invites` / `GET /api/invites` / `POST /api/invites/:id/remind` — Send & track WorkMark or external OA invites (`evaluator` / `admin`)
- `GET /api/invites/my` / `POST /api/invites/:id/launch` — Student invite inbox & launch tracking
- `GET /api/invites/accept/:token` / `POST /api/invites/accept/:token/start` — Public invite validation & onboarding entry

### AI Chat Assistant (`/api/chat`)
- `POST /api/chat` — Ask the Gemini-powered WorkMark Assistant (`chatLimiter` rate-limited)

### Admin & Moderation (`/api/admin`, `/api/users`) — *Admin Only*
- `GET /api/admin/submissions` — Paginated submission moderation table with status counts
- `GET /api/admin/users` — List users across all roles with search/role filters
- `GET /api/admin/ai-provider-status` — Inspect live AI provider order, health, and cooldown states
- `DELETE /api/users/:id` — Delete user account & cascade cleanup (protects self-deletion and last admin)

## Environment Variables

See [backend/.env.example](./.env.example) for the complete reference covering:
- Server & Auth (`PORT`, `NODE_ENV`, `FRONTEND_URL`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRE`, `GOOGLE_CLIENT_ID`, `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`)
- AI Provider Chain (`AI_MOCK`, `AI_PROVIDER_ORDER`, `AZURE_OPENAI_*`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `NVIDIA_API_KEY`, `NVIDIA_NEMOTRON_MODEL`)
- Email Delivery (`EMAIL_PROVIDER=smtp|resend`, `EMAIL_FROM`, `RESEND_API_KEY`, `SMTP_*`)
- GitHub & Category Scoring (`GITHUB_TOKEN`, `SCORE_WEIGHT_*`, `PROFILE_SYNC_INTERVAL_HOURS`)
