import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const EASE_OUT_QUINT = [0.16, 1, 0.3, 1];
const EASE_SWEEP = [0.65, 0, 0.35, 1];

const SIZES = {
  sm: {
    icon: 'w-6 h-6',
    wordmark: 'text-lg',
    track: 'w-20',
    label: 'text-xs',
  },
  md: {
    icon: 'w-9 h-9',
    wordmark: 'text-2xl',
    track: 'w-28',
    label: 'text-xs',
  },
  lg: {
    icon: 'w-11 h-11',
    wordmark: 'text-3xl',
    track: 'w-36',
    label: 'text-[13px]',
  },
};

/**
 * Editorial WorkMark Loader:
 * Restrained ink-stroke monogram + crisp 1.5px progress hairline.
 * Degrades cleanly to a static mark under `prefers-reduced-motion`.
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
      {/* Horizontal Mark + Optional Wordmark Lockup */}
      <div className="inline-flex items-center gap-3">
        <div
          className={`relative flex items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-sm ${s.icon}`}
          aria-hidden="true"
        >
          <svg viewBox="0 0 32 32" fill="none" className="w-[78%] h-[78%]">
            {/* Faint underlying path guide */}
            <path
              d="M6.5 10.5L10.5 22L14.8 13L19 22L25.8 9.5"
              stroke="currentColor"
              strokeOpacity="0.22"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Single crisp ink stroke */}
            {prefersReducedMotion ? (
              <path
                d="M6.5 10.5L10.5 22L14.8 13L19 22L25.8 9.5"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : (
              <motion.path
                d="M6.5 10.5L10.5 22L14.8 13L19 22L25.8 9.5"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                initial={{ pathLength: 0 }}
                animate={
                  showWordmark
                    ? { pathLength: 1 }
                    : { pathLength: [0, 1, 1] }
                }
                transition={
                  showWordmark
                    ? { duration: 0.58, ease: EASE_OUT_QUINT }
                    : {
                        duration: 1.8,
                        times: [0, 0.52, 1],
                        ease: EASE_OUT_QUINT,
                        repeat: Infinity,
                      }
                }
              />
            )}

            {/* Signature verification node */}
            <motion.circle
              cx="25.8"
              cy="9.5"
              r="2.35"
              className="fill-[#34D399]"
              initial={prefersReducedMotion ? false : { scale: 0, opacity: 0 }}
              animate={
                prefersReducedMotion
                  ? { scale: 1, opacity: 1 }
                  : showWordmark
                  ? { scale: 1, opacity: 1 }
                  : { scale: [0, 1, 1], opacity: [0, 1, 1] }
              }
              transition={
                prefersReducedMotion
                  ? undefined
                  : showWordmark
                  ? { delay: 0.44, duration: 0.22, ease: EASE_OUT_QUINT }
                  : {
                      duration: 1.8,
                      times: [0.35, 0.55, 1],
                      ease: EASE_OUT_QUINT,
                      repeat: Infinity,
                    }
              }
              style={{ transformOrigin: '25.8px 9.5px' }}
            />
          </svg>
        </div>

        {showWordmark && (
          <motion.span
            initial={prefersReducedMotion ? false : { opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.42, delay: 0.08, ease: EASE_OUT_QUINT }}
            className={`font-display font-bold tracking-tight text-foreground leading-none ${s.wordmark}`}
          >
            Work<span className="font-serif italic font-semibold text-accent-text">Mark</span>
          </motion.span>
        )}
      </div>

      {/* Razor-thin single progress hairline */}
      <div
        className={`mt-4 relative h-[2px] rounded-full bg-border/60 overflow-hidden ${s.track}`}
        aria-hidden="true"
      >
        {prefersReducedMotion ? (
          <div className="h-full w-full bg-accent-text/75 rounded-full" />
        ) : showWordmark ? (
          <motion.div
            className="h-full bg-foreground dark:bg-accent-text rounded-full origin-left"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.9, ease: EASE_SWEEP }}
          />
        ) : (
          <motion.div
            className="h-full w-2/5 bg-foreground/80 dark:bg-accent-text rounded-full"
            initial={{ x: '-110%' }}
            animate={{ x: '260%' }}
            transition={{
              duration: 1.25,
              ease: EASE_SWEEP,
              repeat: Infinity,
            }}
          />
        )}
      </div>

      {/* Screen-reader status when visual copy is omitted, or subtle label on inline fetches */}
      {showWordmark && !sublabel ? (
        <span className="sr-only">{label}</span>
      ) : (
        <>
          {label && (
            <span className={`mt-3 font-sans font-medium text-muted-foreground ${s.label}`}>
              {label}
            </span>
          )}
          {sublabel && (
            <span className="mt-0.5 text-xs text-muted-foreground/80 max-w-xs">
              {sublabel}
            </span>
          )}
        </>
      )}
    </div>
  );
};

/**
 * Full-page or section-centered wrapper for page loading states.
 */
export const WorkMarkPageLoader = ({
  label = 'Loading…',
  sublabel = '',
  fullScreen = false,
  showWordmark = false,
  className = '',
}) => (
  <div
    className={`w-full flex items-center justify-center px-4 ${
      fullScreen ? 'min-h-screen bg-background' : 'min-h-[55vh] py-16'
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
