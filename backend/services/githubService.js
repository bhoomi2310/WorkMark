import { gunzipSync } from 'node:zlib';
import axios from 'axios';

const CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_ARCHIVE_BYTES = 8 * 1024 * 1024;
const SOURCE_EXT_TO_LANG = {
  '.ts': 'TypeScript',
  '.tsx': 'TypeScript',
  '.js': 'JavaScript',
  '.jsx': 'JavaScript',
  '.mjs': 'JavaScript',
  '.cjs': 'JavaScript',
  '.py': 'Python',
  '.go': 'Go',
  '.rs': 'Rust',
  '.html': 'HTML',
  '.css': 'CSS',
  '.java': 'Java',
};

function isSourceCandidate(filePath) {
  const lower = filePath.toLowerCase();
  if (lower === 'package.json' || lower === 'requirements.txt') return true;
  return (
    lower.endsWith('.ts') ||
    lower.endsWith('.tsx') ||
    lower.endsWith('.js') ||
    lower.endsWith('.jsx') ||
    lower.endsWith('.py') ||
    lower.endsWith('.go') ||
    lower.endsWith('.rs') ||
    lower.endsWith('.html') ||
    lower.endsWith('.css')
  );
}

function shouldKeepInTree(filePath) {
  const lower = filePath.toLowerCase();
  return (
    !lower.includes('node_modules/') &&
    !lower.includes('.git/') &&
    !lower.endsWith('.lock') &&
    !lower.endsWith('.png') &&
    !lower.endsWith('.jpg') &&
    !lower.endsWith('.jpeg') &&
    !lower.endsWith('.gif') &&
    !lower.endsWith('.ico') &&
    !lower.endsWith('.woff') &&
    !lower.endsWith('.woff2')
  );
}

function parseTarBuffer(tarBuffer) {
  const files = [];
  let offset = 0;

  while (offset + 512 <= tarBuffer.length) {
    const header = tarBuffer.subarray(offset, offset + 512);
    // Two consecutive zero blocks mark end of archive
    if (header.every((b) => b === 0)) break;

    const rawName = header.subarray(0, 100).toString('utf8').replace(/\0.*$/, '');
    const rawPrefix = header.subarray(345, 500).toString('utf8').replace(/\0.*$/, '');
    const fullName = rawPrefix ? `${rawPrefix}/${rawName}` : rawName;
    const sizeOctal = header.subarray(124, 136).toString('utf8').replace(/\0.*$/, '').trim();
    const size = parseInt(sizeOctal || '0', 8) || 0;
    const typeFlag = header[156];

    offset += 512;
    const contentEnd = Math.min(offset + size, tarBuffer.length);
    const isRegularFile = typeFlag === 0 || typeFlag === 48; // '\0' or '0'

    if (isRegularFile && fullName && !fullName.endsWith('/')) {
      // Strip top-level GitHub archive root directory (`repo-ref/`)
      const slashIdx = fullName.indexOf('/');
      const relPath = slashIdx >= 0 ? fullName.slice(slashIdx + 1) : fullName;
      if (relPath && relPath !== 'pax_global_header') {
        files.push({
          path: relPath,
          size,
          content: tarBuffer.subarray(offset, contentEnd),
        });
      }
    }

    const paddedSize = Math.ceil(size / 512) * 512;
    offset += paddedSize;
  }

  return files;
}

/**
 * Enhanced GitHub Service for repository code inspection.
 * Works with or without GITHUB_TOKEN, retries public endpoints if a token is rejected,
 * and falls back to public raw/codeload archives if the REST API is rate-limited.
 */
class GitHubService {
  constructor() {
    this.baseURL = 'https://api.github.com';
    this.cache = new Map();
  }

  getHeaders(includeToken = true) {
    const headers = {
      'User-Agent': 'WorkMark-Code-Verifier/2.0',
      Accept: 'application/vnd.github.v3+json',
    };
    const token = process.env.GITHUB_TOKEN?.trim();
    if (includeToken && token && !/^(optional|your)[-_]/i.test(token)) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  }

  async apiGet(url, timeout = 8000) {
    const authedHeaders = this.getHeaders(true);
    try {
      return await axios.get(url, { headers: authedHeaders, timeout });
    } catch (error) {
      const status = error.response?.status;
      if (authedHeaders.Authorization && (status === 401 || status === 403)) {
        // Configured GITHUB_TOKEN may be invalid/expired/rate-limited; retry once anonymously
        const anonHeaders = this.getHeaders(false);
        return await axios.get(url, { headers: anonHeaders, timeout });
      }
      throw error;
    }
  }

  /**
   * Parse GitHub URL and extract owner, repo, and optional branch
   */
  parseGitHubUrl(url) {
    if (!url || typeof url !== 'string') {
      throw new Error('GitHub URL is required');
    }

    try {
      const cleanUrl = url.trim();
      const regex = /github\.com\/([^\/]+)\/([^\/]+)(?:\/tree\/([^\/]+))?/;
      const match = cleanUrl.match(regex);
      if (!match) {
        throw new Error('Invalid GitHub URL format (e.g. https://github.com/owner/repository)');
      }
      return {
        owner: match[1],
        repo: match[2].replace(/\.git$/i, ''),
        branch: match[3] || 'main',
        hasExplicitBranch: Boolean(match[3]),
      };
    } catch (error) {
      throw new Error(`Failed to parse GitHub URL: ${error.message}`);
    }
  }

  async fetchViaCodeloadArchive(owner, repo, ref = 'HEAD') {
    const archiveUrl = `https://codeload.github.com/${owner}/${repo}/tar.gz/${ref}`;
    const response = await axios.get(archiveUrl, {
      responseType: 'arraybuffer',
      timeout: 12000,
      maxContentLength: MAX_ARCHIVE_BYTES,
      maxBodyLength: MAX_ARCHIVE_BYTES,
      headers: {
        'User-Agent': 'WorkMark-Code-Verifier/2.0',
      },
    });

    const tarBuffer = gunzipSync(Buffer.from(response.data));
    const entries = parseTarBuffer(tarBuffer);

    const fileTree = entries
      .map((e) => e.path)
      .filter(shouldKeepInTree)
      .slice(0, 60);

    let readme = '';
    const readmeEntry = entries.find((e) => /^readme(\.md|\.txt)?$/i.test(e.path));
    if (readmeEntry) {
      readme = readmeEntry.content.toString('utf8').substring(0, 5000);
    }

    const languagesBreakdown = {};
    let totalSize = 0;
    for (const entry of entries) {
      totalSize += entry.size;
      const dotIdx = entry.path.lastIndexOf('.');
      const ext = dotIdx >= 0 ? entry.path.slice(dotIdx).toLowerCase() : '';
      const lang = SOURCE_EXT_TO_LANG[ext];
      if (lang) {
        languagesBreakdown[lang] = (languagesBreakdown[lang] || 0) + entry.size;
      }
    }

    const sortedLangs = Object.entries(languagesBreakdown).sort((a, b) => b[1] - a[1]);
    const primaryLanguage = sortedLangs[0]?.[0] || 'Unknown';

    const sampledFiles = {};
    const keyCandidates = fileTree.filter(isSourceCandidate).slice(0, 4);
    for (const candidatePath of keyCandidates) {
      const entry = entries.find((e) => e.path === candidatePath);
      if (entry) {
        sampledFiles[candidatePath] = entry.content.toString('utf8').substring(0, 3000);
      }
    }

    return {
      language: primaryLanguage,
      languagesBreakdown,
      stars: 0,
      forks: 0,
      size: Math.round(totalSize / 1024),
      description: '',
      readme,
      commitHash: '',
      recentCommitsCount: 0,
      fileTree,
      sampledFiles,
    };
  }

  /**
   * Fetch complete repository metadata, file tree, languages, commit activity, and key sampled files
   */
  async fetchRepoMetadata(owner, repo, branch = 'main', hasExplicitBranch = false) {
    const cacheKey = `${owner}/${repo}/${hasExplicitBranch ? branch : 'default'}`.toLowerCase();
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    try {
      // 1. Fetch Repository Info
      const repoResponse = await this.apiGet(
        `${this.baseURL}/repos/${owner}/${repo}`,
        8000
      );
      const defaultBranch = hasExplicitBranch
        ? branch
        : repoResponse.data.default_branch || branch || 'main';

      // 2. Fetch README (try raw first to preserve REST quota, fallback to API)
      let readme = '';
      try {
        const readmeRaw = await axios.get(
          `https://raw.githubusercontent.com/${owner}/${repo}/${defaultBranch}/README.md`,
          { timeout: 5000 }
        );
        if (typeof readmeRaw.data === 'string') {
          readme = readmeRaw.data.substring(0, 5000);
        }
      } catch {
        try {
          const readmeRes = await this.apiGet(
            `${this.baseURL}/repos/${owner}/${repo}/readme?ref=${defaultBranch}`,
            5000
          );
          if (readmeRes.data?.content) {
            readme = Buffer.from(readmeRes.data.content, 'base64').toString('utf-8').substring(0, 5000);
          }
        } catch {
          // Continue if README is absent
        }
      }

      // 3. Fetch Languages Breakdown
      let languagesBreakdown = {};
      try {
        const langRes = await this.apiGet(
          `${this.baseURL}/repos/${owner}/${repo}/languages`,
          5000
        );
        languagesBreakdown = langRes.data || {};
      } catch {
        // Ignore if unavailable
      }

      // 4. Fetch Recent Commits Count and Hash
      let commitHash = '';
      let recentCommitsCount = 0;
      try {
        const commitsRes = await this.apiGet(
          `${this.baseURL}/repos/${owner}/${repo}/commits?sha=${defaultBranch}&per_page=15`,
          5000
        );
        if (Array.isArray(commitsRes.data) && commitsRes.data.length > 0) {
          commitHash = commitsRes.data[0].sha;
          recentCommitsCount = commitsRes.data.length;
        }
      } catch {
        // Continue if commits endpoint fails
      }

      // 5. Fetch Recursive File Tree (capped at 60 paths)
      let fileTree = [];
      const sampledFiles = {};
      try {
        const treeRes = await this.apiGet(
          `${this.baseURL}/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`,
          6000
        );

        if (Array.isArray(treeRes.data?.tree)) {
          fileTree = treeRes.data.tree
            .filter((item) => item.type === 'blob')
            .map((item) => item.path)
            .filter(shouldKeepInTree)
            .slice(0, 60);

          // 6. Sample up to 4 key source files via raw.githubusercontent.com first (saves REST API quota)
          const keySourceCandidates = fileTree.filter(isSourceCandidate).slice(0, 4);

          for (const filePath of keySourceCandidates) {
            try {
              const fileContent = await this.fetchSingleFile(owner, repo, defaultBranch, filePath);
              if (fileContent) {
                sampledFiles[filePath] = fileContent.substring(0, 3000);
              }
            } catch {
              // Ignore single file fetch error
            }
          }
        }
      } catch {
        // Fallback if tree API is rate limited
      }

      const result = {
        language: repoResponse.data.language || 'Unknown',
        languagesBreakdown,
        stars: repoResponse.data.stargazers_count || 0,
        forks: repoResponse.data.forks_count || 0,
        size: repoResponse.data.size || 0,
        description: repoResponse.data.description || '',
        readme,
        commitHash,
        recentCommitsCount,
        fileTree,
        sampledFiles,
      };

      this.cache.set(cacheKey, { data: result, expiresAt: Date.now() + CACHE_TTL_MS });
      return result;
    } catch (error) {
      const status = error.response?.status;

      if (status === 404) {
        throw new Error('GitHub repository not found or is private. Please ensure the repository is public.');
      }

      // If GitHub REST API is rate-limited (403/429), fall back to public tar.gz archive via codeload
      if (status === 403 || status === 429) {
        try {
          console.warn(`[GitHubService] REST API limited (${status}) for ${owner}/${repo}; falling back to public codeload archive.`);
          const refCandidates = hasExplicitBranch && branch
            ? [`refs/heads/${branch}`, 'HEAD']
            : ['HEAD', 'refs/heads/main', 'refs/heads/master'];

          for (const ref of refCandidates) {
            try {
              const archiveResult = await this.fetchViaCodeloadArchive(owner, repo, ref);
              this.cache.set(cacheKey, { data: archiveResult, expiresAt: Date.now() + CACHE_TTL_MS });
              return archiveResult;
            } catch (archiveErr) {
              if (archiveErr.response?.status === 404) continue;
              throw archiveErr;
            }
          }
        } catch (fallbackErr) {
          if (fallbackErr.response?.status === 404) {
            throw new Error('GitHub repository not found or is private. Please ensure the repository is public.');
          }
          throw new Error(
            'GitHub API rate limit exceeded and public archive fallback failed. Please wait a few moments or configure a valid GITHUB_TOKEN.'
          );
        }

        throw new Error(
          'GitHub repository not found or is private. Please ensure the repository is public.'
        );
      }

      throw new Error(`Failed to fetch GitHub repository details: ${error.message}`);
    }
  }

  /**
   * Fetch single file raw content (uses raw.githubusercontent.com first to avoid REST API quota)
   */
  async fetchSingleFile(owner, repo, branch, path) {
    try {
      const rawRes = await axios.get(
        `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`,
        { timeout: 5000 }
      );
      if (typeof rawRes.data === 'string') return rawRes.data;
      if (rawRes.data !== undefined && rawRes.data !== null) return JSON.stringify(rawRes.data, null, 2);
    } catch {
      // Fallback to contents API if raw URL fails
    }

    try {
      const res = await this.apiGet(
        `${this.baseURL}/repos/${owner}/${repo}/contents/${path}?ref=${branch}`,
        5000
      );
      if (res.data?.content && res.data.encoding === 'base64') {
        return Buffer.from(res.data.content, 'base64').toString('utf-8');
      }
      return '';
    } catch {
      return '';
    }
  }
}

export default new GitHubService();
