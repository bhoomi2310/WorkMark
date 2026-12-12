import axios from 'axios';
import { ConnectorError } from './profileConnectorBase.js';

function inferStarsFromRating(rating) {
  if (!Number.isFinite(rating) || rating <= 0) return 0;
  if (rating < 1400) return 1;
  if (rating < 1600) return 2;
  if (rating < 1800) return 3;
  if (rating < 2000) return 4;
  if (rating < 2200) return 5;
  if (rating < 2500) return 6;
  return 7;
}

export const codechefConnector = {
  platform: 'codechef',
  tier: 'B',

  async fetchMetrics(handle) {
    const clean = encodeURIComponent(handle);
    const profileUrl = `https://www.codechef.com/users/${clean}`;

    let res;
    try {
      res = await axios.get(profileUrl, {
        headers: {
          'User-Agent': 'WorkMark-Profile-Connector/1.0',
          Accept: 'text/html,application/xhtml+xml',
        },
        timeout: 9000,
        maxRedirects: 5,
      });
    } catch (err) {
      const status = err.response?.status;
      if (status === 404) {
        throw new ConnectorError('NOT_FOUND', `CodeChef user "${handle}" was not found.`, 404);
      }
      if (status === 429) {
        throw new ConnectorError(
          'RATE_LIMITED',
          'CodeChef rate-limited public profile requests (Tier B best-effort). Retry later.',
          429
        );
      }
      throw new ConnectorError(
        'UNAVAILABLE',
        `CodeChef public page temporarily unavailable (${status || err.code || err.message}).`,
        503
      );
    }

    const html = String(res.data || '');

    if (/Just a moment|cf-browser-verification|Access denied/i.test(html)) {
      throw new ConnectorError(
        'UNAVAILABLE',
        'CodeChef returned an anti-bot challenge page (Tier B best-effort). Retry later.',
        503
      );
    }

    // CodeChef redirects nonexistent handles or displays explicit missing-user text
    const finalUrl = res.request?.res?.responseUrl || profileUrl;
    if (
      /does not exist|Could not find user/i.test(html) ||
      (!/rating-number/.test(html) && !finalUrl.includes('/users/'))
    ) {
      throw new ConnectorError('NOT_FOUND', `CodeChef user "${handle}" was not found.`, 404);
    }

    const ratingMatch = html.match(/class=["']rating-number["'][^>]*>\s*(\d+)/i);
    if (!ratingMatch) {
      throw new ConnectorError(
        'UNAVAILABLE',
        'CodeChef profile layout changed or omitted rating data (Tier B best-effort).',
        503
      );
    }

    const rating = parseInt(ratingMatch[1], 10);
    const highestMatch = html.match(/Highest Rating\s*(\d+)/i);
    const highestRating = highestMatch ? parseInt(highestMatch[1], 10) : rating;

    const starBlock = html.match(/<div class=["']rating-star["'][^>]*>([\s\S]*?)<\/div>/i);
    const parsedStars = starBlock ? (starBlock[1].match(/<span\b/gi) || []).length : 0;
    const stars = parsedStars > 0 ? parsedStars : inferStarsFromRating(rating);

    const solvedMatch = html.match(/Total Problems Solved:\s*(\d+)/i);
    const totalSolved = solvedMatch ? parseInt(solvedMatch[1], 10) : 0;

    return {
      handle,
      profileUrl,
      rating,
      highestRating,
      stars,
      totalSolved,
    };
  },
};

export default codechefConnector;

