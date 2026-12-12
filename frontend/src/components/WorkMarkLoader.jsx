import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const DIMENSION_COLORS = [
  'var(--dim-1)',
  'var(--dim-2)',
  'var(--dim-3)',
  'var(--dim-4)',
  'var(--dim-5)',
  'var(--dim-6)',
  'var(--dim-7)',
];

const SIZES = {
  sm: { box: 'w-9 h-9 rounded-lg', barWrap: 'gap-1 h-2.5', bar: 'w-1 h-2.5' },
  md: { box: 'w-14 h-14 rounded-xl', barWrap: 'gap-1.5 h-3', bar: 'w-1.5 h-3' },
  lg: { box: 'w-16 h-16 rounded-2xl', barWrap: 'gap-1.5 h-3.5', bar: 'w-1.5 h-3.5' },
};

/**
 * Bespoke WorkMark loading mark:
 * Traces the architectural `W` checkmark path inside the brand seal, locks
 * the emerald verification node, and ripples the 7 rubric dimension tokens.
 * Degrades cleanly to a static seal under `prefers-reduced-motion`.
 */
export const WorkMarkLoader = ({
  size = 'md',
  label = 'Loading…',
  sublabel = '',
  showWordmark = false,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const s = SIZES[size] || SIZES.md;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`inline-flex flex-col items-center justify-center text-center select-none ${className}`}
    >
      {/* Brand Seal Canvas */}
      <div
        className={`relative flex items-center justify-center bg-surface border border-border shadow-subtle ${s.box}`}
        aria-hidden="true"
      >
        {/* Subtle ambient accent glow inside seal */}
        <div className="absolute inset-0 rounded-[inherit] bg-accent-muted/45 pointer-events-none" />

        <svg viewBox="0 0 32 32" fill="none" className="relative w-3/4 h-3/4 overflow-visible">
          {/* Inner architectural frame */}
          <rect
            x="1.5"
            y="1.5"
            width="29"
            height="29"
            rx="6"
            stroke="var(--border)"
            strokeWidth="1"
          />

          {/* Ghost track of W-mark */}
          <path
            d="M6.5 10.5L10.5 22L14.8 13L19 22L25.8 9.5"
            stroke="var(--border)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Animated W-to-checkmark stroke */}
          {prefersReducedMotion ? (
            <path
              d="M6.5 10.5L10.5 22L14.8 13L19 22L25.8 9.5"
              stroke="var(--accent-text)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : (
            <motion.path
              d="M6.5 10.5L10.5 22L14.8 13L19 22L25.8 9.5"
              stroke="var(--accent-text)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0.08, opacity: 0.45 }}
              animate={{
                pathLength: [0.08, 1, 1, 0.08],
                opacity: [0.5, 1, 1, 0.5],
              }}
              transition={{
                duration: 2.1,
                times: [0, 0.48, 0.78, 1],
                ease: [0.16, 1, 0.3, 1],
                repeat: Infinity,
              }}
            />
          )}

          {/* Emerald verification halo & node */}
          {!prefersReducedMotion && (
            <motion.circle
              cx="25.8"
              cy="9.5"
              r="2.4"
              fill="var(--verified)"
              initial={{ scale: 1, opacity: 0 }}
              animate={{
                scale: [0.9, 2.35, 2.35],
                opacity: [0, 0.42, 0],
              }}
              transition={{
                duration: 2.1,
                times: [0.35, 0.65, 1],
                ease: 'easeOut',
                repeat: Infinity,
              }}
              style={{ transformOrigin: '25.8px 9.5px' }}
            />
          )}

          <motion.circle
            cx="25.8"
            cy="9.5"
            r="2.35"
            fill="var(--verified)"
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    scale: [0.85, 1.18, 0.95, 0.85],
                  }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : {
                    duration: 2.1,
                    times: [0, 0.5, 0.78, 1],
                    ease: [0.16, 1, 0.3, 1],
                    repeat: Infinity,
                  }
            }
            style={{ transformOrigin: '25.8px 9.5px' }}
          />
        </svg>
      </div>

      {/* Seven-Dimension Rubric Spectrum Bar */}
      <div className={`mt-3.5 flex items-end ${s.barWrap}`} aria-hidden="true">
        {DIMENSION_COLORS.map((color, idx) => (
          <motion.span
            key={color}
            className={`rounded-full origin-bottom ${s.bar}`}
            style={{ backgroundColor: color }}
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    scaleY: [0.42, 1, 0.42],
                    opacity: [0.45, 1, 0.45],
                  }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : {
                    duration: 1.25,
                    delay: idx * 0.09,
                    ease: 'easeInOut',
                    repeat: Infinity,
                  }
            }
          />
        ))}
      </div>

      {showWordmark && (
        <span className="mt-3 font-display font-bold text-lg tracking-tight text-foreground">
          Work<span className="font-serif italic font-semibold text-accent-text">Mark</span>
        </span>
      )}

      {label && (
        <span className="mt-2 font-mono text-xs font-medium text-foreground/85">
          {label}
        </span>
      )}

      {sublabel && (
        <span className="mt-0.5 text-xs text-muted-foreground max-w-xs">
          {sublabel}
        </span>
      )}
    </div>
  );
};

/**
 * Full-page or section-centered wrapper for page loading states.
 */
export const WorkMarkPageLoader = ({
  label = 'Loading workspace…',
  sublabel = '',
  fullScreen = false,
  showWordmark = false,
  className = '',
}) => (
  <div
    className={`w-full flex items-center justify-center px-4 ${
      fullScreen ? 'min-h-screen' : 'min-h-[55vh] py-16'
    } ${className}`}
  >
    <WorkMarkLoader
      size={fullScreen ? 'lg' : 'md'}
      label={label}
      sublabel={sublabel}
      showWordmark={showWordmark}
    />
  </div>
);

export default WorkMarkLoader;

