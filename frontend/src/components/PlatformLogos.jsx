import React, { useState } from 'react';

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
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#FFA116"
      d="M13.483 0a1.37 1.37 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.3 5.3 0 0 0-1.209 2.104 5 5 0 0 0-.125.513 5.5 5.5 0 0 0 .062 2.362 6 6 0 0 0 .349 1.017 5.9 5.9 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.38 1.38 0 0 0-1.951-.003l-2.396 2.392a3.02 3.02 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.7 2.7 0 0 1 .066-.523 2.55 2.55 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0m-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z"
    />
  </svg>
);

export const GeeksforGeeksBrandIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#2F8D46"
      d="M5.665 5.823c-.667 0-1.247.08-1.741.241-.495.161-.93.356-1.308.583l-.342-.566h-.666l-.075 4.132h.683a11.2 11.2 0 0 1 .433-1.341c.172-.445.394-.842.666-1.192a3.02 3.02 0 0 1 1-.833c.389-.21.855-.316 1.4-.316.594 0 1.124.122 1.59.366.467.24.873.597 1.217 1.075.339.461.6 1.036.783 1.724.184.69.275 1.458.275 2.308 0 .192-.006.38-.017.567H0v.608c.133.016.314.044.541.083.222.033.403.083.542.15a.748.748 0 0 1 .358.358c.067.15.1.328.1.534v.916c0 .666-.003 1.116-.008 1.35a22.14 22.14 0 0 1-.033.574 12.57 12.57 0 0 0 2.207.767 9.138 9.138 0 0 0 2.158.266c.755 0 1.483-.141 2.183-.425a5.46 5.46 0 0 0 1.832-1.208 5.815 5.815 0 0 0 1.258-1.924 6.09 6.09 0 0 0 .389-1.441h.946c.075.511.204.992.389 1.44.31.756.73 1.398 1.258 1.925a5.46 5.46 0 0 0 1.833 1.208c.7.284 1.427.425 2.182.425.705 0 1.425-.089 2.158-.266a12.57 12.57 0 0 0 2.208-.767c-.012-.15-.023-.341-.034-.575a66.751 66.751 0 0 1-.008-1.35v-.915c0-.206.033-.384.1-.534a.748.748 0 0 1 .358-.358c.14-.067.32-.117.542-.15.228-.039.408-.067.541-.083v-.608h-9.563a9.108 9.108 0 0 1-.017-.567c0-.85.091-1.618.275-2.308.184-.688.444-1.263.783-1.724.344-.478.75-.835 1.217-1.075.466-.244.996-.366 1.59-.366.545 0 1.011.106 1.4.316a3.02 3.02 0 0 1 1 .833c.272.35.494.747.666 1.192a11.2 11.2 0 0 1 .433 1.341h.683l-.075-4.132h-.666l-.342.566c-.378-.227-.813-.422-1.308-.583-.494-.161-1.074-.241-1.741-.241-.717 0-1.353.111-1.908.333-.556.222-1.036.539-1.442.95-.405.411-.736.911-.991 1.5-.256.589-.434 1.258-.534 2.008h-.683c-.022-.222-.053-.45-.092-.683-.039-.233-.1-.45-.183-.65a3.864 3.864 0 0 0-.584-.958 3.513 3.513 0 0 0-.966-.75 3.58 3.58 0 0 0-1.317-.458c-.461-.067-.967-.1-1.517-.1-.55 0-1.056.033-1.517.1a3.58 3.58 0 0 0-1.316.458 3.513 3.513 0 0 0-.967.75 3.864 3.864 0 0 0-.583.958c-.083.2-.144.417-.184.65-.039.233-.069.461-.091.683h-.683c-.1-.75-.278-1.419-.533-2.008-.256-.589-.586-1.089-.992-1.5-.405-.411-.886-.728-1.441-.95-.556-.222-1.192-.333-1.909-.333z"
    />
  </svg>
);

export const HackerRankBrandIcon = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={`rounded-[4px] bg-[#0B1215] ${className}`} aria-hidden="true">
    <path
      fill="#00EA64"
      d="M0 0v24h24V0zm9.95 8.002h1.805c.061 0 .111.05.111.111v7.767c0 .061-.05.111-.11.111H9.95c-.061 0-.111-.05-.111-.11v-2.87H7.894v2.87c0 .06-.05.11-.11.11H5.976a.11.11 0 01-.11-.11V8.112c0-.06.05-.11.11-.11h1.806c.061 0 .11.05.11.11v2.869H9.84v-2.87c0-.06.05-.11.11-.11zm2.999 0h5.778c.061 0 .111.05.111.11v7.767a.11.11 0 01-.11.112h-5.78a.11.11 0 01-.11-.11V8.111c0-.06.05-.11.11-.11z"
    />
  </svg>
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
  <RemoteBrandLogo
    src="https://avatars.githubusercontent.com/u/77742485?v=4&s=96"
    className={`rounded-md ${className}`}
    fallback={
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" fill="#4F46E5" />
        <path d="M7.5 16.5v-9l9 9v-9" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    }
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
