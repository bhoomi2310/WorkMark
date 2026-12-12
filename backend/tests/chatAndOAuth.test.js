import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { Duplex } from 'node:stream';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import mongoose from 'mongoose';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_chat_and_oauth_12345';

const { default: app } = await import('../server.js');
const { default: User } = await import('../models/User.js');
const { setChatClientForTest } = await import('../controllers/chatController.js');

const invokeJson = (appInstance, { method = 'GET', path = '/', body = null }) =>
  new Promise((resolve, reject) => {
    const socket = new Duplex({
      read() {},
      write(_chunk, _encoding, cb) {
        cb();
      },
    });
    socket.remoteAddress = '127.0.0.1';

    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = path;
    const payloadStr = body ? JSON.stringify(body) : null;
    req.headers = {
      host: 'localhost',
      ...(payloadStr
        ? {
            'content-type': 'application/json',
            'content-length': Buffer.byteLength(payloadStr).toString(),
          }
        : {}),
    };
    if (payloadStr) req.push(payloadStr);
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
    appInstance(req, res);
  });

describe('Gemini Chat Assistant & OAuth Routes', () => {
  const restorers = [];

  const stub = (obj, key, fn) => {
    const orig = obj[key];
    obj[key] = fn;
    restorers.push(() => {
      obj[key] = orig;
    });
  };

  afterEach(() => {
    setChatClientForTest(null);
    while (restorers.length > 0) restorers.pop()();
  });

  describe('POST /api/chat', () => {
    it('rejects empty messages with 400', async () => {
      const res = await invokeJson(app, {
        method: 'POST',
        path: '/api/chat',
        body: { message: '   ' },
      });
      assert.strictEqual(res.status, 400);
    });

    it('returns 503 when GEMINI_API_KEY is missing', async () => {
      const prevKey = process.env.GEMINI_API_KEY;
      delete process.env.GEMINI_API_KEY;
      restorers.push(() => {
        if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
      });

      const res = await invokeJson(app, {
        method: 'POST',
        path: '/api/chat',
        body: { message: 'How does WorkMark grade code?' },
      });
      assert.strictEqual(res.status, 503);
    });

    it('returns Gemini reply and forwards bounded conversation history', async () => {
      let capturedContents = null;
      setChatClientForTest({
        models: {
          generateContent: async ({ contents }) => {
            capturedContents = contents;
            return { text: 'WorkMark grades 7 weighted dimensions including Correctness (25%).' };
          },
        },
      });

      const res = await invokeJson(app, {
        method: 'POST',
        path: '/api/chat',
        body: {
          message: 'How does grading work?',
          history: [{ role: 'user', text: 'Hi' }, { role: 'model', text: 'Hello!' }],
        },
      });

      assert.strictEqual(res.status, 200);
      assert.ok(res.body.reply.includes('7 weighted dimensions'));
      assert.strictEqual(capturedContents.length, 3);
      assert.strictEqual(capturedContents[2].parts[0].text, 'How does grading work?');
    });
  });

  describe('OAuth Providers & LinkedIn Flow', () => {
    it('reports OAuth provider configuration flags', async () => {
      const res = await invokeJson(app, { path: '/api/auth/providers' });
      assert.strictEqual(res.status, 200);
      assert.strictEqual(typeof res.body.google, 'boolean');
      assert.strictEqual(typeof res.body.linkedin, 'boolean');
    });

    it('returns 501 for LinkedIn URL when unconfigured, and signed state URL when configured', async () => {
      const prevId = process.env.LINKEDIN_CLIENT_ID;
      const prevSecret = process.env.LINKEDIN_CLIENT_SECRET;
      delete process.env.LINKEDIN_CLIENT_ID;
      delete process.env.LINKEDIN_CLIENT_SECRET;
      restorers.push(() => {
        if (prevId !== undefined) process.env.LINKEDIN_CLIENT_ID = prevId;
        else delete process.env.LINKEDIN_CLIENT_ID;
        if (prevSecret !== undefined) process.env.LINKEDIN_CLIENT_SECRET = prevSecret;
        else delete process.env.LINKEDIN_CLIENT_SECRET;
      });

      const unconf = await invokeJson(app, { path: '/api/auth/linkedin/url?role=student' });
      assert.strictEqual(unconf.status, 501);

      process.env.LINKEDIN_CLIENT_ID = 'li_test_client';
      process.env.LINKEDIN_CLIENT_SECRET = 'li_test_secret';

      const conf = await invokeJson(app, {
        path: '/api/auth/linkedin/url?role=evaluator&redirectUri=http://localhost:3000/auth/linkedin/callback',
      });
      assert.strictEqual(conf.status, 200);
      assert.ok(conf.body.url.startsWith('https://www.linkedin.com/oauth/v2/authorization?'));
      const urlObj = new URL(conf.body.url);
      const stateJwt = urlObj.searchParams.get('state');
      const decoded = jwt.verify(stateJwt, process.env.JWT_SECRET);
      assert.strictEqual(decoded.role, 'evaluator');
      assert.strictEqual(decoded.purpose, 'linkedin_oauth');
    });

    it('exchanges LinkedIn code, creates user, and returns JWT', async () => {
      const prevId = process.env.LINKEDIN_CLIENT_ID;
      const prevSecret = process.env.LINKEDIN_CLIENT_SECRET;
      process.env.LINKEDIN_CLIENT_ID = 'li_test_client';
      process.env.LINKEDIN_CLIENT_SECRET = 'li_test_secret';
      restorers.push(() => {
        if (prevId !== undefined) process.env.LINKEDIN_CLIENT_ID = prevId;
        else delete process.env.LINKEDIN_CLIENT_ID;
        if (prevSecret !== undefined) process.env.LINKEDIN_CLIENT_SECRET = prevSecret;
        else delete process.env.LINKEDIN_CLIENT_SECRET;
      });

      stub(axios, 'post', async () => ({ data: { access_token: 'li_access_tok' } }));
      stub(axios, 'get', async () => ({
        data: { sub: 'li_sub_999', email: 'li.user@example.com', name: 'LinkedIn Dev' },
      }));
      stub(User, 'findOne', async () => null);
      const createdId = new mongoose.Types.ObjectId();
      stub(User, 'create', async (doc) => ({
        _id: createdId,
        name: doc.name,
        email: doc.email,
        role: doc.role,
        onboardingCompleted: true,
      }));

      const state = jwt.sign({ role: 'student', purpose: 'linkedin_oauth' }, process.env.JWT_SECRET);
      const res = await invokeJson(app, {
        method: 'POST',
        path: '/api/auth/linkedin',
        body: { code: 'auth_code_123', state, redirectUri: 'http://localhost:3000/auth/linkedin/callback' },
      });

      assert.strictEqual(res.status, 200);
      assert.strictEqual(res.body.email, 'li.user@example.com');
      assert.strictEqual(res.body.role, 'student');
      assert.ok(res.body.token);
    });
  });
});

