import assert from 'node:assert/strict';
import http from 'node:http';
import { Duplex } from 'node:stream';
import { test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.RENDER = 'true';
const { default: renderApp } = await import('../server.js');
process.env.RENDER = 'false';
const { default: localApp } = await import('../server.js?local');

function request(app, headers, path = '/api/auth/login', method = 'POST') {
  return new Promise((resolve, reject) => {
    const socket = new Duplex({
      read() {},
      write(_chunk, _encoding, callback) { callback(); },
    });
    socket.remoteAddress = '10.0.0.10';
    const req = new http.IncomingMessage(socket);
    req.url = path;
    req.method = method;
    req.headers = { host: 'localhost', ...headers };
    req.push(null);

    const res = new http.ServerResponse(req);
    const end = res.end.bind(res);
    res.end = (...args) => {
      const result = end(...args);
      resolve({ status: res.statusCode, ip: req.ip });
      return result;
    };
    app.handle(req, res, reject);
  });
}

test('Render limits login by edge client and ignores forged forwarded prefixes', async () => {
  const clientIp = '203.0.113.7';
  const headersFor = (ip, prefix) => ({
    'cf-connecting-ip': ip,
    'x-forwarded-for': `${prefix}, ${ip}, 198.51.100.10, 10.0.0.11`,
  });

  for (let attempt = 1; attempt <= 41; attempt++) {
    const result = await request(renderApp, headersFor(clientIp, `192.0.2.${attempt}`));
    assert.deepEqual(result, { status: attempt <= 40 ? 400 : 429, ip: clientIp });
  }

  assert.deepEqual(await request(renderApp, headersFor('203.0.113.8', '192.0.2.41')), {
    status: 400,
    ip: '203.0.113.8',
  });
});

test('Render falls back to the socket IP when the forwarding chain lacks a matching edge IP', async () => {
  const forwarded = '192.0.2.100, 198.51.100.10, 10.0.0.11';
  for (const headers of [
    { 'x-forwarded-for': forwarded },
    { 'x-forwarded-for': forwarded, 'cf-connecting-ip': '203.0.113.7' },
    { 'x-forwarded-for': '203.0.113.7, 198.51.100.10', 'cf-connecting-ip': '203.0.113.7' },
  ]) {
    assert.deepEqual(await request(renderApp, headers, '/api/health', 'GET'), {
      status: 200,
      ip: '10.0.0.10',
    });
  }
});

test('local Express keeps proxy trust disabled and uses the direct socket IP', async () => {
  assert.equal(localApp.get('trust proxy'), false);
  assert.deepEqual(await request(localApp, {}, '/api/health', 'GET'), {
    status: 200,
    ip: '10.0.0.10',
  });
});
