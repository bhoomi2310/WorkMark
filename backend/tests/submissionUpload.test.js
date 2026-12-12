import assert from 'node:assert/strict';
import http from 'node:http';
import { Duplex } from 'node:stream';
import { before, beforeEach, after, test } from 'node:test';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Task from '../models/Task.js';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'local-upload-test-secret';
const { default: app } = await import('../server.js');
const userId = '507f1f77bcf86cd799439011';
const token = jwt.sign({ id: userId }, process.env.JWT_SECRET);
const boundary = 'workmark-upload-regression-boundary';
const originalFindUser = User.findById;
const originalFindTask = Task.findById;
let taskLookups = 0;

before(() => {
  User.findById = () => ({ select: async () => ({ _id: userId, role: 'student' }) });
  Task.findById = async () => { taskLookups++; return null; };
});

beforeEach(() => { taskLookups = 0; });

after(() => {
  User.findById = originalFindUser;
  Task.findById = originalFindTask;
});

function multipart(fields, files) {
  const chunks = fields.map(([name, value]) =>
    Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`));
  for (const [filename, mime, contents] of files) {
    chunks.push(
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: ${mime}\r\n\r\n`),
      contents,
      Buffer.from('\r\n'),
    );
  }
  return Buffer.concat([...chunks, Buffer.from(`--${boundary}--\r\n`)]);
}

function submit(fields, files, authorized = true) {
  const payload = multipart(fields, files);
  return new Promise((resolve, reject) => {
    const socket = new Duplex({
      read() {},
      write(_chunk, _encoding, callback) { callback(); },
    });
    socket.remoteAddress = '127.0.0.1';
    const req = new http.IncomingMessage(socket);
    req.method = 'POST';
    req.url = '/api/submissions';
    req.headers = {
      host: 'localhost',
      'content-type': `multipart/form-data; boundary=${boundary}`,
      'content-length': String(payload.length),
      ...(authorized ? { authorization: `Bearer ${token}` } : {}),
    };
    req.push(payload);
    req.complete = true;
    req.push(null);
    const res = new http.ServerResponse(req);
    const end = res.end.bind(res);
    res.end = (body, ...rest) => {
      const result = end(body, ...rest);
      resolve({ status: res.statusCode, body: JSON.parse(body) });
      return result;
    };
    app.handle(req, res, reject);
  });
}

const fields = [['submissionType', 'file'], ['taskId', '507f1f77bcf86cd799439012'], ['notes', 'Local regression test']];
const sourceFile = ['solution.js', 'text/javascript', Buffer.from('export default 1;')];

test('authenticated file and archive uploads reach the existing task lookup', async () => {
  for (const file of [sourceFile, ['source.zip', 'application/zip', Buffer.alloc(0)]]) {
    const response = await submit(fields, [file]);
    assert.equal(response.status, 404, response.body.message);
    assert.equal(response.body.message, 'Task not found');
  }
  assert.equal(taskLookups, 2);
});

test('rejects unsupported files before task lookup', async () => {
  const response = await submit(fields, [['application.exe', 'application/octet-stream', Buffer.from('data')]]);
  assert.equal(response.status, 400);
  assert.match(response.body.message, /File format not supported/);
  assert.equal(taskLookups, 0);
});

test('caps file bytes, file count, and multipart fields before task lookup', async () => {
  assert.equal((await submit(fields, [['large.zip', 'application/zip', Buffer.alloc(10 * 1024 * 1024 + 1)]])).status, 413);
  assert.equal((await submit(fields, [sourceFile, sourceFile])).status, 400);
  const extraFields = Array.from({ length: 9 }, (_, index) => [`extra${index}`, 'value']);
  assert.equal((await submit([...fields, ...extraFields], [sourceFile])).status, 400);
  assert.equal(taskLookups, 0);
});

test('requires authentication before multipart handling', async () => {
  assert.equal((await submit(fields, [sourceFile], false)).status, 401);
  assert.equal(taskLookups, 0);
});
