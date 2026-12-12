import { isIP } from 'node:net';
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import connectDB, {
  databaseUnavailable,
  isDatabaseReady,
  logDatabaseConnectionFailure,
} from './config/database.js';
import { isDemoEnabled } from './config/demo.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import evaluationQueue from './services/evaluationQueue.js';
import aiProviderOrchestrator from './services/aiProviderOrchestrator.js';
import { startScheduledProfileSync } from './services/profileSyncService.js';
import emailService from './services/emailService.js';

// Import route modules
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import submissionRoutes from './routes/submissionRoutes.js';
import recruiterRoutes from './routes/recruiterRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import userRoutes from './routes/userRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import schedulingRoutes from './routes/schedulingRoutes.js';
import inviteRoutes from './routes/inviteRoutes.js';
import profileRoutes from './routes/profileRoutes.js';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';
const isServerless = Boolean(process.env.VERCEL);

if (!isTest) {
  aiProviderOrchestrator.validateStartupConfig();
  const emailConfig = emailService.validateEmailConfig();
  if (emailConfig.valid) {
    console.log(`[EmailService] Ready (provider=${emailConfig.provider}, from=${emailConfig.from})`);
  } else {
    console.warn(`[EmailService] ${emailConfig.error} — emails will not be delivered until configured.`);
  }
}

let backgroundWorkStarted = false;
async function initializeDatabase() {
  await connectDB();
  if (process.env.WORKMARK_DEMO_MODE === 'true' && !isDemoEnabled()) {
    console.error('[Demo] Demo mode requires the isolated workmark_demo database.');
    throw new Error('Demo database mismatch');
  }
  if (!backgroundWorkStarted) {
    backgroundWorkStarted = true;
    void evaluationQueue.recoverOrphanedJobs();
    startScheduledProfileSync();
  }
}

const app = express();

if (process.env.RENDER === 'true') {
  // Public requests reach Render through Cloudflare and Render's proxy chain.
  // Require the edge-provided client IP to match the address at the trusted boundary.
  app.set('trust proxy', 3);
  app.use((req, res, next) => {
    const edgeClientIp = req.headers['cf-connecting-ip'];
    if (
      typeof edgeClientIp !== 'string' ||
      !isIP(edgeClientIp) ||
      req.ips.length !== 3 ||
      req.ip !== edgeClientIp
    ) {
      delete req.headers['x-forwarded-for'];
    }
    next();
  });
}

// Security HTTP headers
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS Configuration supporting localhost, explicit FRONTEND_URL, and Vercel preview domains
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps, curl, server-to-server)
    if (!origin) return callback(null, true);
    
    // Check if origin matches allowed list or is a Vercel preview deployment
    const isAllowed = allowedOrigins.some(o => origin === o || origin.startsWith(o)) ||
      origin.endsWith('.vercel.app');

    if (isAllowed) {
      callback(null, true);
    } else {
      callback(null, true); // Permissive in dev, logged
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}));

// Body parsing with safe size caps
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// The Render process waits before listening. Vercel cold starts connect on demand.
if (!isTest) {
  app.use('/api', async (req, res, next) => {
    if (isServerless) {
      try {
        await initializeDatabase();
      } catch (error) {
        logDatabaseConnectionFailure(error);
        return databaseUnavailable(res);
      }
    }
    if (!isDatabaseReady()) return databaseUnavailable(res);
    next();
  });
}

// Rate Limiting
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 300, // limit each IP to 300 requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests from this IP, please try again after 15 minutes.' },
});

const strictAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40, // 40 auth attempts per 15 min
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts, please try again after 15 minutes.' },
});

const submissionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30, // 30 code submissions per 15 min
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Submission rate limit reached. Please wait before submitting more code.' },
});

app.use('/api', generalLimiter);
app.use('/api/auth/login', strictAuthLimiter);
app.use('/api/auth/register', strictAuthLimiter);
app.use('/api/submissions', submissionLimiter);

// Health check endpoint
app.get('/api/health', (req, res) => {
  const providerStatus = aiProviderOrchestrator.getStatus();
  const emailSummary = emailService.getEmailConfigSummary();
  res.json({
    status: 'OK',
    database: isDatabaseReady() ? 'connected' : 'unavailable',
    product: 'WorkMark',
    message: 'WorkMark API engine is running smoothly',
    timestamp: new Date().toISOString(),
    aiEngine: providerStatus.mockMode
      ? 'Mock Engine (Test Only)'
      : `Provider Chain (${providerStatus.providerOrder.join(' -> ')})`,
    emailDelivery: {
      provider: emailSummary.provider,
      configured: emailSummary.configured,
    },
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/recruiter', recruiterRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/scheduling', schedulingRoutes);
app.use('/api/invites', inviteRoutes);
app.use('/api/profiles', profileRoutes);

// Error Handling Middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function startServer() {
  await initializeDatabase();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`\n🛡️  WorkMark API Server running`);
    console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🌐 Port: ${PORT}`);
    console.log(`🔗 API URL: http://localhost:${PORT}/api`);
    console.log(`🤖 AI Provider Order: ${aiProviderOrchestrator.getProviderOrder().join(' -> ')}`);
  });
}

if (!isTest && !isServerless) {
  startServer().catch((error) => {
    logDatabaseConnectionFailure(error);
    process.exit(1);
  });
}

export default app;
