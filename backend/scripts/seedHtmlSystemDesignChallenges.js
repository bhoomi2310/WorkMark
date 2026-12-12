import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import Task from '../models/Task.js';
import User from '../models/User.js';

export const buildHtmlAndSystemDesignTasks = (providerId) => [
  {
    title: 'Responsive SaaS Pricing Grid with Semantic HTML & CSS Tokens',
    description:
      'Build an accessible, zero-framework pricing comparison page using semantic HTML landmarks, CSS custom properties, responsive Grid/Flexbox layouts, and keyboard-operable billing toggles.',
    providerId,
    requiredSkills: ['HTML', 'CSS', 'Responsive Design', 'Accessibility'],
    difficulty: 'beginner',
    deadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 100,
    currentSubmissions: 0,
    instructions:
      '1. Structure the page with semantic landmarks (header, main, section) and proper heading hierarchy.\n2. Define CSS custom properties for color tokens, spacing, and typography across 375px, 768px, and 1440px breakpoints with zero horizontal overflow.\n3. Implement a keyboard-accessible monthly/annual billing toggle with clear :focus-visible rings and WCAG AA contrast.\n4. Include automated HTML/accessibility validation checks and a brief README summarizing keyboard and viewport testing.',
    evaluationCriteria:
      '1. Semantic HTML & accessibility: Valid landmarks, visible focus indicators, and WCAG AA contrast compliance.\n2. Responsive CSS craftsmanship: Clean Grid/Flexbox breakpoints without overflow or brittle fixed widths.\n3. Maintainable tokens: Consistent CSS variables without unnecessary framework dependencies.',
  },
  {
    title: 'Accessible Multi-Step Checkout Shell in Modern HTML & CSS',
    description:
      'Design and implement a responsive two-column application shell and multi-step form interface leveraging CSS Grid areas, container queries, native validation states, and reduced-motion support.',
    providerId,
    requiredSkills: ['HTML', 'CSS', 'Accessibility', 'Responsive Design'],
    difficulty: 'intermediate',
    deadline: new Date(Date.now() + 50 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 80,
    currentSubmissions: 0,
    instructions:
      '1. Build semantic form controls with explicit label bindings, fieldset/legend groupings, and accessible error summary regions.\n2. Use CSS grid-template-areas and container queries so the summary panel adapts cleanly inside both sidebar and full-width containers.\n3. Honor @media (prefers-reduced-motion: reduce) across all state transitions and interactive disclosures.\n4. Add automated DOM/CSS checks verifying label associations, contrast, and responsive layout integrity.',
    evaluationCriteria:
      '1. Form & keyboard usability: Full keyboard navigation, explicit labels, and clear validation feedback.\n2. Modern CSS execution: Clean Grid areas, container queries, and reduced-motion fallbacks.\n3. Edge-case resilience: Long labels, validation errors, and narrow screens render cleanly.',
  },
  {
    title: 'Fault-Tolerant URL Shortener Service with Caching & Scaling Design',
    description:
      'Architect and implement a scalable URL shortener featuring Base62 key allocation, cache-aside Redis lookups, negative-cache miss protection, and a documented system design blueprint.',
    providerId,
    requiredSkills: ['System Design', 'Node.js', 'Redis', 'Architecture'],
    difficulty: 'intermediate',
    deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 75,
    currentSubmissions: 0,
    instructions:
      '1. Implement collision-safe short-code generation (Base62 / counter-range allocator) with custom alias validation and fast HTTP redirect handling.\n2. Build cache-aside lookup with negative caching (sentinel or bloom filter) to protect primary storage during hot-key or 404 bursts.\n3. Write ARCHITECTURE.md detailing QPS/storage estimates, consistent hashing / DB sharding strategy, and failure recovery.\n4. Add unit and integration tests covering slug uniqueness, cache hit/miss fallback, and storage outage handling.',
    evaluationCriteria:
      '1. Architectural rigor: Realistic capacity math, partitioning strategy, and bottleneck mitigations in ARCHITECTURE.md.\n2. Runtime reliability: Correct cache-aside behavior, miss protection, and graceful fallback when cache is unavailable.\n3. Test suite: Exercises key generation, alias conflicts, and degraded-cache behavior.',
  },
  {
    title: 'Reliable Webhook Delivery Engine with Backoff & Dead-Letter Queue',
    description:
      'Design and build an at-least-once webhook delivery pipeline supporting idempotency keys, HMAC-SHA256 signing, per-endpoint circuit breaking, jittered exponential backoff, and DLQ replay.',
    providerId,
    requiredSkills: ['System Design', 'Distributed Systems', 'Queueing', 'TypeScript'],
    difficulty: 'advanced',
    deadline: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    status: 'active',
    maxSubmissions: 60,
    currentSubmissions: 0,
    instructions:
      '1. Implement an ingestion API and worker dispatcher enforcing idempotency-key deduplication and per-subscriber concurrency caps.\n2. Add HMAC-SHA256 payload signing headers, SSRF-safe destination validation, exponential backoff with full jitter, and DLQ routing + replay.\n3. Document backpressure handling, delivery guarantees, and noisy-neighbor isolation in DESIGN.md.\n4. Write automated tests simulating flaky 503 receivers, backoff scheduling, signature verification, and DLQ recovery.',
    evaluationCriteria:
      '1. Distributed systems design: Clear handling of idempotency, jittered retries, backpressure, and poison-pill isolation.\n2. Security & safety: Constant-time HMAC verification and outbound URL SSRF safeguards.\n3. Verification: Deterministic automated tests proving retry, circuit-breaker, and DLQ replay paths.',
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

    const candidates = buildHtmlAndSystemDesignTasks(owner._id);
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
    console.error('Error seeding HTML/CSS & System Design challenges:', err.name);
    process.exit(1);
  }
};

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  runStandaloneSeed();
}

