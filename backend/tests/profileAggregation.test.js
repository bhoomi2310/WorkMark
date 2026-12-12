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
import { calculateCategoryScores } from '../services/categoryScoringService.js';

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

    // Connect Tier C CodeChef + Codolio + LinkedIn -> link_only, zero score weight
    const ccRes = await invokeApp('PUT', '/api/profiles/me/codechef', {
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { handleOrUrl: 'https://www.codechef.com/users/alice' },
    });
    assert.equal(ccRes.status, 200);
    assert.equal(ccRes.body.profile.status, 'link_only');
    assert.equal(ccRes.body.profile.tier, 'C');

    // Immediate manual refresh on GitHub triggers 5-min cooldown (429)
    const cooldownRes = await invokeApp('POST', '/api/profiles/me/github/refresh', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(cooldownRes.status, 429);

    // Student cannot inspect another student via evaluator endpoint; evaluator can
    const studentDenied = await invokeApp('GET', `/api/profiles/student/${studentId}`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(studentDenied.status, 403);

    const evalAllowed = await invokeApp('GET', `/api/profiles/student/${studentId}`, {
      headers: { Authorization: `Bearer ${evalToken}` },
    });
    assert.equal(evalAllowed.status, 200);
    assert.equal(evalAllowed.body.connectedProfiles.length, 3);
  });
});

