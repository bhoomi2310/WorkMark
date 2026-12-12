import axios from 'axios';
import { ConnectorError } from './profileConnectorBase.js';

function extractNumber(html, keys) {
  for (const key of keys) {
    // Matches both unescaped `"score":120` and Next.js RSC escaped `\"score\":120`
    const regex = new RegExp(`\\\\?"${key}\\\\?"\\s*:\\s*(\\d+)`);
    const match = html.match(regex);
    if (match) return parseInt(match[1], 10);
  }
  return null;
}

export const geeksforgeeksConnector = {
  platform: 'geeksforgeeks',
  tier: 'B',

  async fetchMetrics(handle) {
    const clean = encodeURIComponent(handle);
    const profileUrl = `https://www.geeksforgeeks.org/user/${clean}/`;

    let res;
    try {
      res = await axios.get(profileUrl, {
        headers: {
          'User-Agent': 'WorkMark-Profile-Connector/1.0',
          Accept: 'text/html,application/xhtml+xml',
        },
        timeout: 9000,
      });
    } catch (err) {
      const status = err.response?.status;
      if (status === 404) {
        throw new ConnectorError('NOT_FOUND', `GeeksforGeeks user "${handle}" was not found.`, 404);
      }
      if (status === 429) {
        throw new ConnectorError(
          'RATE_LIMITED',
          'GeeksforGeeks rate-limited public profile requests (Tier B best-effort). Retry later.',
          429
        );
      }
      throw new ConnectorError(
        'UNAVAILABLE',
        `GeeksforGeeks public page temporarily unavailable (${status || err.code || err.message}).`,
        503
      );
    }

    const html = String(res.data || '');

    if (/Just a moment|cf-browser-verification/i.test(html)) {
      throw new ConnectorError(
        'UNAVAILABLE',
        'GeeksforGeeks returned an anti-bot challenge page (Tier B best-effort). Retry later.',
        503
      );
    }

    if (/User not found|Page Not Found|404 Error/i.test(html)) {
      throw new ConnectorError('NOT_FOUND', `GeeksforGeeks user "${handle}" was not found.`, 404);
    }

    const codingScore = extractNumber(html, ['coding_score', 'codingScore', 'score']);
    const totalProblemsSolved = extractNumber(html, [
      'total_problems_solved',
      'totalProblemsSolved',
    ]);
    const monthlyScore = extractNumber(html, ['monthly_score', 'monthlyScore']) ?? 0;
    const podLongestStreak =
      extractNumber(html, ['pod_solved_longest_streak', 'podLongestStreak']) ?? 0;

    if (codingScore === null || totalProblemsSolved === null) {
      throw new ConnectorError(
        'UNAVAILABLE',
        'GeeksforGeeks public page did not expose score metrics (Tier B best-effort).',
        503
      );
    }

    return {
      handle,
      profileUrl,
      codingScore,
      monthlyScore,
      totalProblemsSolved,
      podLongestStreak,
    };
  },
};

export default geeksforgeeksConnector;

