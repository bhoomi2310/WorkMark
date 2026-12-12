export class ConnectorError extends Error {
  constructor(code, message, statusCode = 502) {
    super(message);
    this.name = 'ConnectorError';
    this.code = code; // 'NOT_FOUND' | 'RATE_LIMITED' | 'UNAVAILABLE' | 'INVALID_INPUT'
    this.statusCode = statusCode;
  }
}

export const PLATFORM_SPECS = {
  github: {
    platform: 'github',
    label: 'GitHub',
    tier: 'A',
    bestEffort: false,
    linkOnly: false,
    baseUrl: 'https://github.com/',
    placeholder: 'username or https://github.com/username',
  },
  codeforces: {
    platform: 'codeforces',
    label: 'Codeforces',
    tier: 'A',
    bestEffort: false,
    linkOnly: false,
    baseUrl: 'https://codeforces.com/profile/',
    placeholder: 'handle or https://codeforces.com/profile/handle',
  },
  leetcode: {
    platform: 'leetcode',
    label: 'LeetCode',
    tier: 'B',
    bestEffort: true,
    linkOnly: false,
    baseUrl: 'https://leetcode.com/u/',
    placeholder: 'username or https://leetcode.com/u/username',
  },
  codechef: {
    platform: 'codechef',
    label: 'CodeChef',
    tier: 'C',
    bestEffort: false,
    linkOnly: true,
    baseUrl: 'https://www.codechef.com/users/',
    placeholder: 'https://www.codechef.com/users/username',
  },
  codolio: {
    platform: 'codolio',
    label: 'Codolio',
    tier: 'C',
    bestEffort: false,
    linkOnly: true,
    baseUrl: 'https://codolio.com/profile/',
    placeholder: 'https://codolio.com/profile/username',
  },
  linkedin: {
    platform: 'linkedin',
    label: 'LinkedIn',
    tier: 'C',
    bestEffort: false,
    linkOnly: true,
    baseUrl: 'https://www.linkedin.com/in/',
    placeholder: 'https://www.linkedin.com/in/username',
  },
};

export function normalizePlatformInput(platform, rawInput) {
  const spec = PLATFORM_SPECS[platform];
  if (!spec) {
    throw new ConnectorError('INVALID_INPUT', `Unsupported platform "${platform}"`, 400);
  }

  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    throw new ConnectorError('INVALID_INPUT', `Provide a ${spec.label} handle or profile URL.`, 400);
  }

  // Tier C link-only platforms accept valid URLs or handles normalized into URLs
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch {
      throw new ConnectorError('INVALID_INPUT', `Invalid ${spec.label} URL format.`, 400);
    }

    const host = parsed.hostname.toLowerCase();
    const expectedHosts = {
      github: ['github.com', 'www.github.com'],
      codeforces: ['codeforces.com', 'www.codeforces.com'],
      leetcode: ['leetcode.com', 'www.leetcode.com'],
      codechef: ['codechef.com', 'www.codechef.com'],
      codolio: ['codolio.com', 'www.codolio.com'],
      linkedin: ['linkedin.com', 'www.linkedin.com'],
    }[platform];

    if (!expectedHosts.includes(host)) {
      throw new ConnectorError(
        'INVALID_INPUT',
        `URL domain must belong to ${spec.label} (${expectedHosts[0]}).`,
        400
      );
    }

    const parts = parsed.pathname.split('/').filter(Boolean);
    const handle = parts[parts.length - 1] || '';
    if (!handle && !spec.linkOnly) {
      throw new ConnectorError('INVALID_INPUT', `Could not extract ${spec.label} handle from URL.`, 400);
    }

    return {
      handle: handle.replace(/^@/, ''),
      profileUrl: parsed.toString(),
    };
  }

  // Plain handle input
  const cleanHandle = trimmed.replace(/^@/, '').replace(/\/+$/, '');
  if (!/^[a-zA-Z0-9._-]+$/.test(cleanHandle)) {
    throw new ConnectorError(
      'INVALID_INPUT',
      `Invalid ${spec.label} handle. Enter a valid username or full https:// profile URL.`,
      400
    );
  }

  return {
    handle: cleanHandle,
    profileUrl: `${spec.baseUrl}${encodeURIComponent(cleanHandle)}`,
  };
}

