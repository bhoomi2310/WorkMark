# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Students / Candidates**: Software engineering students and developers completing micro-internship coding challenges via GitHub repositories or source archives to earn verified skill credentials.
- **Evaluators**: Engineering mentors and challenge authors creating coding tasks with explicit rubrics and inspecting candidate submissions and AI-generated scorecards.
- **Administrators**: Platform operators overseeing users across all roles, moderating tasks and submissions, searching verified talent, and monitoring the multi-provider AI evaluation chain.

## Product Purpose

WorkMark (branded **SkillGuard**) replaces self-reported resume bullet points with evidence-backed proof of engineering competence. Submitted code is inspected and graded against deterministic 7-dimension rubrics, producing auditable scorecards, factual resume bullets, and publicly verifiable credential certificates.

## Positioning

Every verified score is tied to concrete file-level code evidence, a 7-dimension weighted rubric, plagiarism risk notes, and a recorded AI provider audit trail (`azure`, `gemini`, `nemotron`) persisted on `SkillVerification`.

## Operating Context

- Desktop and mobile web browsers in both bright office/recruiting environments (light mode) and late-night developer environments (dark mode).
- Public verification certificates (`/verify/:id`) are shared externally with employers and exported as PDF reports.

## Capabilities and Constraints

- Roles: `student`, `evaluator`, `admin`.
- Auth: Email/password JWT, Google OAuth, role-based `PrivateRoute` protection, and onboarding profile setup.
- Core flows: Task Marketplace (`/tasks`, `/tasks/:id`), Code Submission (`/tasks/:id/submit`), Student Dashboard (`/dashboard`) with 4s live polling during active evaluation, Evaluation Scorecard & PDF Export (`/evaluation/:id`), Public Certificate (`/verify/:id`), Evaluator Portal (`/evaluator/*`), Talent Search (`/recruiter/search`, `/recruiter/student/:id` for `evaluator` and `admin`), and Admin Portal (`/admin/dashboard`).
- Existing API contracts, data models, and evaluation pipeline remain strictly preserved.

## Brand Commitments

- Name: **SkillGuard** (repository: WorkMark).
- Tone: Credible, authoritative, plain-spoken, evidence-first. No hype or fabricated claims.

