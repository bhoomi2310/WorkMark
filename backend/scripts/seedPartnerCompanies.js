import { isDemoEnabled } from '../config/demo.js';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Task from '../models/Task.js';

export const PARTNER_EVALUATORS = [
  {
    name: 'Elena Rostova',
    email: 'evaluator@demo.com',
    company: 'Vanguard Cloud Systems',
    bio: 'Staff Engineer & Micro-Internship Mentor at Vanguard Cloud Systems.',
    location: 'San Francisco, CA',
  },
  {
    name: 'Aravind Nair',
    email: 'evaluator.vertex@demo.com',
    company: 'Vertex AI Labs',
    bio: 'Applied AI Systems Lead mentoring agentic workflows and AI-assisted debugging.',
    location: 'Bengaluru, IN',
  },
  {
    name: 'Priya Kapoor',
    email: 'evaluator.lattice@demo.com',
    company: 'Lattice Data Studio',
    bio: 'Principal ML Engineer reviewing tabular modeling, pipelines, and Python data scripts.',
    location: 'New York, NY',
  },
  {
    name: 'Maya Lin',
    email: 'evaluator.pixelcraft@demo.com',
    company: 'PixelCraft Web',
    bio: 'Design Systems & Frontend Architect focusing on accessible HTML/CSS and React state.',
    location: 'Toronto, CA',
  },
  {
    name: 'Daniel Brooks',
    email: 'evaluator.signalgrid@demo.com',
    company: 'SignalGrid Systems',
    bio: 'Distributed Systems Engineer authoring backend reliability and architecture tasks.',
    location: 'Seattle, WA',
  },
  {
    name: 'Sofia Alvarez',
    email: 'evaluator.northstar@demo.com',
    company: 'Northstar Commerce',
    bio: 'Engineering Manager overseeing frontend commerce workflows and quality engineering.',
    location: 'Austin, TX',
  },
];

export const TASK_COMPANY_BY_TITLE = {
  // Vanguard Cloud Systems
  'Distributed Rate Limiter Middleware with Redis Token Bucket': 'evaluator@demo.com',
  'Real-time WebSocket Collaborative Document Sync Engine': 'evaluator@demo.com',
  'AI-Guided Triage of Flaky Async Worker & N+1 Query Bottleneck': 'evaluator@demo.com',
  'Simple Notes REST API with Search & Scaling Notes': 'evaluator@demo.com',

  // Vertex AI Labs
  'Tool-Using Customer Support Triage Agent': 'evaluator.vertex@demo.com',
  'Grounded FAQ Assistant with Minimal RAG Pipeline': 'evaluator.vertex@demo.com',
  'AI-Assisted Codebase Debug: Express API Race & Auth Defect Hunt': 'evaluator.vertex@demo.com',

  // Lattice Data Studio
  'Tabular Churn Predictor with Scikit-learn Pipeline': 'evaluator.lattice@demo.com',
  'Ridge Regression House Price Estimator & Error Report': 'evaluator.lattice@demo.com',
  'Movie Recommendation Helper from a Ratings CSV': 'evaluator.lattice@demo.com',
  'Student Gradebook CSV Summary Script (Python)': 'evaluator.lattice@demo.com',

  // PixelCraft Web
  'Personal Portfolio Page with Project Cards (HTML & CSS)': 'evaluator.pixelcraft@demo.com',
  'Responsive SaaS Pricing Grid with Semantic HTML & CSS Tokens': 'evaluator.pixelcraft@demo.com',
  'Debug React State Desync & Listener Leaks Using AI Diagnostics': 'evaluator.pixelcraft@demo.com',

  // SignalGrid Systems
  'High-Performance In-Memory Cache with LRU Eviction': 'evaluator.signalgrid@demo.com',
  'Fault-Tolerant URL Shortener Service with Caching & Scaling Design': 'evaluator.signalgrid@demo.com',
  'Reliable Webhook Delivery Engine with Backoff & Dead-Letter Queue': 'evaluator.signalgrid@demo.com',

  // Northstar Commerce
  'Accessible Multi-Step Checkout Shell in Modern HTML & CSS': 'evaluator.northstar@demo.com',
  'To-Do App with Filters & Browser Storage': 'evaluator.northstar@demo.com',
  'Fix 5 Shopping Cart Bugs Using AI Assistance': 'evaluator.northstar@demo.com',
};

export async function ensurePartnerEvaluators() {
  if (!isDemoEnabled()) throw new Error('Partner demo accounts require the isolated demo database');
  const byEmail = {};
  for (const spec of PARTNER_EVALUATORS) {
    let user = await User.findOne({ email: spec.email });
    if (!user) {
      user = await User.create({
        name: spec.name,
        email: spec.email,
        password: 'demo123',
        role: 'evaluator',
        onboardingCompleted: true,
        profile: {
          company: spec.company,
          bio: spec.bio,
          location: spec.location,
        },
      });
    } else if (user.profile?.company !== spec.company) {
      user.profile = {
        ...user.profile,
        company: spec.company,
        bio: user.profile?.bio || spec.bio,
        location: user.profile?.location || spec.location,
      };
      await user.save();
    }
    byEmail[spec.email] = user;
  }
  return byEmail;
}

export async function assignTasksToPartnerCompanies(evaluatorsByEmail) {
  const updates = [];
  for (const [title, email] of Object.entries(TASK_COMPANY_BY_TITLE)) {
    const owner = evaluatorsByEmail[email];
    if (!owner) continue;
    const task = await Task.findOne({ title });
    if (task && String(task.providerId) !== String(owner._id)) {
      task.providerId = owner._id;
      await task.save();
      updates.push({
        title,
        company: owner.profile?.company,
        status: 'reassigned',
      });
    } else if (task) {
      updates.push({
        title,
        company: owner.profile?.company,
        status: 'unchanged',
      });
    }
  }
  return updates;
}

const runStandaloneCompanySeed = async () => {
  dotenv.config();
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/workmark';
  try {
    await mongoose.connect(mongoUri);
    const evaluatorsByEmail = await ensurePartnerEvaluators();
    const updates = await assignTasksToPartnerCompanies(evaluatorsByEmail);
    console.log(JSON.stringify({ companies: Object.keys(evaluatorsByEmail).length, updates }, null, 2));
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error assigning partner companies:', err.name);
    process.exit(1);
  }
};

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  runStandaloneCompanySeed();
}

