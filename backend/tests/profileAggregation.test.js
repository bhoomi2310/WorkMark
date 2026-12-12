import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Duplex } from 'node:stream';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import app from '../server.js';
import User from '../models/User.js';
import ConnectedProfile from '../models/ConnectedProfile.js';
import CategoryScore from '../models/CategoryScore.js';
import SkillVerification from '../models/SkillVerification.js';
import { ConnectorError } from '../services/connectors/profileConnectorBase.js';
import { setConnectorOverrides } from '../services/connectors/profileConnectorRegistry.js';
import { calculateCategoryScores, computeDsaScore } from '../services/categoryScoringService.js';
import { runScheduledProfileSyncBatch } from '../services/profileSyncService.js';

function invokeApp(method, path, { headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const socket = new Duplex({
      read() {},
      write(_chunk, _enc, cb) {
        cb();
      },
    });
    socket.remoteAddress = '127.0.0.1';
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = path;
    const normalized = { host: 'localhost' };
    Object.entries(headers).forEach(([k, v]) => {
      normalized[k.toLowerCase()] = v;
    });
    req.headers = normalized;
    if (body !== null) {
      const payload = typeof body === 'string' ? body : JSON.stringify(body);
      req.headers['content-type'] = req.headers['content-type'] || 'application/json';
      req.headers['content-length'] = Buffer.byteLength(payload);
      req.push(payload);
    }
    req.push(null);

    const res = new http.ServerResponse(req);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);
    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      return origWrite(chunk, encoding, cb);
    };
    res.end = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      const raw = Buffer.concat(chunks).toString('utf8');
      let parsed = null;
      try {
        parsed = raw ? JSON.parse(raw) : null;
      } catch {
        parsed = raw;
      }
      origEnd(chunk, encoding, cb);
      resolve({ status: res.statusCode, body: parsed });
    };

    app.handle(req, res, reject);
  });
}

function makeChain(value) {
  const chain = {
    select() { return chain; },
    populate() { return chain; },
    sort() { return chain; },
    limit() { return chain; },
    then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
    catch(reject) { return Promise.resolve(value).catch(reject); },
  };
  return chain;
}

describe('Phase 8 Multi-Platform Aggregation & Category Scoring', () => {
  const savedJwt = process.env.JWT_SECRET;
  const studentId = new mongoose.Types.ObjectId();
  const evaluatorId = new mongoose.Types.ObjectId();

  const users = new Map();
  const connectedProfiles = new Map();
  const categoryScores = new Map();
  let verificationsList = [];
  let originals = {};

  beforeEach(() => {
    process.env.JWT_SECRET = 'phase8-test-secret-32-chars-min';
    users.clear();
    connectedProfiles.clear();
    categoryScores.clear();
    verificationsList = [];

    users.set(String(studentId), {
      _id: studentId,
      name: 'Student One',
      email: 's1@workmark.test',
      role: 'student',
    });
    users.set(String(evaluatorId), {
      _id: evaluatorId,
      name: 'Evaluator One',
      email: 'e1@workmark.test',
      role: 'evaluator',
    });

    originals = {
      User: { findById: User.findById },
      ConnectedProfile: {
        find: ConnectedProfile.find,
        findOne: ConnectedProfile.findOne,
        findOneAndUpdate: ConnectedProfile.findOneAndUpdate,
        findOneAndDelete: ConnectedProfile.findOneAndDelete,
      },
      CategoryScore: {
        findOne: CategoryScore.findOne,
        findOneAndUpdate: CategoryScore.findOneAndUpdate,
      },
      SkillVerification: {
        find: SkillVerification.find,
      },
    };

    User.findById = (id) => makeChain(users.get(String(id)) || null);

    ConnectedProfile.find = (q = {}) => {
      const list = [...connectedProfiles.values()].filter(
        (p) => !q.userId || String(p.userId) === String(q.userId)
      );
      return makeChain(list);
    };
    ConnectedProfile.findOne = (q = {}) => {
      const key = `${q.userId}:${q.platform}`;
      const doc = connectedProfiles.get(key) || null;
      if (!doc) return makeChain(null);
      return makeChain({
        ...doc,
        save: async function () {
          connectedProfiles.set(key, { ...this });
          return this;
        },
      });
    };
    ConnectedProfile.findOneAndUpdate = async (q, update) => {
      const key = `${q.userId}:${q.platform}`;
      const prev = connectedProfiles.get(key) || { _id: new mongoose.Types.ObjectId(), createdAt: new Date() };
      const doc = { ...prev, ...update };
      connectedProfiles.set(key, doc);
      return {
        ...doc,
        save: async function () {
          connectedProfiles.set(key, { ...this });
          return this;
        },
      };
    };
    ConnectedProfile.findOneAndDelete = async (q) => {
      const key = `${q.userId}:${q.platform}`;
      const existing = connectedProfiles.get(key) || null;
      if (existing) connectedProfiles.delete(key);
      return existing;
    };

    CategoryScore.findOne = (q = {}) => makeChain(categoryScores.get(String(q.userId)) || null);
    CategoryScore.findOneAndUpdate = async (q, update) => {
      const doc = { _id: new mongoose.Types.ObjectId(), ...update };
      categoryScores.set(String(q.userId), doc);
      return doc;
    };

    SkillVerification.find = () => makeChain(verificationsList);
  });

  afterEach(() => {
    setConnectorOverrides(null);
    process.env.JWT_SECRET = savedJwt;
    Object.entries(originals).forEach(([name, map]) => {
      const target =
        name === 'User'
          ? User
          : name === 'ConnectedProfile'
          ? ConnectedProfile
          : name === 'CategoryScore'
          ? CategoryScore
          : SkillVerification;
      Object.entries(map).forEach(([fn, impl]) => {
        target[fn] = impl;
      });
    });
  });

  it('normalizes available category weights, reports exact coverage %, and keeps empty categories insufficient_data', () => {
    const empty = calculateCategoryScores({ profiles: [], verifications: [] });
    assert.equal(empty.cumulativeScore, null);
    assert.equal(empty.coveragePercent, 0);
    assert.equal(empty.categories.dev.status, 'insufficient_data');
    assert.equal(empty.categories.dsa.status, 'insufficient_data');
    assert.equal(empty.categories.verified_work.status, 'insufficient_data');
    assert.equal(empty.categories.ml_ai.status, 'insufficient_data');

    // Connect GitHub (with ML repos) + 1 non-ML WorkMark verification -> Dev (25%), Verified Work (40%), ML/AI (10%, capped) => 75% coverage
    const res = calculateCategoryScores({
      profiles: [
        {
          platform: 'github',
          status: 'connected',
          handle: 'devuser',
          rawMetrics: {
            login: 'devuser',
            publicRepos: 20,
            totalStars: 35,
            activeReposLast90d: 4,
            recentPushEvents90d: 25,
            topLanguages: [{ language: 'TypeScript' }, { language: 'Python' }, { language: 'Go' }],
            mlProjectSignals: { repoCount: 2, totalStars: 5, matchedRepos: ['rag-eval', 'vision-net'] },
          },
        },
        {
          platform: 'linkedin',
          status: 'link_only',
          handle: 'devuser',
          rawMetrics: null,
        },
        {
          platform: 'codechef',
          status: 'link_only',
          handle: 'devuser',
          rawMetrics: null,
        },
      ],
      verifications: [
        {
          overallScore: 90,
          taskId: { title: 'Distributed Lock Service', requiredSkills: ['Redis', 'Node.js'] },
          skillBreakdown: new Map([['Redis', 90]]),
        },
      ],
    });

    assert.equal(res.categories.dev.status, 'sufficient');
    assert.equal(res.categories.dsa.status, 'insufficient_data');
    assert.equal(res.categories.verified_work.score, 90);
    assert.equal(res.categories.ml_ai.status, 'sufficient');
    assert.ok(res.categories.ml_ai.score <= 45, 'GitHub-only ML/AI must be capped at 45');
    assert.equal(res.coveragePercent, 75);
    assert.ok(Number.isInteger(res.cumulativeScore));
  });

  it('weights ML/AI primarily on evaluated ML/AI WorkMark tasks when present', () => {
    const res = calculateCategoryScores({
      profiles: [
        {
          platform: 'github',
          status: 'connected',
          handle: 'mleng',
          rawMetrics: {
            login: 'mleng',
            publicRepos: 10,
            totalStars: 5,
            activeReposLast90d: 2,
            recentPushEvents90d: 10,
            topLanguages: [{ language: 'Python' }],
            mlProjectSignals: { repoCount: 1, totalStars: 1, matchedRepos: ['llm-agent'] },
          },
        },
      ],
      verifications: [
        {
          overallScore: 92,
          taskId: { title: 'RAG Retrieval Pipeline', requiredSkills: ['Python', 'LLM', 'RAG'] },
          skillBreakdown: new Map([['RAG', 92]]),
        },
      ],
    });

    assert.equal(res.categories.ml_ai.status, 'sufficient');
    assert.ok(res.categories.ml_ai.score >= 75);
    assert.equal(res.categories.ml_ai.details.cappedWithoutWorkMarkTask, false);
  });

  it('handles Tier A/B success, unavailable error states, Tier C link-only, and cooldown via API routes', async () => {
    const studentToken = jwt.sign({ id: studentId }, process.env.JWT_SECRET);
    const evalToken = jwt.sign({ id: evaluatorId }, process.env.JWT_SECRET);

    setConnectorOverrides({
      github: {
        fetchMetrics: async (handle) => ({
          login: handle,
          profileUrl: `https://github.com/${handle}`,
          publicRepos: 12,
          totalStars: 18,
          activeReposLast90d: 3,
          recentPushEvents90d: 14,
          topLanguages: [{ language: 'JavaScript' }, { language: 'Python' }],
          mlProjectSignals: { repoCount: 0, totalStars: 0, matchedRepos: [] },
        }),
      },
      codeforces: {
        fetchMetrics: async () => {
          throw new ConnectorError('NOT_FOUND', 'Codeforces handle "nobody" was not found.', 404);
        },
      },
      leetcode: {
        fetchMetrics: async () => {
          throw new ConnectorError('UNAVAILABLE', 'LeetCode GraphQL endpoint down.', 503);
        },
      },
    });

    // Connect GitHub (Tier A success)
    const ghRes = await invokeApp('PUT', '/api/profiles/me/github', {
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { handleOrUrl: 'https://github.com/octocat' },
    });
    assert.equal(ghRes.status, 200);
    assert.equal(ghRes.body.profile.status, 'connected');
    assert.ok(ghRes.body.categoryScore.categories.dev.score > 0);

    // Connect Codeforces with non-existent handle -> surfaced 'unavailable' with NOT_FOUND, never 0 metrics
    const cfRes = await invokeApp('PUT', '/api/profiles/me/codeforces', {
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { handleOrUrl: 'nobody' },
    });
    assert.equal(cfRes.status, 200);
    assert.equal(cfRes.body.profile.status, 'unavailable');
    assert.equal(cfRes.body.profile.lastSyncErrorCode, 'NOT_FOUND');
    assert.equal(cfRes.body.profile.rawMetrics, null);
    assert.equal(cfRes.body.categoryScore.categories.dsa.status, 'insufficient_data');

    // Connect Tier C NeetCode -> link_only, zero score weight
    const ncRes = await invokeApp('PUT', '/api/profiles/me/neetcode', {
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { handleOrUrl: 'https://neetcode.io/' },
    });
    assert.equal(ncRes.status, 200);
    assert.equal(ncRes.body.profile.status, 'link_only');
    assert.equal(ncRes.body.profile.tier, 'C');

    // Connect Tier B CodeChef with live mocked metrics -> contributes to DSA
    setConnectorOverrides({
      github: {
        fetchMetrics: async (handle) => ({
          login: handle,
          profileUrl: `https://github.com/${handle}`,
          publicRepos: 12,
          totalStars: 18,
          activeReposLast90d: 3,
          recentPushEvents90d: 14,
          topLanguages: [{ language: 'JavaScript' }, { language: 'Python' }],
          mlProjectSignals: { repoCount: 0, totalStars: 0, matchedRepos: [] },
        }),
      },
      codechef: {
        fetchMetrics: async (handle) => ({
          handle,
          profileUrl: `https://www.codechef.com/users/${handle}`,
          rating: 1900,
          highestRating: 1950,
          stars: 4,
          totalSolved: 240,
        }),
      },
      geeksforgeeks: {
        fetchMetrics: async (handle) => ({
          handle,
          profileUrl: `https://www.geeksforgeeks.org/user/${handle}/`,
          codingScore: 900,
          totalProblemsSolved: 300,
          podLongestStreak: 15,
        }),
      },
      hackerrank: {
        fetchMetrics: async (handle) => ({
          username: handle,
          profileUrl: `https://www.hackerrank.com/profile/${handle}`,
          problemSolvingStars: 5,
          problemSolvingSolved: 120,
          totalBadgeSolved: 210,
        }),
      },
    });

    const ccRes = await invokeApp('PUT', '/api/profiles/me/codechef', {
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { handleOrUrl: 'alice_cc' },
    });
    assert.equal(ccRes.status, 200);
    assert.equal(ccRes.body.profile.status, 'connected');
    assert.equal(ccRes.body.profile.tier, 'B');
    assert.ok(ccRes.body.categoryScore.categories.dsa.score > 0);
    assert.equal(ccRes.body.categoryScore.categories.dsa.details.platformBreakdown[0].normalizedWeightPercent, 100);

    // Immediate manual refresh on GitHub triggers 5-min cooldown (429 + retryAfterMs + nextSyncAt)
    const cooldownRes = await invokeApp('POST', '/api/profiles/me/github/refresh', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(cooldownRes.status, 429);
    assert.ok(cooldownRes.body.retryAfterMs > 0);
    assert.ok(cooldownRes.body.nextSyncAt);

    // Student cannot inspect another student via evaluator endpoint; evaluator can
    const studentDenied = await invokeApp('GET', `/api/profiles/student/${studentId}`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(studentDenied.status, 403);

    const evalAllowed = await invokeApp('GET', `/api/profiles/student/${studentId}`, {
      headers: { Authorization: `Bearer ${evalToken}` },
    });
    assert.equal(evalAllowed.status, 200);
    assert.equal(evalAllowed.body.connectedProfiles.length, 4);
    assert.ok(Array.isArray(evalAllowed.body.dsaMethodology));
    assert.equal(evalAllowed.body.dsaMethodology.length, 5);
  });

  it('preserves cached GitHub data and applies a shorter retry after a sync failure', async () => {
    const userToken = jwt.sign({ id: studentId }, process.env.JWT_SECRET);
    const headers = { Authorization: `Bearer ${userToken}` };
    const stale = new Date(Date.now() - 10 * 60_000);
    const savedMetrics = { publicRepos: 12, totalStars: 25 };
    await ConnectedProfile.findOneAndUpdate({ userId: studentId, platform: 'github' }, {
      userId: studentId, platform: 'github', tier: 'A', handle: 'octocat', status: 'connected',
      rawMetrics: savedMetrics, lastSyncedAt: stale, lastCheckedAt: stale,
    });
    setConnectorOverrides({ github: { fetchMetrics: async () => {
      throw new ConnectorError('UNAVAILABLE', 'GitHub temporarily unavailable.', 503);
    } } });

    const failed = await invokeApp('POST', '/api/profiles/me/github/refresh', { headers });
    assert.equal(failed.status, 200);
    assert.equal(failed.body.profile.status, 'connected');
    assert.equal(failed.body.profile.lastSyncErrorCode, 'UNAVAILABLE');
    assert.deepEqual(failed.body.profile.rawMetrics, savedMetrics);
    assert.equal(failed.body.profile.lastSyncedAt, stale.toISOString());
    assert.equal(failed.body.categoryScore.categories.dev.status, 'sufficient');

    const retry = await invokeApp('POST', '/api/profiles/me/github/refresh', { headers });
    assert.equal(retry.status, 429);
    assert.equal(retry.body.code, 'RETRY_PENDING');
    assert.ok(retry.body.retryAfterMs > 0 && retry.body.retryAfterMs <= 30_000);
  });

  it('gives a single connected Codeforces profile its full DSA sub-score', () => {
    const dsa = computeDsaScore({
      codeforces: {
        status: 'connected',
        handle: 'cf_user',
        rawMetrics: { rating: 1300, maxRating: 1300, solvedByDifficulty: {} },
      },
      leetcode: { status: 'unavailable', rawMetrics: { totalSolved: 100 } },
    });

    assert.equal(dsa.status, 'sufficient');
    assert.equal(dsa.score, 30);
    assert.equal(dsa.details.platformBreakdown.length, 1);
    assert.equal(dsa.details.platformBreakdown[0].nominalWeightPercent, 30);
    assert.equal(dsa.details.platformBreakdown[0].normalizedWeightPercent, 100);
    assert.equal(dsa.details.platformBreakdown[0].subScore, dsa.score);
  });

  it('normalizes DSA sub-weights to 100% across any 2-of-5 connected DSA platforms and runs hourly sync batch', async () => {
    // 2-of-5 test: only LeetCode (30% nominal) and CodeChef (15% nominal) connected
    const dsaTwoOfFive = computeDsaScore({
      leetcode: {
        status: 'connected',
        handle: 'lc_user',
        rawMetrics: { easySolved: 100, mediumSolved: 120, hardSolved: 30, totalSolved: 250, contestRating: 1850 },
      },
      codechef: {
        status: 'connected',
        handle: 'cc_user',
        rawMetrics: { rating: 1850, highestRating: 1920, stars: 4, totalSolved: 220 },
      },
      neetcode: { status: 'link_only', handle: 'nc_user', rawMetrics: null },
    });

    assert.equal(dsaTwoOfFive.status, 'sufficient');
    assert.equal(dsaTwoOfFive.details.connectedCount, 2);
    const totalPct = dsaTwoOfFive.details.platformBreakdown.reduce(
      (sum, p) => sum + p.normalizedWeightPercent,
      0
    );
    assert.equal(Math.round(totalPct), 100);
    assert.equal(dsaTwoOfFive.details.platformBreakdown[0].platform, 'leetcode');
    assert.equal(dsaTwoOfFive.details.platformBreakdown[0].normalizedWeightPercent, 66.7);
    assert.equal(dsaTwoOfFive.details.platformBreakdown[1].platform, 'codechef');
    assert.equal(dsaTwoOfFive.details.platformBreakdown[1].normalizedWeightPercent, 33.3);

    // Verify hourly scheduled sync batch picks up stale Tier A/B profiles
    const staleDate = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await ConnectedProfile.findOneAndUpdate(
      { userId: studentId, platform: 'hackerrank' },
      {
        userId: studentId,
        platform: 'hackerrank',
        tier: 'B',
        handle: 'hr_stale',
        profileUrl: 'https://www.hackerrank.com/profile/hr_stale',
        status: 'connected',
        lastCheckedAt: staleDate,
        rawMetrics: { problemSolvingStars: 3, problemSolvingSolved: 40, totalBadgeSolved: 60 },
      }
    );

    setConnectorOverrides({
      hackerrank: {
        fetchMetrics: async (handle) => ({
          username: handle,
          profileUrl: `https://www.hackerrank.com/profile/${handle}`,
          problemSolvingStars: 6,
          problemSolvingSolved: 180,
          totalBadgeSolved: 260,
        }),
      },
    });

    const origFind = ConnectedProfile.find;
    ConnectedProfile.find = (q = {}) => {
      if (q.tier) {
        const list = [...connectedProfiles.values()].filter((p) => p.tier === 'A' || p.tier === 'B');
        return makeChain(list);
      }
      return origFind(q);
    };

    const syncSummary = await runScheduledProfileSyncBatch();
    assert.equal(syncSummary.synced, 1);
    assert.equal(syncSummary.unavailable, 0);
  });
});

