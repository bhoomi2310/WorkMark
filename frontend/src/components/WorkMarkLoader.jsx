import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const EASE_OUT_QUINT = [0.16, 1, 0.3, 1];

// Matches WorkMark's 7 rubric weights [25, 20, 15, 15, 10, 10, 5]
const RUBRIC_SEGMENTS = [
  { color: 'var(--dim-1)', flex: 25 },
  { color: 'var(--dim-2)', flex: 20 },
  { color: 'var(--dim-3)', flex: 15 },
  { color: 'var(--dim-4)', flex: 15 },
  { color: 'var(--dim-5)', flex: 10 },
  { color: 'var(--dim-6)', flex: 10 },
  { color: 'var(--dim-7)', flex: 5 },
];

const SIZES = {
  sm: {
    stage: 'w-12 h-12',
    box: 'w-10 h-10 rounded-xl',
    bar: 'w-28 h-1',
    wordmark: 'text-base',
    label: 'text-xs',
  },
  md: {
    stage: 'w-20 h-20',
    box: 'w-14 h-14 rounded-xl',
    bar: 'w-44 h-1.5',
    wordmark: 'text-xl',
    label: 'text-xs',
  },
  lg: {
    stage: 'w-28 h-28',
    box: 'w-20 h-20 rounded-2xl',
    bar: 'w-56 h-1.5',
    wordmark: 'text-2xl sm:text-[1.75rem]',
    label: 'text-xs sm:text-sm',
  },
};

/**
 * Bespoke WorkMark Verification Loader:
 * - Architectural drafting reticle + calibrated registration brackets
 * - Continuous W-to-checkmark stroke draw and emerald verification seal lock
 * - Proportional 7-dimension weighted rubric meter sweep (matching 25/20/15/15/10/10/5 weights)
 * - Degrades cleanly to a crisp static seal under `prefers-reduced-motion`
 */
export const WorkMarkLoader = ({
  size = 'md',
  label = 'Loading',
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
      className={`relative inline-flex flex-col items-center justify-center text-center select-none ${className}`}
    >
      {/* Precision Drafting Reticle + Brand Seal */}
      <div
        className={`relative flex items-center justify-center ${s.stage}`}
        aria-hidden="true"
      >
        {/* Outer indexing calibration ring (slow precision spin) */}
        <motion.svg
          viewBox="0 0 100 100"
          fill="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          animate={prefersReducedMotion ? undefined : { rotate: 360 }}
          transition={
            prefersReducedMotion
              ? undefined
              : { duration: 16, ease: 'linear', repeat: Infinity }
          }
        >
          <circle
            cx="50"
            cy="50"
            r="46"
            stroke="var(--border)"
            strokeWidth="1"
            strokeDasharray="3 6"
            opacity="0.85"
          />
          <circle
            cx="50"
            cy="50"
            r="46"
            stroke="var(--accent-text)"
            strokeWidth="1.25"
            strokeDasharray="18 272"
            strokeLinecap="round"
            opacity="0.7"
          />
        </motion.svg>

        {/* Four corner registration brackets gently snapping inward on lock */}
        <motion.svg
          viewBox="0 0 100 100"
          fill="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: [1.03, 0.96, 1.03],
                  opacity: [0.45, 0.9, 0.45],
                }
          }
          transition={
            prefersReducedMotion
              ? undefined
              : {
                  duration: 2.0,
                  ease: EASE_OUT_QUINT,
                  repeat: Infinity,
                }
          }
        >
          <path d="M12 22V12H22" stroke="var(--accent-text)" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M78 12H88V22" stroke="var(--accent-text)" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M88 78V88H78" stroke="var(--accent-text)" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M22 88H12V78" stroke="var(--accent-text)" strokeWidth="1.4" strokeLinecap="round" />
        </motion.svg>

        {/* Central WorkMark Seal Tile */}
        <div
          className={`relative flex items-center justify-center bg-surface border border-border shadow-elevated overflow-hidden ${s.box}`}
        >
          {/* Subtle top blueprint gleam */}
          <div
            className="absolute inset-x-0 top-0 h-1/2 pointer-events-none opacity-60"
            style={{
              background:
                'linear-gradient(180deg, var(--accent-muted) 0%, transparent 100%)',
            }}
          />

          {/* Sweeping horizontal verification beam across the seal */}
          {!prefersReducedMotion && (
            <motion.div
              className="absolute inset-y-0 w-1/2 pointer-events-none opacity-35"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, var(--accent-muted) 50%, transparent 100%)',
              }}
              animate={{ x: ['-120%', '220%'] }}
              transition={{
                duration: 2.0,
                ease: 'easeInOut',
                repeat: Infinity,
              }}
            />
          )}

          <svg viewBox="0 0 32 32" fill="none" className="relative w-[72%] h-[72%] overflow-visible">
            {/* Inner subtle tile outline */}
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

            {/* Traced W-to-checkmark stroke */}
            {prefersReducedMotion ? (
              <path
                d="M6.5 10.5L10.5 22L14.8 13L19 22L25.8 9.5"
                stroke="var(--accent-text)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <motion.path
                d="M6.5 10.5L10.5 22L14.8 13L19 22L25.8 9.5"
                stroke="var(--accent-text)"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0.08, opacity: 0.5 }}
                animate={{
                  pathLength: [0.08, 1, 1, 0.08],
                  opacity: [0.55, 1, 1, 0.55],
                }}
                transition={{
                  duration: 2.0,
                  times: [0, 0.45, 0.8, 1],
                  ease: EASE_OUT_QUINT,
                  repeat: Infinity,
                }}
              />
            )}

            {/* Emerald verification seal pulse + node */}
            {!prefersReducedMotion && (
              <motion.circle
                cx="25.8"
                cy="9.5"
                r="2.4"
                fill="var(--verified)"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{
                  scale: [0.9, 2.5, 2.5],
                  opacity: [0, 0.45, 0],
                }}
                transition={{
                  duration: 2.0,
                  times: [0.38, 0.68, 1],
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
                  : { scale: [0.85, 1.22, 1, 0.85] }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : {
                      duration: 2.0,
                      times: [0, 0.48, 0.8, 1],
                      ease: EASE_OUT_QUINT,
                      repeat: Infinity,
                    }
              }
              style={{ transformOrigin: '25.8px 9.5px' }}
            />
          </svg>
        </div>
      </div>

      {/* Wordmark */}
      {showWordmark && (
        <div className="mt-4 flex flex-col items-center gap-1.5">
          <span className={`font-display font-bold tracking-tight text-foreground leading-none ${s.wordmark}`}>
            Work<span className="font-serif italic font-semibold text-accent-text">Mark</span>
          </span>
        </div>
      )}

      {/* Proportional 7-Dimension Weighted Rubric Sweep */}
      <div
        className={`mt-4 flex items-center gap-0.5 p-0.5 rounded-full bg-surface-secondary border border-border/80 overflow-hidden ${s.bar}`}
        aria-hidden="true"
      >
        {RUBRIC_SEGMENTS.map((seg, idx) => (
          <motion.span
            key={seg.color}
            className="h-full rounded-full"
            style={{
              backgroundColor: seg.color,
              flexGrow: seg.flex,
            }}
            animate={
              prefersReducedMotion
                ? { opacity: 0.92 }
                : {
                    opacity: [0.22, 1, 0.22],
                  }
            }
            transition={
              prefersReducedMotion
                ? undefined
                : {
                    duration: 1.55,
                    delay: idx * 0.1,
                    ease: 'easeInOut',
                    repeat: Infinity,
                  }
            }
          />
        ))}
      </div>

      {/* Primary Status Line */}
      {label && (
        <div className="mt-3.5 inline-flex items-center gap-2">
          {!prefersReducedMotion && (
            <motion.span
              className="w-1.5 h-1.5 rounded-full bg-verified shrink-0"
              aria-hidden="true"
              animate={{ opacity: [0.35, 1, 0.35], scale: [0.9, 1.15, 0.9] }}
              transition={{ duration: 1.3, ease: 'easeInOut', repeat: Infinity }}
            />
          )}
          <span className={`font-mono font-semibold text-foreground tracking-tight ${s.label}`}>
            {label}
          </span>
        </div>
      )}

      {sublabel && (
        <span className="mt-1 text-xs text-muted-foreground max-w-xs leading-relaxed">
          {sublabel}
        </span>
      )}
    </div>
  );
};

/**
 * Full-page or section-centered wrapper for page loading states.
 * When `fullScreen` is true, renders over a subtle architectural blueprint grid
 * with radial edge fade so full-viewport loads look grounded and intentional.
 */
export const WorkMarkPageLoader = ({
  label = 'Loading workspace',
  sublabel = '',
  fullScreen = false,
  showWordmark = false,
  className = '',
}) => (
  <div
    className={`relative w-full flex items-center justify-center px-4 overflow-hidden ${
      fullScreen ? 'min-h-screen bg-background' : 'min-h-[55vh] py-16'
    } ${className}`}
  >
    {fullScreen && (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--border) 1px, transparent 1px), linear-gradient(to bottom, var(--border) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          opacity: 0.26,
          maskImage: 'radial-gradient(ellipse 65% 60% at 50% 50%, #000 10%, transparent 80%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 65% 60% at 50% 50%, #000 10%, transparent 80%)',
        }}
      />
    )}

    <WorkMarkLoader
      size={fullScreen ? 'lg' : 'md'}
      label={label}
      sublabel={sublabel}
      showWordmark={showWordmark}
      className="relative z-10"
    />
  </div>
);

export default WorkMarkLoader;
