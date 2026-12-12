import assert from 'node:assert/strict';
import { test } from 'node:test';
import axios from 'axios';
import { githubConnector } from '../services/connectors/githubConnector.js';
import { normalizePlatformInput } from '../services/connectors/profileConnectorBase.js';

test('GitHub accepts profile URLs and rejects repository URLs', () => {
  assert.equal(normalizePlatformInput('github', 'https://github.com/octocat/').handle, 'octocat');
  assert.throws(() => normalizePlatformInput('github', 'https://github.com/octocat/example'), { code: 'INVALID_INPUT' });
});

test('a rejected token falls back to public access and repository pagination continues', async (t) => {
  const original = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = 'test-token-not-a-credential';
  t.after(() => {
    if (original === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = original;
  });
  const calls = t.mock.method(axios, 'get', async (url, { headers, params }) => {
    if (headers.Authorization) throw { response: { status: 401 } };
    if (url.endsWith('/users/octocat')) return { data: { login: 'octocat', public_repos: 2 } };
    if (url.endsWith('/repos')) return params.page === 1
      ? { data: [{ language: 'Go', stargazers_count: 2 }], headers: { link: '<https://api.github.com/page/2>; rel="next"' } }
      : { data: [{ language: 'Python', stargazers_count: 3 }], headers: {} };
    return { data: [] };
  });
  const metrics = await githubConnector.fetchMetrics('octocat');
  assert.equal(metrics.totalStars, 5);
  assert.equal(metrics.nonForkReposSampled, 2);
  assert.equal(calls.mock.calls.length, 5);
  assert.equal(calls.mock.calls.filter(({ arguments: [, options] }) => options.headers.Authorization).length, 1);
});

test('GitHub retains its retry window and does not retry rate limits immediately', async (t) => {
  const call = t.mock.method(axios, 'get', async () => {
    throw { response: { status: 429, headers: { 'retry-after': '300' } } };
  });
  await assert.rejects(githubConnector.fetchMetrics('octocat'), (error) =>
    error.code === 'RATE_LIMITED' && error.retryAfterMs === 300_000);
  assert.equal(call.mock.callCount(), 1);
});
