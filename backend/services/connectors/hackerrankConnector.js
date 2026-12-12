import axios from 'axios';
import { ConnectorError } from './profileConnectorBase.js';

function mapHackerRankError(err, handle) {
  const status = err.response?.status;
  if (status === 404) {
    return new ConnectorError('NOT_FOUND', `HackerRank user "${handle}" was not found.`, 404);
  }
  if (status === 429) {
    return new ConnectorError(
      'RATE_LIMITED',
      'HackerRank rate-limited public profile requests (Tier B best-effort). Retry later.',
      429
    );
  }
  return new ConnectorError(
    'UNAVAILABLE',
    `HackerRank public endpoint temporarily unavailable (${status || err.code || err.message}).`,
    503
  );
}

export const hackerrankConnector = {
  platform: 'hackerrank',
  tier: 'B',

  async fetchMetrics(handle) {
    const clean = encodeURIComponent(handle);
    const headers = {
      'User-Agent': 'WorkMark-Profile-Connector/1.0',
      Accept: 'application/json',
    };

    let profileRes;
    try {
      profileRes = await axios.get(
        `https://www.hackerrank.com/rest/contests/master/hackers/${clean}/profile`,
        { headers, timeout: 8000 }
      );
    } catch (err) {
      throw mapHackerRankError(err, handle);
    }

    const model = profileRes.data?.model;
    if (!model || !model.username) {
      throw new ConnectorError('NOT_FOUND', `HackerRank user "${handle}" was not found.`, 404);
    }

    let badges = [];
    try {
      const badgesRes = await axios.get(
        `https://www.hackerrank.com/rest/hackers/${clean}/badges`,
        { headers, timeout: 8000 }
      );
      if (Array.isArray(badgesRes.data?.models)) {
        badges = badgesRes.data.models;
      }
    } catch (err) {
      if (err.response?.status === 429) {
        throw mapHackerRankError(err, handle);
      }
      throw new ConnectorError(
        'UNAVAILABLE',
        'HackerRank badges endpoint temporarily unavailable (Tier B best-effort).',
        503
      );
    }

    const psBadge =
      badges.find(
        (b) => b.badge_type === 'problem-solving' || /problem solving/i.test(b.badge_name || '')
      ) || null;

    const problemSolvingStars = Number(psBadge?.stars) || 0;
    const problemSolvingSolved = Number(psBadge?.solved) || 0;
    const problemSolvingPoints = Number(psBadge?.current_points) || 0;

    const totalBadgeSolved = badges.reduce((sum, b) => sum + (Number(b.solved) || 0), 0);
    const activeBadgesCount = badges.filter(
      (b) => (Number(b.stars) || 0) > 0 || (Number(b.solved) || 0) > 0
    ).length;

    return {
      username: model.username,
      profileUrl: `https://www.hackerrank.com/profile/${encodeURIComponent(model.username)}`,
      problemSolvingStars,
      problemSolvingSolved,
      problemSolvingPoints,
      totalBadgeSolved,
      activeBadgesCount,
    };
  },
};

export default hackerrankConnector;

