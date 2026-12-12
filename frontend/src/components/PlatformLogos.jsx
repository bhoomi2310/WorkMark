import React, { useState } from 'react';
import neetcodeLogo from '../assets/neetcode-logo.png';
import gfgLogo from '../assets/gfg-logo.png';
import leetcodeLogo from '../assets/leetcode-logo.png';
import hackerrankLogo from '../assets/hackerrank-logo.png';

export const GitHubBrandIcon = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={`text-[#181717] dark:text-[#F0F6FC] ${className}`}
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
    />
  </svg>
);

export const CodeforcesBrandIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path d="M4.5 7.5C5.328 7.5 6 8.172 6 9v10.5c0 .828-.672 1.5-1.5 1.5h-3C.673 21 0 20.328 0 19.5V9c0-.828.673-1.5 1.5-1.5h3z" fill="#F39C12" />
    <path d="M13.5 3c.828 0 1.5.672 1.5 1.5v15c0 .828-.672 1.5-1.5 1.5h-3c-.827 0-1.5-.672-1.5-1.5v-15c0-.828.673-1.5 1.5-1.5h3z" fill="#1F8ACB" />
    <path d="M22.5 10.5c.828 0 1.5.672 1.5 1.5v7.5c0 .828-.672 1.5-1.5 1.5h-3c-.828 0-1.5-.672-1.5-1.5V12c0-.828.672-1.5 1.5-1.5h3z" fill="#E74C3C" />
  </svg>
);

export const LeetCodeBrandIcon = ({ className = 'w-5 h-5' }) => (
  <img
    src={leetcodeLogo}
    alt=""
    aria-hidden="true"
    loading="lazy"
    decoding="async"
    className={`object-contain dark:bg-white/95 dark:rounded-[5px] dark:p-0.5 ${className}`}
  />
);

export const GeeksforGeeksBrandIcon = ({ className = 'w-5 h-5' }) => (
  <img
    src={gfgLogo}
    alt=""
    aria-hidden="true"
    loading="lazy"
    decoding="async"
    className={`object-contain ${className}`}
  />
);

export const HackerRankBrandIcon = ({ className = 'w-5 h-5' }) => (
  <img
    src={hackerrankLogo}
    alt=""
    aria-hidden="true"
    loading="lazy"
    decoding="async"
    className={`object-cover rounded-[5px] ${className}`}
  />
);

const RemoteBrandLogo = ({ src, fallback, className = 'w-5 h-5', imgClassName = '' }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return fallback;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`object-contain ${className} ${imgClassName}`}
    />
  );
};

export const CodeChefBrandIcon = ({ className = 'w-5 h-5' }) => (
  <RemoteBrandLogo
    src="https://cdn.simpleicons.org/codechef/D99B66"
    className={className}
    fallback={
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M7.2 15.5V11a4.8 4.8 0 01-.7-9.55A4.75 4.75 0 0112 2.5a4.75 4.75 0 015.5-1.05A4.8 4.8 0 0116.8 11v4.5"
          stroke="#D99B66"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="6.2" y="15.5" width="11.6" height="4.8" rx="1.4" fill="#D99B66" />
      </svg>
    }
  />
);

export const NeetCodeBrandIcon = ({ className = 'w-5 h-5' }) => (
  <img
    src={neetcodeLogo}
    alt=""
    aria-hidden="true"
    loading="lazy"
    decoding="async"
    className={`object-contain ${className}`}
  />
);

export const CodolioBrandIcon = ({ className = 'w-5 h-5' }) => (
  <RemoteBrandLogo
    src="https://codolio.com/codolio_assets/codolio.svg"
    className={className}
    fallback={
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" fill="#F97316" />
        <circle cx="9.2" cy="12" r="2.5" fill="#FFFFFF" />
        <circle cx="14.8" cy="12" r="2.5" fill="#FFFFFF" />
        <circle cx="9.2" cy="12" r="1.1" fill="#1E293B" />
        <circle cx="14.8" cy="12" r="1.1" fill="#1E293B" />
      </svg>
    }
  />
);

export const LinkedInBrandIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={`fill-[#0A66C2] dark:fill-[#3897F0] ${className}`} aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

export const PLATFORM_LOGOS = {
  github: GitHubBrandIcon,
  codeforces: CodeforcesBrandIcon,
  leetcode: LeetCodeBrandIcon,
  codechef: CodeChefBrandIcon,
  geeksforgeeks: GeeksforGeeksBrandIcon,
  hackerrank: HackerRankBrandIcon,
  neetcode: NeetCodeBrandIcon,
  codolio: CodolioBrandIcon,
  linkedin: LinkedInBrandIcon,
};
