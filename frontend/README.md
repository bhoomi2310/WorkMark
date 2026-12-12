# WorkMark - Frontend

React 18 + Vite 7 web application for WorkMark's AI-verified micro-internship platform.

## Quick Start

1. Install dependencies: `npm install`
2. Optionally copy `.env.example` to `.env`:
   - `VITE_API_URL` (defaults to `/api` in Vite dev proxy targeting `http://localhost:5001` via [vite.config.js](./vite.config.js); set to `https://<your-backend-domain>/api` for production builds)
   - `VITE_GOOGLE_CLIENT_ID` (matches backend `GOOGLE_CLIENT_ID` for Google Identity Services sign-in)
3. Start development server: `npm run dev` (runs on port `3000`)

## Available Scripts

- `npm run dev` — Start Vite development server on port `3000`
- `npm run build` — Build production bundle into `dist/`
- `npm run preview` — Preview production build locally

## Project Structure

- `src/pages/` — Route pages (`Landing`, `TaskMarketplace`, `TaskDetail`, `SubmissionForm`, `EvaluationResult`, `PublicVerify`, `StudentDashboard`, `EvaluatorDashboard`, `EvaluatorTaskWizard`, `EvaluatorSubmissions`, `RecruiterSearch`, `StudentProfile`, `SchedulingWorkspace`, `AcceptInvite`, `AdminDashboard`, `AccountSettings`, `Login`, `Register`, `LinkedInCallback`)
- `src/components/` — Reusable UI primitives, `CategoryScoreDonut`, `ConnectedProfilesSection`, `SchedulingInviteModals`, `ChatWidget`, `OAuthButtons`, `MotionPrimitives`, `PlatformLogos`, `WorkMarkLoader`, `Navbar`, `PrivateRoute`
- `src/services/` — Axios API client (`api.js`) with JWT bearer attachment
- `src/context/` — `AuthContext` and `ThemeContext` (light/dark themes)

## Key Features

- **Landing Experience**: Pinned-scroll 3-scene showcase, interactive 7-dimension rubric donut chart, real-brand platform marquee, FAQ, and Gemini `WorkMark Assistant` chat widget
- **Student Workspace**: Latest scorecard summary, Recharts skill radar, multi-platform Connected Profiles & category donut, live evaluation polling, interview booking, invite launch tracking, and PDF exports
- **Challenge Directory & Submissions**: Filterable challenge catalog across difficulty levels and skill stacks with GitHub repository and ZIP upload workflows
- **Evaluator & Talent Search**: Challenge creation wizard, submission review table, side-by-side candidate category comparison, CSV export, and direct interview / external OA invite dispatch
- **Admin Console**: User moderation, submission oversight, challenge moderation, and live AI provider health & cooldown status
- **Global Navigation**: Keyboard-accessible `Cmd+K` / `Ctrl+K` command palette
