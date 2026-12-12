import axios from 'axios';
import { ConnectorError } from './profileConnectorBase.js';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function mapCodeforcesFailure(err, handle) {
  const status = err.response?.status;
  const comment = err.response?.data?.comment || '';
  if (status === 400 && /not found/i.test(comment)) {
    return new ConnectorError('NOT_FOUND', `Codeforces handle "${handle}" was not found.`, 404);
  }
  if (status === 429 || /limit exceeded/i.test(comment)) {
    return new ConnectorError('RATE_LIMITED', 'Codeforces API rate limit reached. Try again shortly.', 429);
  }
  return new ConnectorError(
    'UNAVAILABLE',
    `Codeforces API temporarily unavailable (${status || err.code || err.message}).`,
    503
  );
}

export const codeforcesConnector = {
  platform: 'codeforces',
  tier: 'A',

  async fetchMetrics(handle) {
    const clean = encodeURIComponent(handle);
    let userInfoRes;
    try {
      userInfoRes = await axios.get(`https://codeforces.com/api/user.info?handles=${clean}`, {
        timeout: 8000,
      });
    } catch (err) {
      throw mapCodeforcesFailure(err, handle);
    }

    if (userInfoRes.data?.status !== 'OK' || !Array.isArray(userInfoRes.data?.result) || !userInfoRes.data.result[0]) {
      const comment = userInfoRes.data?.comment || '';
      if (/not found/i.test(comment)) {
        throw new ConnectorError('NOT_FOUND', `Codeforces handle "${handle}" was not found.`, 404);
      }
      throw new ConnectorError('UNAVAILABLE', comment || 'Codeforces returned an unexpected response.', 503);
    }

    const user = userInfoRes.data.result[0];

    // Respect Codeforces API rate guidance (at most ~1 req per 2s)
    await sleep(400);

    let submissions = [];
    try {
      const statusRes = await axios.get(
        `https://codeforces.com/api/user.status?handle=${clean}&from=1&count=1000`,
        { timeout: 10000 }
      );
      if (statusRes.data?.status === 'OK' && Array.isArray(statusRes.data.result)) {
        submissions = statusRes.data.result;
      }
    } catch (err) {
      if (err.response?.status === 429) {
        throw new ConnectorError('RATE_LIMITED', 'Codeforces API rate limit reached. Try again shortly.', 429);
      }
      // If user.status fails cleanly while user.info succeeded, treat submissions breakdown as unavailable
    }

    const solvedProblems = new Map();
    for (const sub of submissions) {
      if (sub.verdict === 'OK' && sub.problem) {
        const key = `${sub.problem.contestId || 'gym'}-${sub.problem.index || sub.problem.name}`;
        if (!solvedProblems.has(key)) {
          solvedProblems.set(key, sub.problem.rating || null);
        }
      }
    }

    const solvedByDifficulty = {
      under1200: 0,
      d1200_1599: 0,
      d1600_1999: 0,
      d2000_plus: 0,
      unrated: 0,
    };

    for (const rating of solvedProblems.values()) {
      if (!rating) solvedByDifficulty.unrated += 1;
      else if (rating < 1200) solvedByDifficulty.under1200 += 1;
      else if (rating < 1600) solvedByDifficulty.d1200_1599 += 1;
      else if (rating < 2000) solvedByDifficulty.d1600_1999 += 1;
      else solvedByDifficulty.d2000_plus += 1;
    }

    return {
      handle: user.handle,
      profileUrl: `https://codeforces.com/profile/${encodeURIComponent(user.handle)}`,
      rating: user.rating ?? null,
      maxRating: user.maxRating ?? null,
      rank: user.rank || 'unrated',
      maxRank: user.maxRank || 'unrated',
      uniqueSolvedCount: solvedProblems.size,
      solvedByDifficulty,
      contribution: user.contribution ?? 0,
    };
  },
};

export default codeforcesConnector;

