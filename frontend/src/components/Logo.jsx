import React from 'react';

const Logo = ({ className = 'w-8 h-8', showText = false, textClassName = 'text-xl' }) => {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`relative flex items-center justify-center rounded-lg bg-accent-muted border border-accent/30 ${className}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 32 32" fill="none" className="w-3/4 h-3/4">
          <path
            d="M16 4L25 8.5V16C25 21.8 21.2 26.5 16 28C10.8 26.5 7 21.8 7 16V8.5L16 4Z"
            className="stroke-accent-text"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M12 16.5L14.8 19.5L20.5 13"
            className="stroke-verified"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      {showText && (
        <span className={`font-display font-bold tracking-tight text-foreground ${textClassName}`}>
          Skill<span className="font-serif italic font-semibold text-accent-text">Guard</span>
        </span>
      )}
    </span>
  );
};

export default Logo;
