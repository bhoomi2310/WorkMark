import React from 'react';

const Logo = ({ className = 'w-8 h-8', showText = false, textClassName = 'text-xl' }) => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`relative flex items-center justify-center rounded-lg bg-accent text-accent-foreground shadow-sm ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" fill="none" className="w-4/5 h-4/5">
          <rect
            x="2"
            y="2"
            width="28"
            height="28"
            rx="6"
            stroke="currentColor"
            strokeOpacity="0.2"
            strokeWidth="1"
          />
          <path
            d="M6.5 10.5L10.5 22L14.8 13L19 22L25.8 9.5"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="25.8" cy="9.5" r="2.3" className="fill-[#34D399]" />
        </svg>
      </span>
      {showText && (
        <span className={`font-display font-bold tracking-tight text-foreground ${textClassName}`}>
          Work<span className="font-serif italic font-semibold text-accent-text">Mark</span>
        </span>
      )}
    </span>
  );
};

export default Logo;
