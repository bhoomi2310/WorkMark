import React from 'react';

const Logo = ({ className = "w-8 h-8", showText = false, textClassName = "text-xl" }) => {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className={`relative flex items-center justify-center rounded-xl bg-surface border border-border/80 shadow-sm ${className}`}>
        <svg viewBox="0 0 32 32" fill="none" className="w-3/4 h-3/4">
          {/* Shield outline */}
          <path
            d="M16 4L25 8.5V16C25 21.8 21.2 26.5 16 28C10.8 26.5 7 21.8 7 16V8.5L16 4Z"
            className="stroke-accent"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Internal checkmark / code spark */}
          <path
            d="M12 16.5L14.8 19.5L20.5 13"
            className="stroke-accent"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {showText && (
        <span className={`font-display font-bold tracking-tight text-foreground ${textClassName}`}>
          Skill<span className="text-accent font-serif italic font-normal tracking-normal ml-0.5">Guard</span>
        </span>
      )}
    </div>
  );
};

export default Logo;
