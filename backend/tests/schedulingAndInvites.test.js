import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { Duplex } from 'node:stream';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import app from '../server.js';
import User from '../models/User.js';
import Task from '../models/Task.js';
import InterviewSlot from '../models/InterviewSlot.js';
import Interview from '../models/Interview.js';
import AssessmentInvite from '../models/AssessmentInvite.js';
import emailService from '../services/emailService.js';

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
    const normalizedHeaders = { host: 'localhost' };
    Object.entries(headers).forEach(([k, v]) => {
      normalizedHeaders[k.toLowerCase()] = v;
    });
    req.headers = normalizedHeaders;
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
    skip() { return chain; },
    limit() { return chain; },
    then(resolve, reject) { return Promise.resolve(value).then(resolve, reject); },
    catch(reject) { return Promise.resolve(value).catch(reject); },
  };
  return chain;
}

describe('Phase 9 Scheduling & Assessment Invites', () => {
  const savedJwtSecret = process.env.JWT_SECRET;
  const savedSmtp = {
    EMAIL_PROVIDER: process.env.EMAIL_PROVIDER,
    RESEND_API_KEY: process.env.RESEND_API_KEY,
    EMAIL_FROM: process.env.EMAIL_FROM,
    SMTP_HOST: process.env.SMTP_HOST,
    SMTP_PORT: process.env.SMTP_PORT,
    SMTP_SECURE: process.env.SMTP_SECURE,
    SMTP_USER: process.env.SMTP_USER,
    SMTP_PASS: process.env.SMTP_PASS,
    SMTP_FROM: process.env.SMTP_FROM,
  };

  const evaluatorId = new mongoose.Types.ObjectId();
  const studentId = new mongoose.Types.ObjectId();
  const taskId = new mongoose.Types.ObjectId();

  const users = new Map();
  const tasks = new Map();
  const slots = new Map();
  const interviews = new Map();
  const invites = new Map();

  let originals = {};

  function restoreModels() {
    Object.entries(originals).forEach(([key, map]) => {
      const target =
        key === 'User'
          ? User
          : key === 'Task'
          ? Task
          : key === 'InterviewSlot'
          ? InterviewSlot
          : key === 'Interview'
          ? Interview
          : AssessmentInvite;
      Object.entries(map).forEach(([fn, impl]) => {
        target[fn] = impl;
      });
    });
  }

  function hydrateInterview(doc) {
    if (!doc) return null;
    const owner = users.get(String(doc.ownerId)) || { _id: doc.ownerId, name: 'Evaluator', email: 'eval@demo.com' };
    const slot = doc.slotId ? slots.get(String(doc.slotId)) || doc.slotId : null;
    const task = doc.taskId ? tasks.get(String(doc.taskId)) || null : null;
    const proposedSlotsHydrated = Array.isArray(doc.proposedSlotIds)
      ? doc.proposedSlotIds.map((sid) => slots.get(String(sid)) || sid)
      : [];
    const obj = {
      ...doc,
      ownerId: owner,
      candidateId: doc.candidateId,
      slotId: slot,
      proposedSlotIds: proposedSlotsHydrated,
      taskId: task,
      save: async function () {
        interviews.set(String(this._id), { ...doc, ...this, ownerId: doc.ownerId, candidateId: doc.candidateId, slotId: this.slotId?._id || this.slotId, taskId: doc.taskId?._id || doc.taskId });
        return this;
      },
    };
    const chain = {
      select() { return chain; },
      populate(field) {
        if (field === 'candidateId') {
          obj.candidateId = users.get(String(doc.candidateId)) || doc.candidateId;
        }
        return chain;
      },
      sort() { return chain; },
      skip() { return chain; },
      limit() { return chain; },
      then(resolve, reject) { return Promise.resolve(obj).then(resolve, reject); },
      catch(reject) { return Promise.resolve(obj).catch(reject); },
    };
    return chain;
  }

  function hydrateInvite(doc) {
    if (!doc) return null;
    const task = doc.taskId ? (tasks.get(String(doc.taskId)) || null) : null;
    const cand = doc.candidateId ? users.get(String(doc.candidateId)) || null : null;
    const sender = doc.createdBy ? users.get(String(doc.createdBy)) || null : null;
    return {
      ...doc,
      createdBy: sender || doc.createdBy,
      taskId: task,
      candidateId: cand,
      save: async function () {
        invites.set(String(this._id), {
          ...doc,
          ...this,
          createdBy: doc.createdBy,
          taskId: doc.taskId,
          candidateId: this.candidateId?._id || this.candidateId || null,
        });
        return this;
      },
    };
  }

  beforeEach(() => {
    process.env.JWT_SECRET = 'phase9-test-secret-32-chars-min';
    delete process.env.EMAIL_PROVIDER;
    delete process.env.RESEND_API_KEY;
    delete process.env.EMAIL_FROM;
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_PORT;
    delete process.env.SMTP_SECURE;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASS;
    delete process.env.SMTP_FROM;
    emailService.setEmailTransporterOverride(null);
    emailService.setResendRequestOverride(null);
    emailService.setEmailRetryDelayOverride(0);

    users.clear();
    tasks.clear();
    slots.clear();
    interviews.clear();
    invites.clear();

    users.set(String(evaluatorId), {
      _id: evaluatorId,
      name: 'Evaluator Lead',
      email: 'eval@workmark.test',
      role: 'evaluator',
    });
    users.set(String(studentId), {
      _id: studentId,
      name: 'Candidate Student',
      email: 'student@workmark.test',
      role: 'student',
    });
    tasks.set(String(taskId), {
      _id: taskId,
      title: 'Distributed Cache Task',
      description: 'Build an LRU cache.',
      difficulty: 'intermediate',
      requiredSkills: ['Node.js', 'Caching'],
      deadline: new Date(Date.now() + 14 * 86400 * 1000),
      status: 'active',
      providerId: evaluatorId,
    });

    originals = {
      User: { findById: User.findById, findOne: User.findOne, create: User.create },
      Task: { findById: Task.findById },
      InterviewSlot: {
        insertMany: InterviewSlot.insertMany,
        find: InterviewSlot.find,
        findById: InterviewSlot.findById,
        countDocuments: InterviewSlot.countDocuments,
        findOneAndUpdate: InterviewSlot.findOneAndUpdate,
        updateMany: InterviewSlot.updateMany,
      },
      Interview: {
        create: Interview.create,
        find: Interview.find,
        findById: Interview.findById,
        updateMany: Interview.updateMany,
      },
      AssessmentInvite: {
        create: AssessmentInvite.create,
        find: AssessmentInvite.find,
        findById: AssessmentInvite.findById,
        findOne: AssessmentInvite.findOne,
        findOneAndUpdate: AssessmentInvite.findOneAndUpdate,
        updateMany: AssessmentInvite.updateMany,
      },
    };

    User.findById = (id) => makeChain(users.get(String(id)) || null);
    User.findOne = (q) => {
      const email = String(q?.email || '').toLowerCase();
      const found = [...users.values()].find((u) => u.email.toLowerCase() === email) || null;
      return makeChain(found);
    };
    User.create = async (data) => {
      const u = { _id: new mongoose.Types.ObjectId(), onboardingCompleted: true, ...data };
      users.set(String(u._id), u);
      return u;
    };
    Task.findById = (id) => makeChain(tasks.get(String(id)) || null);

    InterviewSlot.insertMany = async (docs) => {
      const out = docs.map((d) => {
        const doc = { _id: new mongoose.Types.ObjectId(), ...d };
        slots.set(String(doc._id), doc);
        return doc;
      });
      return out;
    };
    InterviewSlot.find = (q = {}) => {
      let list = [...slots.values()].filter((s) => {
        if (q._id?.$in && !q._id.$in.some((id) => String(id?._id || id) === String(s._id))) return false;
        if (q.ownerId && String(s.ownerId) !== String(q.ownerId)) return false;
        if (q.status && s.status !== q.status) return false;
        if (q.startTime?.$gt && !(new Date(s.startTime) > q.startTime.$gt)) return false;
        return true;
      });
      list.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
      return makeChain(list);
    };
    InterviewSlot.updateMany = async (q = {}, update = {}) => {
      let modifiedCount = 0;
      for (const [id, s] of slots.entries()) {
        if (q._id?.$in && !q._id.$in.some((x) => String(x) === String(s._id))) continue;
        if (q._id?.$ne && String(s._id) === String(q._id.$ne)) continue;
        if (q.status && s.status !== q.status) continue;
        slots.set(id, { ...s, ...(update.$set || {}) });
        modifiedCount++;
      }
      return { modifiedCount };
    };
    InterviewSlot.findById = (id) => {
      const s = slots.get(String(id));
      return makeChain(s ? { ...s, save: async function () { slots.set(String(this._id), { ...this }); return this; } } : null);
    };
    InterviewSlot.countDocuments = async (q = {}) => {
      return [...slots.values()].filter((s) => {
        if (q.ownerId && String(s.ownerId) !== String(q.ownerId)) return false;
        if (q.status && s.status !== q.status) return false;
        if (q.startTime?.$gt && !(new Date(s.startTime) > q.startTime.$gt)) return false;
        return true;
      }).length;
    };
    InterviewSlot.findOneAndUpdate = async (q, update) => {
      const found = slots.get(String(q._id));
      if (!found) return null;
      if (q.ownerId && String(found.ownerId) !== String(q.ownerId)) return null;
      if (q.status && found.status !== q.status) return null;
      if (q.startTime?.$gt && !(new Date(found.startTime) > q.startTime.$gt)) return null;
      const updated = { ...found, ...(update.$set || {}) };
      slots.set(String(found._id), updated);
      return updated;
    };

    Interview.create = async (data) => {
      const doc = { _id: new mongoose.Types.ObjectId(), createdAt: new Date(), ...data };
      interviews.set(String(doc._id), doc);
      return doc;
    };
    Interview.find = (q = {}) => {
      const list = [...interviews.values()]
        .filter((iv) => {
          if (q.candidateId && String(iv.candidateId) !== String(q.candidateId)) return false;
          if (q.ownerId && String(iv.ownerId) !== String(q.ownerId)) return false;
          return true;
        })
        .map((iv) => ({
          ...iv,
          ownerId: users.get(String(iv.ownerId)) || iv.ownerId,
          candidateId: users.get(String(iv.candidateId)) || iv.candidateId,
          slotId: iv.slotId ? slots.get(String(iv.slotId)) || iv.slotId : null,
          proposedSlotIds: Array.isArray(iv.proposedSlotIds)
            ? iv.proposedSlotIds.map((sid) => slots.get(String(sid)) || sid)
            : [],
          taskId: iv.taskId ? tasks.get(String(iv.taskId)) || null : null,
        }));
      return makeChain(list);
    };
    Interview.findById = (id) => {
      const doc = interviews.get(String(id));
      return doc ? hydrateInterview(doc) : makeChain(null);
    };
    Interview.updateMany = async () => ({ modifiedCount: 0 });

    AssessmentInvite.create = async (data) => {
      const doc = { _id: data._id || new mongoose.Types.ObjectId(), createdAt: new Date(), ...data };
      invites.set(String(doc._id), doc);
      return doc;
    };
    AssessmentInvite.find = (q = {}) => {
      const list = [...invites.values()]
        .filter((inv) => {
          if (q.createdBy && String(inv.createdBy) !== String(q.createdBy)) return false;
          if (Array.isArray(q.$or)) {
            const matched = q.$or.some((cond) => {
              if (cond.candidateId && String(inv.candidateId) === String(cond.candidateId)) return true;
              if (cond.candidateEmail && inv.candidateEmail?.toLowerCase() === cond.candidateEmail.toLowerCase()) return true;
              return false;
            });
            if (!matched) return false;
          }
          return true;
        })
        .map(hydrateInvite);
      return makeChain(list);
    };
    AssessmentInvite.findById = (id) => makeChain(hydrateInvite(invites.get(String(id))));
    AssessmentInvite.findOne = (q = {}) => {
      const found = [...invites.values()].find((inv) => {
        if (q._id && String(inv._id) !== String(q._id)) return false;
        if (q.jti && inv.jti !== q.jti) return false;
        if (q.tokenHash && inv.tokenHash !== q.tokenHash) return false;
        return true;
      });
      return makeChain(hydrateInvite(found));
    };
    AssessmentInvite.findOneAndUpdate = async (q, update) => {
      const found = [...invites.values()].find((inv) => {
        if (q._id && String(inv._id) !== String(q._id)) return false;
        if (q.tokenHash && inv.tokenHash !== q.tokenHash) return false;
        if (q.candidateEmail && inv.candidateEmail !== q.candidateEmail) return false;
        if (q.status?.$in && !q.status.$in.includes(inv.status)) return false;
        return true;
      });
      if (!found) return null;
      const updated = { ...found, ...(update.$set || {}) };
      invites.set(String(found._id), updated);
      return updated;
    };
    AssessmentInvite.updateMany = async (q, update) => {
      let modifiedCount = 0;
      for (const [id, inv] of invites.entries()) {
        if (q.createdBy && String(inv.createdBy) !== String(q.createdBy)) continue;
        if (q.status?.$in && !q.status.$in.includes(inv.status)) continue;
        if (q.expiresAt?.$lte && !(new Date(inv.expiresAt) <= q.expiresAt.$lte)) continue;
        invites.set(id, { ...inv, ...(update.$set || {}) });
        modifiedCount++;
      }
      return { modifiedCount };
    };
  });

  afterEach(() => {
    restoreModels();
    emailService.setEmailTransporterOverride(null);
    emailService.setResendRequestOverride(null);
    emailService.setEmailRetryDelayOverride(null);
    process.env.JWT_SECRET = savedJwtSecret;
    Object.entries(savedSmtp).forEach(([k, v]) => {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    });
  });

  it('honestly marks emailDelivery as not_configured and never fakes sent when SMTP is unconfigured', async () => {
    const evalToken = jwt.sign({ id: evaluatorId }, process.env.JWT_SECRET);

    // Must require at least one open slot first
    const noSlotRes = await invokeApp('POST', '/api/scheduling/interviews', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: { candidateId: String(studentId), taskId: String(taskId) },
    });
    assert.equal(noSlotRes.status, 400);

    // Create an open future slot
    const start = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    const end = new Date(Date.now() + 48.5 * 3600 * 1000).toISOString();
    const slotRes = await invokeApp('POST', '/api/scheduling/slots', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: { startTime: start, endTime: end, title: 'Architecture Review' },
    });
    assert.equal(slotRes.status, 201);

    // Request interview -> SMTP unconfigured, must store not_configured truthfully
    const ivRes = await invokeApp('POST', '/api/scheduling/interviews', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: { candidateId: String(studentId), taskId: String(taskId), notes: 'Bring system diagram' },
    });
    assert.equal(ivRes.status, 201);
    assert.equal(ivRes.body.emailDelivery.status, 'not_configured');
    assert.equal(ivRes.body.interview.status, 'requested');
    assert.equal(ivRes.body.interview.inviteEmailDelivery.status, 'not_configured');

    // Create assessment invite -> must store status: 'created' (NOT 'sent') when SMTP is unconfigured
    const inviteRes = await invokeApp('POST', '/api/invites', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: { taskId: String(taskId), candidateEmail: 'newperson@workmark.test', candidateName: 'New Person' },
    });
    assert.equal(inviteRes.status, 201);
    assert.equal(inviteRes.body.emailDelivery.status, 'not_configured');
    assert.equal(inviteRes.body.invite.status, 'created');
    assert.ok(inviteRes.body.inviteUrl.includes('/invites/accept/'));
  });

  it('sends real email envelopes when SMTP transporter is configured and prevents double-booking', async () => {
    const evalToken = jwt.sign({ id: evaluatorId }, process.env.JWT_SECRET);
    const studentToken = jwt.sign({ id: studentId }, process.env.JWT_SECRET);
    const sentMessages = [];
    emailService.setEmailTransporterOverride({
      sendMail: async (msg) => {
        sentMessages.push(msg);
        return { messageId: `<msg-${sentMessages.length}@workmark.test>` };
      },
    });

    const start = new Date(Date.now() + 72 * 3600 * 1000).toISOString();
    const end = new Date(Date.now() + 72.5 * 3600 * 1000).toISOString();
    const slotRes = await invokeApp('POST', '/api/scheduling/slots', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: { startTime: start, endTime: end, title: 'Code Walkthrough' },
    });
    assert.equal(slotRes.status, 201);
    const slotId = slotRes.body._id;

    const ivRes = await invokeApp('POST', '/api/scheduling/interviews', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: { candidateId: String(studentId), taskId: String(taskId) },
    });
    assert.equal(ivRes.status, 201);
    assert.equal(ivRes.body.emailDelivery.status, 'sent');
    assert.equal(sentMessages.length, 1);

    const availRes = await invokeApp('GET', `/api/scheduling/interviews/${ivRes.body.interview._id}/slots`, {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(availRes.status, 200);
    assert.equal(availRes.body.slots.length, 1);

    const bookRes = await invokeApp('POST', `/api/scheduling/interviews/${ivRes.body.interview._id}/book`, {
      headers: { Authorization: `Bearer ${studentToken}` },
      body: { slotId },
    });
    assert.equal(bookRes.status, 200);
    assert.equal(bookRes.body.interview.status, 'confirmed');
    // Confirmed sends email to candidate AND interviewer
    assert.equal(sentMessages.length, 3);
    assert.equal(bookRes.body.emailDelivery.candidate.status, 'sent');
    assert.equal(bookRes.body.emailDelivery.interviewer.status, 'sent');

    // Second booking attempt on already-booked slot must fail cleanly
    const secondIv = await invokeApp('POST', '/api/scheduling/interviews', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: { candidateId: String(studentId) },
    });
    assert.equal(secondIv.status, 400); // No open slots remain!
  });

  it('rejects single-purpose invite tokens from general auth endpoints and walks unregistered candidate through accept -> register', async () => {
    const evalToken = jwt.sign({ id: evaluatorId }, process.env.JWT_SECRET);
    const sentMessages = [];
    emailService.setEmailTransporterOverride({
      sendMail: async (msg) => {
        sentMessages.push(msg);
        return { messageId: '<invite@workmark.test>' };
      },
    });

    const createRes = await invokeApp('POST', '/api/invites', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: {
        taskId: String(taskId),
        candidateEmail: 'unregistered@example.com',
        candidateName: 'Unregistered Dev',
        expiresInDays: 5,
      },
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.invite.status, 'sent');
    assert.equal(sentMessages.length, 1);

    const rawToken = decodeURIComponent(createRes.body.inviteUrl.split('/invites/accept/')[1]);

    // 1. Invite JWT cannot be used as general Bearer auth token
    const authAttempt = await invokeApp('GET', '/api/scheduling/interviews', {
      headers: { Authorization: `Bearer ${rawToken}` },
    });
    assert.equal(authAttempt.status, 401);

    // 2. Public invite acceptance reports accountExists: false and marks status opened
    const acceptRes = await invokeApp('GET', `/api/invites/accept/${encodeURIComponent(rawToken)}`);
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.accountExists, false);
    assert.equal(acceptRes.body.status, 'opened');
    assert.equal(acceptRes.body.task._id, String(taskId));

    // 3. Candidate registers with inviteToken -> marks invite started
    const regRes = await invokeApp('POST', '/api/auth/register', {
      body: {
        name: 'Unregistered Dev',
        email: 'unregistered@example.com',
        password: 'password123',
        role: 'student',
        inviteToken: rawToken,
      },
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.role, 'student');

    const storedInvite = invites.get(String(createRes.body.invite._id));
    assert.equal(storedInvite.status, 'started');
  });

  it('sends a direct interview invite with inline proposed times without pre-publishing slots', async () => {
    const evalToken = jwt.sign({ id: evaluatorId }, process.env.JWT_SECRET);
    const studentToken = jwt.sign({ id: studentId }, process.env.JWT_SECRET);
    const opt1Start = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const opt1End = new Date(Date.now() + 24.5 * 3600 * 1000).toISOString();
    const opt2Start = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
    const opt2End = new Date(Date.now() + 48.5 * 3600 * 1000).toISOString();

    const directRes = await invokeApp('POST', '/api/scheduling/interviews', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: {
        candidateId: String(studentId),
        taskId: String(taskId),
        title: 'Task Walkthrough & Follow-up',
        meetingLink: 'https://meet.workmark.test/demo',
        notes: 'Liked your Redis limiter implementation.',
        proposedSlots: [
          { startTime: opt1Start, endTime: opt1End },
          { startTime: opt2Start, endTime: opt2End },
        ],
      },
    });
    assert.equal(directRes.status, 201);
    assert.equal(directRes.body.interview.proposedSlotIds.length, 2);

    const availRes = await invokeApp(
      'GET',
      `/api/scheduling/interviews/${directRes.body.interview._id}/slots`,
      { headers: { Authorization: `Bearer ${studentToken}` } }
    );
    assert.equal(availRes.status, 200);
    assert.equal(availRes.body.slots.length, 2);
  });

  it('creates external OA invite (e.g. HackerRank link), tracks opens, exposes on /my, and rejects invalid protocols', async () => {
    const evalToken = jwt.sign({ id: evaluatorId }, process.env.JWT_SECRET);
    const studentToken = jwt.sign({ id: studentId }, process.env.JWT_SECRET);

    const badUrlRes = await invokeApp('POST', '/api/invites', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: {
        inviteType: 'external_oa',
        assessmentPlatform: 'HackerRank',
        assessmentTitle: 'HackerRank Backend OA',
        externalUrl: 'javascript:alert(1)',
        candidateEmail: 'student@workmark.test',
      },
    });
    assert.equal(badUrlRes.status, 400);

    const oaRes = await invokeApp('POST', '/api/invites', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: {
        inviteType: 'external_oa',
        assessmentPlatform: 'HackerRank',
        assessmentTitle: 'HackerRank Backend OA',
        externalUrl: 'https://www.hackerrank.com/tests/workmark-oa-123',
        candidateEmail: 'student@workmark.test',
        candidateName: 'Candidate Student',
      },
    });
    assert.equal(oaRes.status, 201);
    assert.equal(oaRes.body.invite.inviteType, 'external_oa');
    assert.equal(oaRes.body.invite.assessmentPlatform, 'HackerRank');
    assert.equal(oaRes.body.invite.externalUrl, 'https://www.hackerrank.com/tests/workmark-oa-123');

    const myRes = await invokeApp('GET', '/api/invites/my', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    assert.equal(myRes.status, 200);
    assert.equal(myRes.body.invites.length, 1);
    assert.equal(myRes.body.invites[0].externalUrl, 'https://www.hackerrank.com/tests/workmark-oa-123');

    const oaToken = decodeURIComponent(oaRes.body.inviteUrl.split('/invites/accept/')[1]);
    const acceptRes = await invokeApp('GET', `/api/invites/accept/${encodeURIComponent(oaToken)}`);
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.inviteType, 'external_oa');
    assert.equal(acceptRes.body.externalUrl, 'https://www.hackerrank.com/tests/workmark-oa-123');
    assert.equal(acceptRes.body.status, 'opened');
  });

  it('dispatches assessment invites and interview notifications through Resend when EMAIL_PROVIDER=resend', async () => {
    process.env.EMAIL_PROVIDER = 'resend';
    process.env.RESEND_API_KEY = 're_test_resend_secret_token_999';
    process.env.EMAIL_FROM = 'WorkMark <noreply@workmark.example>';

    const capturedRequests = [];
    emailService.setResendRequestOverride(async (url, body, config) => {
      capturedRequests.push({ url, body, headers: config?.headers });
      return { data: { id: `re_msg_${capturedRequests.length}` } };
    });

    const evalToken = jwt.sign({ id: evaluatorId }, process.env.JWT_SECRET);

    const inviteRes = await invokeApp('POST', '/api/invites', {
      headers: { Authorization: `Bearer ${evalToken}` },
      body: {
        taskId: String(taskId),
        candidateEmail: 'resend.candidate@example.com',
        candidateName: 'Resend Candidate',
      },
    });

    assert.equal(inviteRes.status, 201);
    assert.equal(inviteRes.body.emailDelivery.status, 'sent');
    assert.equal(inviteRes.body.emailDelivery.provider, 'resend');
    assert.equal(inviteRes.body.invite.status, 'sent');
    assert.equal(capturedRequests.length, 1);
    assert.equal(capturedRequests[0].url, 'https://api.resend.com/emails');
    assert.equal(capturedRequests[0].body.from, 'WorkMark <noreply@workmark.example>');
    assert.deepEqual(capturedRequests[0].body.to, ['resend.candidate@example.com']);
    assert.equal(capturedRequests[0].headers.Authorization, 'Bearer re_test_resend_secret_token_999');

    const listRes = await invokeApp('GET', '/api/invites', {
      headers: { Authorization: `Bearer ${evalToken}` },
    });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.emailConfigured, true);
    assert.equal(listRes.body.smtpConfigured, true);
    assert.equal(listRes.body.emailProvider, 'resend');
  });
});
