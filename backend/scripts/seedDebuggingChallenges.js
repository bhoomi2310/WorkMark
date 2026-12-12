import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Task from '../models/Task.js';
import User from '../models/User.js';

export const buildAiDebuggingTasks = (providerId) => [
  {
    title: 'AI-Assisted Codebase Debug: Express API Race & Auth Defect Hunt',
    description:
      'Use an AI debugging workflow alongside targeted reproduction tests to diagnose, patch, and verify hidden concurrency bugs, swallowed error handlers, and JWT edge-case flaws in an Express microservice.',
    providerId,
    requiredSkills: ['Debugging', 'AI Debugging', 'Node.js', 'Testing'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 100,
    currentSubmissions: 0,
    instructions:
      '1. Reproduce the failing request flows (inventory double-decrement race, off-by-one pagination, and unhandled 500 masking 401/403 status codes) with failing test cases first.\n2. Use an AI assistant to analyze stack traces and control flow, critically verifying every suggested patch before applying it.\n3. Fix all defects cleanly without disabling middleware or weakening existing assertions, and add regression tests for each bug.\n4. Include DEBUG_REPORT.md documenting each symptom, AI hypothesis vs. actual root cause, and verification evidence.',
    evaluationCriteria:
      '1. Root-cause precision: Fixes address true concurrency/error-handling defects rather than masking symptoms.\n2. AI verification discipline: DEBUG_REPORT.md clearly separates confirmed root causes from speculative guesses.\n3. Regression suite: Tests fail before the patch and pass deterministically after.',
  },
  {
    title: 'Debug React State Desync & Listener Leaks Using AI Diagnostics',
    description:
      'Isolate and fix out-of-order async fetches, stale closures, and leaked timers/listeners in a multi-tab React + TypeScript codebase by pairing AI trace analysis with deterministic component tests.',
    providerId,
    requiredSkills: ['Debugging', 'AI Debugging', 'React', 'TypeScript'],
    difficulty: 'intermediate',
    deadline: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 80,
    currentSubmissions: 0,
    instructions:
      '1. Write a failing reproduction test demonstrating out-of-order search response overwrites and uncleaned event/timer subscriptions on unmount.\n2. Use AI log and dependency-array inspection to trace stale closures and AbortController gaps.\n3. Apply minimal, idiomatic fixes (cancellation tokens, cleanup hooks, derived state cleanup) without rewriting unrelated UI.\n4. Add POSTMORTEM.md detailing how you validated the fix and prevented regressions in Vitest/Testing Library.',
    evaluationCriteria:
      '1. Concurrency & cleanup correctness: Zero stale overwrites and verified unmount cleanup under rapid navigation.\n2. Minimal diff hygiene: Surgical fixes without breaking existing layout or component contracts.\n3. Evidence-backed postmortem: Clear test output and root-cause explanation.',
  },
  {
    title: 'AI-Guided Triage of Flaky Async Worker & N+1 Query Bottleneck',
    description:
      'Analyze structured worker logs, SQL query traces, and intermittent CI failures with AI assistance to eliminate order-dependent tests, deadlocks, and N+1 latency regressions in a Python backend.',
    providerId,
    requiredSkills: ['Debugging', 'AI Debugging', 'Python', 'Diagnostics'],
    difficulty: 'intermediate',
    deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 75,
    currentSubmissions: 0,
    instructions:
      '1. Capture failing randomized test-order runs and slow query logs to establish repeatable reproduction steps.\n2. Feed sanitized trace excerpts into an AI assistant to enumerate candidate bottlenecks (shared mutable fixtures, unclosed async sessions, N+1 loops).\n3. Refactor test isolation and batch/eager-load queries with measurable before/after timing comparisons.\n4. Document findings, rejected AI false leads, and pytest verification commands in DEBUG_REPORT.md.',
    evaluationCriteria:
      '1. Determinism & isolation: Randomized test runs pass consistently with zero shared-state leakage.\n2. Measurable performance fix: Eliminates N+1 calls and documents latency improvement with real numbers.\n3. Critical review of AI output: Explicitly catches and documents any wrong assumptions from initial traces.',
  },
];

const runStandaloneSeed = async () => {
  dotenv.config();
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/workmark';
  try {
    await mongoose.connect(mongoUri);
    const owner =
      (await User.findOne({ email: 'evaluator@demo.com' })) ||
      (await User.findOne({ role: { $in: ['evaluator', 'admin'] } }).sort({ createdAt: 1 }));

    if (!owner) {
      throw new Error('No evaluator or admin user found to own seeded challenges.');
    }

    const candidates = buildAiDebuggingTasks(owner._id);
    const results = [];

    for (const taskData of candidates) {
      const existing = await Task.findOne({ title: taskData.title });
      if (existing) {
        results.push({ title: taskData.title, action: 'already_exists', id: String(existing._id) });
      } else {
        const created = await Task.create(taskData);
        results.push({ title: created.title, action: 'created', id: String(created._id) });
      }
    }

    console.log(JSON.stringify({ owner: owner.email, results }, null, 2));
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error seeding AI debugging challenges:', err.name);
    process.exit(1);
  }
};

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  runStandaloneSeed();
}

