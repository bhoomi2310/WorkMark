# SkillGuard Deployment Guide

This guide covers deploying the **SkillGuard** frontend to Vercel and the backend to either a containerized host (Render, Railway, Azure App Service) or Vercel Serverless.

---

## Architecture Recommendation

> [!IMPORTANT]
> **Containerized Backend vs Vercel Serverless**:
> While both options are supported in this codebase, **we strongly recommend deploying the backend as a containerized web service (Render, Railway, or Azure App Service / Container Apps)** rather than on Vercel Serverless.
>
> **Reason:**
> Azure OpenAI evaluations, repository AST parsing, and code inspection take between 25 and 45 seconds per evaluation. Vercel Hobby serverless functions have a strict **10-second execution timeout** (60s on Pro), which can terminate evaluation jobs prematurely. A containerized backend (using `backend/Dockerfile`) handles asynchronous queues, persistent socket connections, and exponential backoff retries without execution time limits.

---

## 1. Frontend Deployment (Vercel)

1. Connect your repository to [vercel.com](https://vercel.com).
2. Set **Root Directory** to `frontend`.
3. Build Settings:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`
4. Environment Variables:
   - `VITE_API_URL`: `https://your-backend-api.onrender.com/api` (or your backend domain)
   - `VITE_GOOGLE_CLIENT_ID`: `your-google-oauth-client-id.apps.googleusercontent.com` (optional)
5. Routing is pre-configured via `frontend/vercel.json` for SPA rewrites.

---

## 2. Backend Deployment Options

### Option A: Render (Recommended for Async Jobs)

1. Go to [render.com](https://render.com) and click **New** → **Web Service**.
2. Select your repository.
3. Configure settings:
   - **Root Directory**: `backend`
   - **Runtime**: `Docker`
   - **Dockerfile Path**: `./Dockerfile`
   - **Docker Build Context Directory**: `.` (relative to `backend`)
   - **Docker Command**: leave blank to use the Dockerfile command
4. Set environment variables in Render at runtime. Use `backend/.env.example` as the variable reference and keep the actual values out of the build context:
   - `NODE_ENV`: `production`
   - `FRONTEND_URL`: `https://your-frontend.vercel.app`
   - `MONGODB_URI`: `your-mongodb-atlas-uri`
   - `JWT_SECRET`: `your-random-32-character-secret`
   - `AI_MOCK`: `false`
   - `AZURE_OPENAI_ENDPOINT`: `https://your-resource.openai.azure.com/`
   - `AZURE_OPENAI_API_KEY`: `your-azure-key`
   - `AZURE_OPENAI_DEPLOYMENT_NAME`: `gpt-4o`
   - `AZURE_OPENAI_API_VERSION`: `2024-08-01-preview`
   - `AI_PROVIDER_ORDER`: supply runtime credentials for every provider in the configured order (defaults to Azure, Gemini, and Nemotron).

### Option B: Vercel Serverless Functions

If deploying the backend on Vercel:
1. Import repository with **Root Directory** set to `backend`.
2. `backend/vercel.json` routes all requests to `server.js` using `@vercel/node`.
3. Add the same environment variables as above in the Vercel dashboard.
4. Mongoose database connection caching is automatically handled in `backend/config/database.js`.

---

## 3. Post-Deployment Verification

1. Test API health:
   ```bash
   curl https://your-backend-api.com/api/health
   ```
   Should return HTTP 200 with `status: "OK"` and `product: "SkillGuard"`.
2. Test CORS: Open frontend URL in browser DevTools and verify API calls return cleanly without CORS policy errors.
3. Submit a test solution and verify the async evaluation updates the student dashboard status.
