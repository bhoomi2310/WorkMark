import axios from 'axios';
import { ConnectorError } from './profileConnectorBase.js';

const ML_KEYWORDS = [
  'machine-learning',
  'machine learning',
  'deep-learning',
  'deep learning',
  'pytorch',
  'tensorflow',
  'scikit-learn',
  'sklearn',
  'huggingface',
  'transformers',
  'llm',
  'nlp',
  'computer-vision',
  'neural-network',
  'keras',
  'langchain',
  'rag',
  'xgboost',
];

const headers = {
  'User-Agent': 'WorkMark-Profile-Connector/1.0',
  Accept: 'application/vnd.github+json',
};

function githubFailure(error) {
  const status = error.response?.status;
  const responseHeaders = error.response?.headers || {};
  const rateLimited = status === 429 ||
    (status === 403 && (String(responseHeaders['x-ratelimit-remaining']) === '0' ||
      responseHeaders['retry-after'] ||
      /rate limit|abuse detection/i.test(error.response?.data?.message || '')));
  if (rateLimited) {
    const failure = new ConnectorError('RATE_LIMITED', 'GitHub is limiting requests. Try again after the retry window.', 429);
    const reset = Number(responseHeaders['x-ratelimit-reset']) * 1000;
    const retry = Number(responseHeaders['retry-after']);
    const retryMs = Number.isFinite(retry) ? retry * 1000 : Date.parse(responseHeaders['retry-after']) - Date.now();
    failure.retryAfterMs = Math.max(60_000, retryMs || 0,
      String(responseHeaders['x-ratelimit-remaining']) === '0' ? (reset - Date.now()) || 0 : 0);
    return failure;
  }
  if (status === 404) return new ConnectorError('NOT_FOUND', 'GitHub could not find this public profile. Check the username.', 404);
  if (status === 401 || status === 403) {
    return new ConnectorError('UNAVAILABLE', 'GitHub rejected profile access. Ask support to check the GitHub integration.', 503);
  }
  return new ConnectorError('UNAVAILABLE', 'GitHub did not return profile data. Try syncing again shortly.', 503);
}

function createGitHubClient() {
  const signal = AbortSignal.timeout(18_000);
  const configuredToken = process.env.GITHUB_TOKEN?.trim();
  let token = configuredToken && !/^optional[-_]github/i.test(configuredToken) ? configuredToken : null;
  let retryAvailable = true;

  return async function get(path, params) {
    for (;;) {
      try {
        return await axios.get(`https://api.github.com${path}`, {
          headers: token ? { ...headers, Authorization: `Bearer ${token}` } : headers,
          params,
          signal,
          timeout: 5_000,
          maxRedirects: 0,
        });
      } catch (error) {
        const status = error.response?.status;
        const failure = githubFailure(error);
        if (token && (status === 401 || (status === 403 && failure.code !== 'RATE_LIMITED'))) {
          console.warn(`[GitHub profiles] Token rejected (HTTP ${status}); trying public access.`);
          token = null;
          continue;
        }
        if (retryAvailable && !signal.aborted && (status >= 500 || (!status && error.code !== 'ERR_CANCELED'))) {
          retryAvailable = false;
          await new Promise((resolve) => setTimeout(resolve, 300));
          continue;
        }
        console.warn(`[GitHub profiles] ${failure.code}${status ? ` (HTTP ${status})` : ''}.`);
        throw failure;
      }
    }
  };
}

async function getPages(get, path, params) {
  const records = [];
  let truncated = false;
  for (let page = 1; page <= 3; page++) {
    const response = await get(path, { ...params, page, per_page: 100 });
    if (!Array.isArray(response.data)) {
      throw new ConnectorError('UNAVAILABLE', 'GitHub returned an unexpected response. Try again shortly.', 503);
    }
    records.push(...response.data);
    truncated = /rel="next"/.test(response.headers?.link || '');
    if (!truncated) break;
  }
  return { records, truncated };
}

export const githubConnector = {
  platform: 'github',
  tier: 'A',

  async fetchMetrics(handle) {
    const get = createGitHubClient();
    const path = `/users/${encodeURIComponent(handle)}`;
    const userRes = await get(path);
    if (!userRes.data?.login) {
      throw new ConnectorError('UNAVAILABLE', 'GitHub returned an unexpected profile response.', 503);
    }
    const canonicalPath = `/users/${encodeURIComponent(userRes.data.login)}`;
    const { records: repos, truncated: repositoriesTruncated } = await getPages(
      get, `${canonicalPath}/repos`, { sort: 'pushed', type: 'owner' }
    );
    const { records: events, truncated: eventsTruncated } = await getPages(get, `${canonicalPath}/events/public`);
    const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
    const recentPushEvents90d = events.filter((event) =>
      new Date(event.created_at).getTime() >= ninetyDaysAgo &&
      ['PushEvent', 'PullRequestEvent', 'CreateEvent'].includes(event.type)
    ).length;

    const ownedNonForks = repos.filter((r) => !r.fork);
    const totalStars = ownedNonForks.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
    const totalForks = ownedNonForks.reduce((sum, r) => sum + (r.forks_count || 0), 0);

    const activeReposLast90d = ownedNonForks.filter(
      (r) => r.pushed_at && new Date(r.pushed_at).getTime() >= ninetyDaysAgo
    ).length;

    const langCounts = {};
    ownedNonForks.forEach((r) => {
      if (r.language) {
        langCounts[r.language] = (langCounts[r.language] || 0) + 1;
      }
    });
    const topLanguages = Object.entries(langCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([language, repoCount]) => ({ language, repoCount }));

    // Verifiable ML/AI repository signal (non-fork Python/Jupyter repos with ML topics/keywords)
    const matchedMlRepos = ownedNonForks.filter((r) => {
      const lang = (r.language || '').toLowerCase();
      const isMlLang = lang === 'python' || lang === 'jupyter notebook';
      if (!isMlLang) return false;
      const topics = Array.isArray(r.topics) ? r.topics.map((t) => String(t).toLowerCase()) : [];
      const desc = `${r.name || ''} ${r.description || ''}`.toLowerCase();
      return ML_KEYWORDS.some(
        (kw) => topics.some((t) => t.includes(kw)) || desc.includes(kw)
      );
    });

    const createdMs = userRes.data?.created_at ? new Date(userRes.data.created_at).getTime() : Date.now();
    const accountAgeDays = Math.max(0, Math.floor((Date.now() - createdMs) / (24 * 60 * 60 * 1000)));

    return {
      login: userRes.data.login,
      profileUrl: userRes.data.html_url || `https://github.com/${handle}`,
      publicRepos: userRes.data.public_repos ?? ownedNonForks.length,
      repositoriesTruncated,
      eventsTruncated,
      nonForkReposSampled: ownedNonForks.length,
      followers: userRes.data.followers ?? 0,
      totalStars,
      totalForks,
      topLanguages,
      activeReposLast90d,
      recentPushEvents90d,
      accountAgeDays,
      mlProjectSignals: {
        repoCount: matchedMlRepos.length,
        totalStars: matchedMlRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0),
        matchedRepos: matchedMlRepos.slice(0, 5).map((r) => r.name),
      },
    };
  },
};

export default githubConnector;

