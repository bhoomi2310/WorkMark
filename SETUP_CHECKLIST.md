# SkillGuard — Complete Setup, Configuration & Deployment Checklist

This document provides exact, end-to-end instructions for running SkillGuard locally and deploying both frontend and backend to production.

---

## 1. Environment Variables Reference

### Backend (`backend/.env`)

| Variable | Required | Where to get it & Instructions | Example Value |
|---|---|---|---|
| `PORT` | Optional (default 5000) | Local listening port for the Express API server. | `5000` |
| `NODE_ENV` | Optional | Set to `production` in live environments or `development` locally. | `development` |
| `FRONTEND_URL` | **Yes** in production | The URL where the frontend is hosted. Used by CORS and auth redirects. | `http://localhost:3000` or `https://skillguard.vercel.app` |
| `MONGODB_URI` | **Yes** | **Option 1 (Local)**: `mongodb://localhost:27017/skillguard`<br>**Option 2 (MongoDB Atlas)**: <br>1. Log in to [cloud.mongodb.com](https://cloud.mongodb.com)<br>2. Build a free M0 cluster<br>3. Under **Network Access**, add `0.0.0.0/0` (or your host IP)<br>4. Under **Database Access**, create a user with read/write privileges<br>5. Click **Connect** → **Drivers** → copy connection string. | `mongodb+srv://admin:pass@cluster0.abcde.mongodb.net/skillguard?retryWrites=true&w=majority` |
| `JWT_SECRET` | **Yes** | 32+ character random secret used to sign JWTs. Generate in terminal via:<br>`openssl rand -base64 32` | `dK9...32chars...` |
| `JWT_EXPIRE` | Optional | JWT expiration duration. | `7d` |
| `AI_MOCK` | Optional | When set to `true`, SkillGuard generates realistic deterministic evaluation scorecards without making external API calls (zero Azure cost, offline development). Set to `false` in production. | `true` (dev) / `false` (prod) |
| `AZURE_OPENAI_ENDPOINT` | Required if `AI_MOCK=false` | 1. Navigate to [portal.azure.com](https://portal.azure.com) or [ai.azure.com](https://ai.azure.com) (Azure AI Foundry)<br>2. Create an **Azure OpenAI** resource<br>3. Open **Keys and Endpoint**<br>4. Copy **Endpoint**. Format must end with `/`. | `https://your-resource.openai.azure.com/` |
| `AZURE_OPENAI_API_KEY` | Required if `AI_MOCK=false` | Found under **Keys and Endpoint** in the Azure Portal (Key 1 or Key 2). Leave blank if using Entra ID / DefaultAzureCredential. | `7a1b...32chars...` |
| `AZURE_OPENAI_DEPLOYMENT_NAME` | Required if `AI_MOCK=false` | 1. In Azure OpenAI Studio / Foundry, go to **Deployments**<br>2. Deploy **gpt-4o** or **gpt-4**<br>3. Note the custom deployment name you chose. | `gpt-4o` |
| `AZURE_OPENAI_API_VERSION` | Optional | Target API version that supports Structured Outputs (`response_format: json_schema`). | `2024-08-01-preview` |
| `GOOGLE_CLIENT_ID` | Optional | 1. Open [console.cloud.google.com](https://console.cloud.google.com)<br>2. Navigate to **APIs & Services** → **Credentials**<br>3. Create **OAuth 2.0 Client ID** (Web application)<br>4. Under **Authorized JavaScript Origins**, add `http://localhost:3000` and your production domain (`https://skillguard.vercel.app`)<br>5. Copy Client ID. | `12345...apps.googleusercontent.com` |
| `GITHUB_TOKEN` | Optional | 1. In GitHub, go to **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**<br>2. Generate token with `public_repo` read scope.<br>Allows higher rate limits when inspecting candidate repos. | `ghp_...` |

---

### Frontend (`frontend/.env`)

| Variable | Required | Description | Example Value |
|---|---|---|---|
| `VITE_API_URL` | **Yes** in production | Base URL of the backend API. | Local: `http://localhost:5000/api`<br>Production: `https://skillguard-api.onrender.com/api` |
| `VITE_GOOGLE_CLIENT_ID` | Optional | Matches `GOOGLE_CLIENT_ID` from backend for client-side Google One-Tap. | `12345...apps.googleusercontent.com` |

---

## 2. Local Installation & Run Steps

### Step 1: Install Dependencies
```bash
# Terminal 1: Backend
cd backend
npm install

# Terminal 2: Frontend
cd frontend
npm install
```

### Step 2: Configure Environment Files
Copy the example templates:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
*(Leave `AI_MOCK=true` if testing locally without Azure keys).*

### Step 3: Seed Demo Accounts
```bash
cd backend
npm run seed:demo
```
This populates realistic tasks, evaluations, and three role accounts:
* **Student**: `student@demo.com` / `demo123`
* **Provider**: `provider@demo.com` / `demo123`
* **Recruiter**: `recruiter@demo.com` / `demo123`

### Step 4: Run Development Servers
```bash
# Terminal 1 - Backend API (Port 5000):
cd backend
npm run dev

# Terminal 2 - Frontend App (Port 3000):
cd frontend
npm run dev
```

### Step 5: Run Automated Tests
```bash
cd backend
npm test
```

---

## 3. Production Deployment Guide

### Architecture Recommendation for Evaluation Jobs
> [!IMPORTANT]
> **Containerized Backend vs Vercel Serverless**:
> The frontend is deployed to **Vercel**. For the backend, we strongly recommend deploying as a long-lived containerized service on **Render**, **Railway**, or **Azure App Service / Container Apps** instead of Vercel Serverless.
>
> **Why?**
> Azure OpenAI evaluations, file tree traversal, and code AST inspections take between 25 and 45 seconds to complete. Vercel Hobby serverless functions have a strict **10-second timeout limit** (60s on Pro), which can prematurely terminate evaluation jobs mid-flight. A containerized backend (using our provided `backend/Dockerfile`) handles asynchronous queues, persistent socket connections, and exponential backoff retries without execution time limits.
>
> However, if you choose to deploy backend serverless on Vercel anyway, the repository includes `backend/vercel.json` and cached connection logic in `backend/config/database.js`.

---

### Deploying the Frontend (Vercel)
1. Go to [vercel.com](https://vercel.com) and click **Add New...** → **Project**.
2. Select your repository.
3. Configure settings:
   * **Root Directory**: `frontend`
   * **Framework Preset**: `Vite`
   * **Build Command**: `npm run build`
   * **Output Directory**: `dist`
4. In **Environment Variables**, add:
   * `VITE_API_URL`: `https://your-backend-api-url.onrender.com/api`
   * `VITE_GOOGLE_CLIENT_ID`: *(your Google client id if using Google auth)*
5. Click **Deploy**.

---

### Deploying the Backend (Render / Azure App Service / Railway)

#### Using Render (Recommended Web Service)
1. In [render.com](https://render.com), click **New** → **Web Service**.
2. Connect your repository.
3. Configure settings:
   * **Root Directory**: `backend`
   * **Runtime**: `Node`
   * **Build Command**: `npm install`
   * **Start Command**: `npm start`
4. In **Environment Variables**, add all keys from `backend/.env` (especially `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL`, and Azure OpenAI keys).
5. Click **Create Web Service**.

---

## 4. Post-Deploy Smoke Test Checklist

- [ ] **Health Check**: Call `GET https://your-backend.com/api/health`. Should return status `OK` and active AI engine mode.
- [ ] **Landing Page**: Open frontend URL. Verify hero word-by-word reveal, live terminal typing to 94 with spring stamp, and theme toggle.
- [ ] **Command Palette**: Press `Cmd+K` (or `Ctrl+K`). Verify keyboard navigation between pages.
- [ ] **Student Flow**:
  1. Sign in as `student@demo.com` / `demo123`.
  2. Visit Task Marketplace (`/tasks`).
  3. Open a task and click **Start Submission**.
  4. Enter a public GitHub URL (e.g. `https://github.com/facebook/react`). Verify instant repo preview card.
  5. Submit code. Observe live status changes (`pending` → `evaluating` → `evaluated`).
  6. Inspect evaluation report page (`/evaluation/:id`). Verify score breakdown, resume bullet copying, and PDF download.
  7. Open public proof link (`/verify/:id`) in an incognito window without logging in.
- [ ] **Provider Flow**:
  1. Sign in as `provider@demo.com` / `demo123`.
  2. Open Provider Dashboard (`/provider/dashboard`).
  3. Click **Create New Task** (`/provider/tasks/new`).
  4. Complete the 3-step wizard and publish a challenge.
  5. Click **View Submissions** on any task to inspect student scorecards.
- [ ] **Recruiter Flow**:
  1. Sign in as `recruiter@demo.com` / `demo123`.
  2. Open Talent Search (`/recruiter/search`).
  3. Filter by minimum score (e.g. 85+).
  4. Select 2 candidates and click **Compare (2) Side-by-Side**.
  5. Shortlist candidate and click **Export Shortlist**.

---

## 5. Items Not Locally Verified & Reasons

1. **Live Azure OpenAI API Token Execution**:
   * *Status*: Tested and validated with automated mock suite (`AI_MOCK=true`) and strict Zod schema validation.
   * *Reason*: Requires user's private Azure OpenAI API keys and active endpoint provisioning in Azure AI Foundry. The service is fully written using the official `openai` AzureOpenAI client and will connect immediately once `AI_MOCK=false` and keys are provided in `.env`.
2. **Production Google OAuth One-Tap Verification**:
   * *Status*: Implemented on both frontend (`@google/gsi`) and backend (`google-auth-library`), but cannot execute live token exchange in the sandbox without an active Google Client ID configured in Google Cloud Console. Email/password authentication is fully functional.

