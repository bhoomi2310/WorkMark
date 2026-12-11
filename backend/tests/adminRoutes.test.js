import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { Duplex } from 'node:stream';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_admin_routes_12345';

const { default: app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { default: Task } = await import('../models/Task.js');
const { default: Submission } = await import('../models/Submission.js');
const { default: SkillVerification } = await import('../models/SkillVerification.js');

const createChainableQuery = (resolvedValue) => {
  const chain = {
    select() { return chain; },
    populate() { return chain; },
    sort() { return chain; },
    skip() { return chain; },
    limit() { return chain; },
    then(resolve, reject) {
      return Promise.resolve(resolvedValue).then(resolve, reject);
    },
    catch(reject) {
      return Promise.resolve(resolvedValue).catch(reject);
    },
  };
  return chain;
};

const invokeApp = (app, { method = 'GET', path = '/', headers = {} }) =>
  new Promise((resolve, reject) => {
    const socket = new Duplex({
      read() {},
      write(_chunk, _encoding, cb) { cb(); },
    });
    socket.remoteAddress = '127.0.0.1';

    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = path;
    req.headers = {
      host: 'localhost',
      ...Object.fromEntries(
        Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
      ),
    };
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
      const result = origEnd(chunk, encoding, cb);
      const raw = Buffer.concat(chunks).toString('utf8');
      const headerSplit = raw.indexOf('\r\n\r\n');
      const bodyStr = headerSplit >= 0 ? raw.slice(headerSplit + 4) : raw;
      let json = null;
      try {
        json = bodyStr ? JSON.parse(bodyStr) : null;
      } catch {
        json = bodyStr;
      }
      resolve({ status: res.statusCode, body: json });
      return result;
    };

    res.on('error', reject);
    app(req, res);
  });

describe('Admin & Moderation API Routes', () => {
  const restorers = [];

  const adminId = new mongoose.Types.ObjectId().toString();
  const evaluatorId = new mongoose.Types.ObjectId().toString();
  const otherEvaluatorId = new mongoose.Types.ObjectId().toString();
  const studentId = new mongoose.Types.ObjectId().toString();
  const taskId = new mongoose.Types.ObjectId().toString();

  const usersById = {
    [adminId]: { _id: adminId, name: 'Admin User', email: 'admin@test.com', role: 'admin' },
    [evaluatorId]: { _id: evaluatorId, name: 'Eval One', email: 'eval@test.com', role: 'evaluator' },
    [otherEvaluatorId]: { _id: otherEvaluatorId, name: 'Eval Two', email: 'eval2@test.com', role: 'evaluator' },
    [studentId]: { _id: studentId, name: 'Student One', email: 'student@test.com', role: 'student' },
  };

  const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '1h' });

  const stubMethod = (target, method, impl) => {
    const original = target[method];
    target[method] = impl;
    restorers.push(() => {
      target[method] = original;
    });
  };

  afterEach(() => {
    while (restorers.length > 0) {
      restorers.pop()();
    }
  });

  const setupAuthUserLookup = () => {
    stubMethod(User, 'findById', (id) => {
      const user = usersById[id?.toString()] || null;
      return createChainableQuery(user);
    });
  };

  describe('GET /api/admin/submissions', () => {
    it('returns paginated submissions and status counts for admin', async () => {
      setupAuthUserLookup();
      const mockSubs = [
        {
          _id: new mongoose.Types.ObjectId().toString(),
          status: 'evaluated',
          submissionType: 'github',
          taskId: { _id: taskId, title: 'Rate Limiter' },
          studentId: { _id: studentId, name: 'Student One' },
        },
      ];

      stubMethod(Submission, 'find', (query) => {
        assert.strictEqual(query.status, 'evaluated');
        assert.strictEqual(query.taskId, taskId);
        return createChainableQuery(mockSubs);
      });
      stubMethod(Submission, 'countDocuments', async (query) => {
        if (!query || Object.keys(query).length === 0) return 5;
        if (query.status === 'evaluated' && query.taskId) return 1;
        if (query.status === 'pending') return 2;
        if (query.status === 'evaluating') return 1;
        if (query.status === 'evaluated') return 2;
        if (query.status === 'failed') return 0;
        return 1;
      });

      const res = await invokeApp(app, {
        path: `/api/admin/submissions?status=evaluated&taskId=${taskId}&page=1&limit=10`,
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      const body = res.body;

      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.submissions.length, 1);
      assert.strictEqual(body.pagination.total, 1);
      assert.strictEqual(body.statusCounts.total, 5);
      assert.strictEqual(body.statusCounts.pending, 2);
    });

    it('denies unauthenticated and non-admin callers', async () => {
      setupAuthUserLookup();

      const unauthRes = await invokeApp(app, { path: '/api/admin/submissions' });
      assert.strictEqual(unauthRes.status, 401);

      const studentRes = await invokeApp(app, {
        path: '/api/admin/submissions',
        headers: { Authorization: `Bearer ${signToken(studentId)}` },
      });
      assert.strictEqual(studentRes.status, 403);

      const evalRes = await invokeApp(app, {
        path: '/api/admin/submissions',
        headers: { Authorization: `Bearer ${signToken(evaluatorId)}` },
      });
      assert.strictEqual(evalRes.status, 403);
    });

    it('rejects invalid taskId filter cleanly with 400', async () => {
      setupAuthUserLookup();
      const res = await invokeApp(app, {
        path: '/api/admin/submissions?taskId=all',
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      assert.strictEqual(res.status, 400);
    });
  });

  describe('GET /api/admin/users', () => {
    it('lists users across all roles with roleCounts for admin', async () => {
      setupAuthUserLookup();
      const allUsers = Object.values(usersById);

      stubMethod(User, 'find', () => createChainableQuery(allUsers));
      stubMethod(User, 'countDocuments', async (query) => {
        if (!query || Object.keys(query).length === 0) return 4;
        if (query.role === 'student') return 1;
        if (query.role === 'evaluator') return 2;
        if (query.role === 'admin') return 1;
        return 4;
      });

      const res = await invokeApp(app, {
        path: '/api/admin/users?search=eval',
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      const body = res.body;

      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.users.length, 4);
      assert.strictEqual(body.roleCounts.evaluator, 2);
      assert.strictEqual(body.roleCounts.admin, 1);
      assert.strictEqual(body.roleCounts.student, 1);
    });

    it('denies evaluator and student callers', async () => {
      setupAuthUserLookup();

      const evalRes = await invokeApp(app, {
        path: '/api/admin/users',
        headers: { Authorization: `Bearer ${signToken(evaluatorId)}` },
      });
      assert.strictEqual(evalRes.status, 403);

      const studentRes = await invokeApp(app, {
        path: '/api/admin/users',
        headers: { Authorization: `Bearer ${signToken(studentId)}` },
      });
      assert.strictEqual(studentRes.status, 403);
    });
  });

  describe('DELETE /api/users/:id', () => {
    it('deletes a student and cleans up submissions, verifications, and task counts', async () => {
      setupAuthUserLookup();
      let deletedId = null;
      let deletedSubsFilter = null;
      let deletedVerifFilter = null;
      let updatedTaskArgs = null;

      stubMethod(Submission, 'find', () =>
        createChainableQuery([{ taskId }])
      );
      stubMethod(SkillVerification, 'deleteMany', async (filter) => {
        deletedVerifFilter = filter;
        return { deletedCount: 1 };
      });
      stubMethod(Submission, 'deleteMany', async (filter) => {
        deletedSubsFilter = filter;
        return { deletedCount: 1 };
      });
      stubMethod(Task, 'findByIdAndUpdate', async (id, update) => {
        updatedTaskArgs = { id, update };
        return {};
      });
      stubMethod(User, 'findByIdAndDelete', async (id) => {
        deletedId = id.toString();
        return usersById[studentId];
      });

      const res = await invokeApp(app, {
        method: 'DELETE',
        path: `/api/users/${studentId}`,
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      const body = res.body;

      assert.strictEqual(res.status, 200);
      assert.strictEqual(body.deletedUserId, studentId);
      assert.strictEqual(deletedId, studentId);
      assert.deepStrictEqual(deletedSubsFilter, { studentId });
      assert.deepStrictEqual(deletedVerifFilter, { studentId });
      assert.strictEqual(updatedTaskArgs.id, taskId);
      assert.deepStrictEqual(updatedTaskArgs.update, { $inc: { currentSubmissions: -1 } });
    });

    it('prevents self-deletion and deleting the last admin', async () => {
      const secondAdminId = new mongoose.Types.ObjectId().toString();
      const targetSingleAdmin = { _id: secondAdminId, role: 'admin', name: 'Other Admin' };

      stubMethod(User, 'findById', (id) => {
        const str = id?.toString();
        if (str === secondAdminId) return createChainableQuery(targetSingleAdmin);
        return createChainableQuery(usersById[str] || null);
      });
      stubMethod(User, 'countDocuments', async () => 1);

      const selfRes = await invokeApp(app, {
        method: 'DELETE',
        path: `/api/users/${adminId}`,
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      assert.strictEqual(selfRes.status, 400);

      const lastAdminRes = await invokeApp(app, {
        method: 'DELETE',
        path: `/api/users/${secondAdminId}`,
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      assert.strictEqual(lastAdminRes.status, 400);
    });

    it('returns 404 for nonexistent user and 403 for non-admin', async () => {
      setupAuthUserLookup();
      const missingId = new mongoose.Types.ObjectId().toString();

      const notFoundRes = await invokeApp(app, {
        method: 'DELETE',
        path: `/api/users/${missingId}`,
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      assert.strictEqual(notFoundRes.status, 404);

      const forbiddenRes = await invokeApp(app, {
        method: 'DELETE',
        path: `/api/users/${studentId}`,
        headers: { Authorization: `Bearer ${signToken(evaluatorId)}` },
      });
      assert.strictEqual(forbiddenRes.status, 403);
    });
  });

  describe('DELETE /api/tasks/:id moderation', () => {
    it('allows admin to delete any evaluator task, blocks non-owner evaluator, returns 404 if missing', async () => {
      setupAuthUserLookup();
      const ownedByOther = { _id: taskId, providerId: otherEvaluatorId };

      stubMethod(Task, 'findById', async (id) =>
        id === taskId ? ownedByOther : null
      );
      stubMethod(Task, 'findByIdAndDelete', async (id) =>
        id === taskId ? ownedByOther : null
      );

      // Non-owner evaluator denied
      const nonOwnerRes = await invokeApp(app, {
        method: 'DELETE',
        path: `/api/tasks/${taskId}`,
        headers: { Authorization: `Bearer ${signToken(evaluatorId)}` },
      });
      assert.strictEqual(nonOwnerRes.status, 403);

      // Student denied
      const studentRes = await invokeApp(app, {
        method: 'DELETE',
        path: `/api/tasks/${taskId}`,
        headers: { Authorization: `Bearer ${signToken(studentId)}` },
      });
      assert.strictEqual(studentRes.status, 403);

      // Admin allowed
      const adminRes = await invokeApp(app, {
        method: 'DELETE',
        path: `/api/tasks/${taskId}`,
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      assert.strictEqual(adminRes.status, 200);

      // Missing task returns 404
      const missingId = new mongoose.Types.ObjectId().toString();
      const missingRes = await invokeApp(app, {
        method: 'DELETE',
        path: `/api/tasks/${missingId}`,
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      assert.strictEqual(missingRes.status, 404);
    });
  });

  describe('GET /api/recruiter/search role permissions', () => {
    it('allows evaluator and admin, denies student', async () => {
      setupAuthUserLookup();
      stubMethod(User, 'find', () => createChainableQuery([]));
      stubMethod(User, 'countDocuments', async () => 0);

      const evalRes = await invokeApp(app, {
        path: '/api/recruiter/search',
        headers: { Authorization: `Bearer ${signToken(evaluatorId)}` },
      });
      assert.strictEqual(evalRes.status, 200);

      const adminRes = await invokeApp(app, {
        path: '/api/recruiter/search',
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      assert.strictEqual(adminRes.status, 200);

      const studentRes = await invokeApp(app, {
        path: '/api/recruiter/search',
        headers: { Authorization: `Bearer ${signToken(studentId)}` },
      });
      assert.strictEqual(studentRes.status, 403);
    });
  });

  describe('GET /api/admin/ai-provider-status', () => {
    it('returns provider chain status for admin and denies non-admin', async () => {
      setupAuthUserLookup();
      stubMethod(SkillVerification, 'aggregate', async () => [
        { _id: 'azure', count: 3, lastVerifiedAt: new Date().toISOString() },
      ]);

      const adminRes = await invokeApp(app, {
        path: '/api/admin/ai-provider-status',
        headers: { Authorization: `Bearer ${signToken(adminId)}` },
      });
      assert.strictEqual(adminRes.status, 200);
      assert.ok(Array.isArray(adminRes.body.providerOrder));
      assert.strictEqual(adminRes.body.providers.length, 3);
      assert.strictEqual(adminRes.body.usageByProvider.azure.totalVerifications, 3);

      const evalRes = await invokeApp(app, {
        path: '/api/admin/ai-provider-status',
        headers: { Authorization: `Bearer ${signToken(evaluatorId)}` },
      });
      assert.strictEqual(evalRes.status, 403);
    });
  });
});
