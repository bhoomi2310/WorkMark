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

function getGitHubHeaders() {
  const headers = {
    'User-Agent': 'WorkMark-Profile-Connector/1.0',
    Accept: 'application/vnd.github.v3+json',
  };
  const token = process.env.GITHUB_TOKEN;
  if (token && token !== 'optional-github-token' && token !== 'optional_github_personal_access_token') {
    headers.Authorization = `token ${token}`;
  }
  return headers;
}

function mapGitHubError(err, handle) {
  const status = err.response?.status;
  if (status === 404) {
    return new ConnectorError('NOT_FOUND', `GitHub user "${handle}" was not found.`, 404);
  }
  const remaining = err.response?.headers?.['x-ratelimit-remaining'];
  if (status === 429 || (status === 403 && remaining === '0')) {
    return new ConnectorError(
      'RATE_LIMITED',
      'GitHub API rate limit reached. Configure GITHUB_TOKEN or retry later.',
      429
    );
  }
  return new ConnectorError(
    'UNAVAILABLE',
    `GitHub API temporarily unavailable (${status || err.code || err.message}).`,
    503
  );
}

export const githubConnector = {
  platform: 'github',
  tier: 'A',

  async fetchMetrics(handle) {
    const headers = getGitHubHeaders();
    const clean = encodeURIComponent(handle);

    let userRes;
    try {
      userRes = await axios.get(`https://api.github.com/users/${clean}`, { headers, timeout: 8000 });
    } catch (err) {
      throw mapGitHubError(err, handle);
    }

    let repos = [];
    try {
      const reposRes = await axios.get(
        `https://api.github.com/users/${clean}/repos?per_page=100&sort=pushed&type=owner`,
        { headers, timeout: 8000 }
      );
      repos = Array.isArray(reposRes.data) ? reposRes.data : [];
    } catch (err) {
      throw mapGitHubError(err, handle);
    }

    // Recent public activity (best effort within GitHub 90-day event window)
    let recentPushEvents90d = 0;
    try {
      const eventsRes = await axios.get(
        `https://api.github.com/users/${clean}/events/public?per_page=100`,
        { headers, timeout: 6000 }
      );
      const events = Array.isArray(eventsRes.data) ? eventsRes.data : [];
      recentPushEvents90d = events.filter((e) =>
        ['PushEvent', 'PullRequestEvent', 'CreateEvent'].includes(e.type)
      ).length;
    } catch {
      // Non-fatal if public events endpoint is empty/unavailable
    }

    const ownedNonForks = repos.filter((r) => !r.fork);
    const totalStars = ownedNonForks.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
    const totalForks = ownedNonForks.reduce((sum, r) => sum + (r.forks_count || 0), 0);

    const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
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

