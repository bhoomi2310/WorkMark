import { buildCoreChallengeTasks } from './coreChallengeCatalog.js';
import { DEMO_DATABASE, isDemoEnabled } from '../config/demo.js';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Task from '../models/Task.js';
import Submission from '../models/Submission.js';
import SkillVerification from '../models/SkillVerification.js';
import { buildAiMlEasyTasks } from './seedAiMlChallenges.js';
import { buildHtmlAndSystemDesignTasks } from './seedHtmlSystemDesignChallenges.js';
import { buildAiDebuggingTasks } from './seedDebuggingChallenges.js';
import { buildStarterEasyTasks } from './seedStarterChallenges.js';
import {
  PARTNER_EVALUATORS,
  ensurePartnerEvaluators,
  assignTasksToPartnerCompanies,
} from './seedPartnerCompanies.js';

dotenv.config();

const seedDatabase = async () => {
  const mongoUri = process.env.MONGODB_URI;
  
  try {
    if (!mongoUri || process.env.WORKMARK_DEMO_MODE !== 'true') throw new Error('Isolated demo mode is required');
    await mongoose.connect(mongoUri, { autoIndex: false, autoCreate: false });
    if (!isDemoEnabled()) throw new Error('Expected isolated database ' + DEMO_DATABASE);
    console.log('Connected to MongoDB');

    // Legacy fixture setup runs only on a fresh isolated database.
    if (await User.exists({
      email: { 
        $in: [
          'student@demo.com', 
          ...PARTNER_EVALUATORS.map((p) => p.email),
          'admin@demo.com',
          'sarah.chen@stanford.edu',
          'marcus.vance@mit.edu',
          'priya.patel@berkeley.edu'
        ] 
      }
    })) throw new Error('Legacy demo accounts already exist. Use provisionDemoAccounts.js for idempotent setup.');

    console.log('Creating demo users...');

    // 1. Partner Evaluators across multiple companies
    const partnerEvaluatorsByEmail = await ensurePartnerEvaluators();
    const evaluator = partnerEvaluatorsByEmail['evaluator@demo.com'];

    // 2. Admin
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@demo.com',
      password: 'demo123',
      role: 'admin',
      onboardingCompleted: true,
      profile: {
        company: 'WorkMark Platform',
        bio: 'Platform Administrator',
        location: 'Remote',
      },
    });

    // 3. Main Demo Student
    const student = await User.create({
      name: 'Alex Rivera',
      email: 'student@demo.com',
      password: 'demo123',
      role: 'student',
      onboardingCompleted: true,
      profile: {
        institution: 'University of Washington',
        year: 'Senior',
        bio: 'Senior studying Computer Science. Passionate about high-throughput distributed systems and Go/TypeScript.',
        skills: ['TypeScript', 'Node.js', 'Go', 'React', 'Redis', 'Docker'],
        location: 'Seattle, WA',
      },
      verifiedSkills: [
        { skill: 'React', score: 94, verifiedAt: new Date() },
        { skill: 'Node.js', score: 91, verifiedAt: new Date() },
        { skill: 'TypeScript', score: 95, verifiedAt: new Date() },
        { skill: 'Redis', score: 89, verifiedAt: new Date() },
      ],
    });

    // Additional realistic candidates for Evaluator search
    const student2 = await User.create({
      name: 'Sarah Chen',
      email: 'sarah.chen@stanford.edu',
      password: 'demo123',
      role: 'student',
      onboardingCompleted: true,
      profile: {
        institution: 'Stanford University',
        year: 'Graduate (MS)',
        bio: 'Focusing on distributed databases and consensus algorithms (Raft, Paxos).',
        skills: ['Go', 'Distributed Systems', 'Kubernetes', 'Docker'],
        location: 'Palo Alto, CA',
      },
      verifiedSkills: [
        { skill: 'Go', score: 96, verifiedAt: new Date() },
        { skill: 'Distributed Systems', score: 94, verifiedAt: new Date() },
        { skill: 'Kubernetes', score: 91, verifiedAt: new Date() },
      ],
    });

    const student3 = await User.create({
      name: 'Marcus Vance',
      email: 'marcus.vance@mit.edu',
      password: 'demo123',
      role: 'student',
      onboardingCompleted: true,
      profile: {
        institution: 'MIT',
        year: 'Junior',
        bio: 'Full stack engineer with a strong focus on frontend architecture and web performance.',
        skills: ['React', 'TypeScript', 'Next.js', 'Tailwind'],
        location: 'Cambridge, MA',
      },
      verifiedSkills: [
        { skill: 'React', score: 92, verifiedAt: new Date() },
        { skill: 'TypeScript', score: 90, verifiedAt: new Date() },
        { skill: 'Next.js', score: 88, verifiedAt: new Date() },
      ],
    });

    console.log('Seeding realistic engineering tasks...');

    const tasks = await Task.create([
      ...buildCoreChallengeTasks(evaluator._id),
      ...buildAiMlEasyTasks(evaluator._id),
      ...buildHtmlAndSystemDesignTasks(evaluator._id),
      ...buildAiDebuggingTasks(evaluator._id),
      ...buildStarterEasyTasks(evaluator._id),
    ]);

    await assignTasksToPartnerCompanies(partnerEvaluatorsByEmail);

    console.log('Seeding student submissions & evaluated scorecards...');

    // Submission for Task 1 by Alex Rivera
    const sub1 = await Submission.create({
      taskId: tasks[0]._id,
      studentId: student._id,
      submissionType: 'github',
      status: 'evaluated',
      githubRepo: {
        url: 'https://github.com/alexrivera/distributed-redis-limiter',
        owner: 'alexrivera',
        repo: 'distributed-redis-limiter',
        branch: 'main',
        commitHash: '7c82a19f03d3',
        metadata: {
          language: 'TypeScript',
          stars: 12,
          forks: 3,
          recentCommitsCount: 16,
          fileTree: ['src/limiter.ts', 'src/middleware.ts', 'tests/limiter.test.ts', 'package.json'],
        },
      },
      submittedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      evaluatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 40000),
    });

    const verification1 = await SkillVerification.create({
      submissionId: sub1._id,
      taskId: tasks[0]._id,
      studentId: student._id,
      overallScore: 94,
      skillBreakdown: {
        'TypeScript': 95,
        'Redis': 92,
        'Node.js': 95,
      },
      rubricScores: {
        correctness: 96,
        codeQuality: 93,
        errorHandling: 92,
        testing: 95,
        documentation: 90,
        security: 96,
        relevance: 95,
      },
      strengths: [
        'Atomic Lua script execution in Redis completely eliminated race conditions',
        'Defensive timeout fallback when Redis connection drops',
        'Comprehensive mock tests asserting token recovery under heavy bursts',
      ],
      weaknesses: [
        'Could add integration telemetry metrics exportable via Prometheus',
        'Default burst capacity could be configurable via environment variables',
      ],
      improvementSuggestions: [
        'Add sliding window log option for stricter compliance',
        'Expose Prometheus metric endpoints for real-time tracking',
      ],
      resumeBullet: 'Engineered a distributed Redis token-bucket rate limiter in TypeScript, sustaining 5k req/sec with atomic Lua concurrency and zero packet loss.',
      plagiarismRisk: 'low',
      plagiarismReasons: ['Original architecture and distinct test mocks verified'],
      taskCompletionPercent: 100,
      verified: true,
      summary: 'Outstanding implementation of distributed rate limiting. Exceeded criteria with clean atomic Lua script and 100% test pass rate.',
      aiModel: 'gpt-4o',
      aiPrompt: 'Strict rubric evaluation for Distributed Rate Limiter',
      aiResponse: { status: 'success' },
      verifiedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000 + 40000),
    });

    sub1.evaluationResult = verification1._id;
    await sub1.save();

    console.log('\n===============================================');
    console.log('✅ WorkMark Database Seeded Successfully!');
    console.log('===============================================');
    console.log('===============================================\n');

    process.exit(0);
  } catch (err) {
    console.error('Legacy demo seed failed:', err.name);
    process.exit(1);
  }
};

seedDatabase();