import axios from 'axios';
import { ConnectorError } from './profileConnectorBase.js';

const LEETCODE_QUERY = `
  query getUserPublicProfile($username: String!) {
    matchedUser(username: $username) {
      username
      profile {
        ranking
      }
      submitStatsGlobal {
        acSubmissionNum {
          difficulty
          count
          submissions
        }
        totalSubmissionNum {
          difficulty
          count
          submissions
        }
      }
    }
    userContestRanking(username: $username) {
      rating
      attendedContestsCount
      globalRanking
      topPercentage
    }
  }
`;

export const leetcodeConnector = {
  platform: 'leetcode',
  tier: 'B',

  async fetchMetrics(handle) {
    let res;
    try {
      res = await axios.post(
        'https://leetcode.com/graphql',
        {
          query: LEETCODE_QUERY,
          variables: { username: handle },
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'WorkMark-Profile-Connector/1.0',
            Referer: 'https://leetcode.com/',
          },
          timeout: 8000,
        }
      );
    } catch (err) {
      const status = err.response?.status;
      if (status === 429) {
        throw new ConnectorError(
          'RATE_LIMITED',
          'LeetCode public endpoint rate-limited requests (Tier B best-effort). Try again later.',
          429
        );
      }
      throw new ConnectorError(
        'UNAVAILABLE',
        `LeetCode public endpoint temporarily unavailable (${status || err.code || err.message}).`,
        503
      );
    }

    const matched = res.data?.data?.matchedUser;
    if (matched === null) {
      throw new ConnectorError('NOT_FOUND', `LeetCode user "${handle}" was not found.`, 404);
    }
    if (!matched || !matched.submitStatsGlobal) {
      throw new ConnectorError(
        'UNAVAILABLE',
        'LeetCode public GraphQL schema did not return expected stats (Tier B best-effort).',
        503
      );
    }

    const acStats = matched.submitStatsGlobal.acSubmissionNum || [];
    const totalStats = matched.submitStatsGlobal.totalSubmissionNum || [];

    const countByDiff = (arr, diff) =>
      arr.find((item) => item.difficulty === diff)?.count ?? 0;
    const subByDiff = (arr, diff) =>
      arr.find((item) => item.difficulty === diff)?.submissions ?? 0;

    const totalSolved = countByDiff(acStats, 'All');
    const easySolved = countByDiff(acStats, 'Easy');
    const mediumSolved = countByDiff(acStats, 'Medium');
    const hardSolved = countByDiff(acStats, 'Hard');

    const acceptedSubmissions = subByDiff(acStats, 'All');
    const totalSubmissions = subByDiff(totalStats, 'All');
    const acceptanceRate =
      totalSubmissions > 0
        ? Math.round((acceptedSubmissions / totalSubmissions) * 1000) / 10
        : null;

    const contest = res.data?.data?.userContestRanking;

    return {
      username: matched.username,
      profileUrl: `https://leetcode.com/u/${encodeURIComponent(matched.username)}/`,
      totalSolved,
      easySolved,
      mediumSolved,
      hardSolved,
      acceptanceRate,
      ranking: matched.profile?.ranking ?? null,
      contestRating: contest?.rating ? Math.round(contest.rating) : null,
      attendedContestsCount: contest?.attendedContestsCount ?? 0,
    };
  },
};

export default leetcodeConnector;

