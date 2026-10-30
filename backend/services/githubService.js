import axios from 'axios';

/**
 * Enhanced GitHub Service for comprehensive repository code inspection
 * Works gracefully with or without GITHUB_TOKEN and respects rate limits
 */
class GitHubService {
  constructor() {
    this.token = process.env.GITHUB_TOKEN;
    this.baseURL = 'https://api.github.com';
  }

  getHeaders() {
    const headers = {
      'User-Agent': 'SkillGuard-Code-Verifier/2.0',
      'Accept': 'application/vnd.github.v3+json',
    };
    if (this.token && this.token !== 'optional-github-token') {
      headers['Authorization'] = `token ${this.token}`;
    }
    return headers;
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
        repo: match[2].replace('.git', ''),
        branch: match[3] || 'main',
      };
    } catch (error) {
      throw new Error(`Failed to parse GitHub URL: ${error.message}`);
    }
  }

  /**
   * Fetch complete repository metadata, file tree, languages, commit activity, and key sampled files
   */
  async fetchRepoMetadata(owner, repo, branch = 'main') {
    const headers = this.getHeaders();

    try {
      // 1. Fetch Repository Info
      const repoResponse = await axios.get(
        `${this.baseURL}/repos/${owner}/${repo}`,
        { headers, timeout: 8000 }
      );
      const defaultBranch = branch || repoResponse.data.default_branch || 'main';

      // 2. Fetch README
      let readme = '';
      try {
        const readmeRes = await axios.get(
          `${this.baseURL}/repos/${owner}/${repo}/readme?ref=${defaultBranch}`,
          { headers, timeout: 5000 }
        );
        if (readmeRes.data?.content) {
          readme = Buffer.from(readmeRes.data.content, 'base64').toString('utf-8').substring(0, 5000);
        }
      } catch {
        // Continue if README is absent
      }

      // 3. Fetch Languages Breakdown
      let languagesBreakdown = {};
      try {
        const langRes = await axios.get(
          `${this.baseURL}/repos/${owner}/${repo}/languages`,
          { headers, timeout: 5000 }
        );
        languagesBreakdown = langRes.data || {};
      } catch {
        // Ignore if unavailable
      }

      // 4. Fetch Recent Commits Count and Hash
      let commitHash = '';
      let recentCommitsCount = 0;
      try {
        const commitsRes = await axios.get(
          `${this.baseURL}/repos/${owner}/${repo}/commits?sha=${defaultBranch}&per_page=15`,
          { headers, timeout: 5000 }
        );
        if (Array.isArray(commitsRes.data) && commitsRes.data.length > 0) {
          commitHash = commitsRes.data[0].sha;
          recentCommitsCount = commitsRes.data.length;
        }
      } catch {
        // Continue if commits endpoint fails
      }

      // 5. Fetch Recursive File Tree (capped at 50 paths)
      let fileTree = [];
      const sampledFiles = {};
      try {
        const treeRes = await axios.get(
          `${this.baseURL}/repos/${owner}/${repo}/git/trees/${defaultBranch}?recursive=1`,
          { headers, timeout: 6000 }
        );

        if (Array.isArray(treeRes.data?.tree)) {
          fileTree = treeRes.data.tree
            .filter(item => item.type === 'blob')
            .map(item => item.path)
            .filter(path => !path.includes('node_modules') && !path.includes('.git/') && !path.endsWith('.lock') && !path.endsWith('.png'))
            .slice(0, 60);

          // 6. Sample 3-5 key source code files
          const keySourceCandidates = fileTree.filter(p => 
            p.endsWith('.ts') || p.endsWith('.js') || p.endsWith('.py') || p.endsWith('.go') || p.endsWith('.rs') || p === 'package.json'
          ).slice(0, 4);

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

      return {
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
    } catch (error) {
      if (error.response?.status === 404) {
        throw new Error('GitHub repository not found or is private. Please ensure the repository is public.');
      }
      if (error.response?.status === 403) {
        throw new Error('GitHub API rate limit exceeded. Please wait a few moments or configure a GITHUB_TOKEN in backend .env.');
      }
      throw new Error(`Failed to fetch GitHub repository details: ${error.message}`);
    }
  }

  /**
   * Fetch single file raw content
   */
  async fetchSingleFile(owner, repo, branch, path) {
    const headers = this.getHeaders();
    try {
      const res = await axios.get(
        `${this.baseURL}/repos/${owner}/${repo}/contents/${path}?ref=${branch}`,
        { headers, timeout: 5000 }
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
