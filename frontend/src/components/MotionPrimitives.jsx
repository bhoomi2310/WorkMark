import React, { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'framer-motion';
import { EASE_OUT_QUINT, VIEWPORT_ONCE } from '../lib/motion';
import { PLATFORM_LOGOS } from './PlatformLogos';

/**
 * Shared hook checking whether fine pointer hover interactions should run.
 */
function useFineHoverEnabled() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [canHoverPointer, setCanHoverPointer] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setCanHoverPointer(Boolean(mq.matches));
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  return canHoverPointer && !prefersReducedMotion;
}

/**
 * Counts a numeric score up from 0 to `value` on scroll-into-view.
 * Renders the final value immediately under `prefers-reduced-motion`.
 */
export const ScoreCountUp = ({
  value,
  suffix = '',
  decimals = 0,
  duration = 0.72,
  className = '',
  fallback = '—',
}) => {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(ref, { once: true, amount: 0.25 });
  const numeric = typeof value === 'number' ? value : Number(value);
  const isValid = value !== null && value !== undefined && value !== '' && Number.isFinite(numeric);

  const [displayValue, setDisplayValue] = useState(() => (isValid ? numeric : 0));

  useEffect(() => {
    if (!isValid) return undefined;
    if (prefersReducedMotion) {
      setDisplayValue(numeric);
      return undefined;
    }
    if (!isInView) {
      setDisplayValue(0);
      return undefined;
    }
    const controls = animate(0, numeric, {
      duration,
      ease: EASE_OUT_QUINT,
      onUpdate: (latest) => {
        setDisplayValue(decimals > 0 ? Number(latest.toFixed(decimals)) : Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [isValid, numeric, isInView, prefersReducedMotion, duration, decimals]);

  if (!isValid) {
    return <span className={className}>{fallback}</span>;
  }

  const formatted = decimals > 0 ? displayValue.toFixed(decimals) : Math.round(displayValue);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {formatted}
      {suffix}
    </span>
  );
};

/**
 * Scroll-triggered draw-in container for charts (Recharts Pie/Radar/etc.).
 * Keeps fixed container height so there is zero layout shift while triggering
 * SVG draw-in cleanly once visible in the viewport.
 */
export const ChartDrawIn = ({
  children,
  className = '',
  delay = 0,
  ...props
}) => {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(ref, VIEWPORT_ONCE);
  const ready = prefersReducedMotion || isInView;

  return (
    <motion.div
      ref={ref}
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
      animate={ready ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.42, delay, ease: EASE_OUT_QUINT }}
      className={className}
      {...props}
    >
      {typeof children === 'function' ? children({ isInView: ready, prefersReducedMotion }) : children}
    </motion.div>
  );
};

/**
 * Progress bar filling via GPU-composited `scaleX` on scroll-into-view.
 */
export const AnimatedProgressBar = ({
  value = 0,
  color,
  barClassName = 'bg-accent',
  trackClassName = 'bg-surface-secondary',
  delay = 0,
  className = 'h-1.5 w-full rounded-full overflow-hidden',
}) => {
  const ref = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(ref, VIEWPORT_ONCE);
  const clamped = Math.max(0, Math.min(100, Number(value) || 0)) / 100;

  return (
    <div ref={ref} className={`${className} ${trackClassName}`} aria-hidden="true">
      <motion.div
        className={`h-full rounded-full origin-left ${color ? '' : barClassName}`}
        style={color ? { backgroundColor: color } : undefined}
        initial={prefersReducedMotion ? { scaleX: clamped } : { scaleX: 0 }}
        animate={prefersReducedMotion || isInView ? { scaleX: clamped } : { scaleX: 0 }}
        transition={{
          duration: prefersReducedMotion ? 0 : 0.48,
          delay: prefersReducedMotion ? 0 : delay,
          ease: EASE_OUT_QUINT,
        }}
      />
    </div>
  );
};

/**
 * Subtle pointer-following 3D tilt for credential & scorecard surfaces.
 * Pointer listener sits on the outer shell while transforms apply to the inner
 * surface so hit-targets do not shift under the cursor. Automatically disabled
 * on touch devices and under `prefers-reduced-motion`.
 */
export const TiltCard = ({
  children,
  className = '',
  innerClassName = '',
  maxTilt = 3.2,
  ...props
}) => {
  const enabled = useFineHoverEnabled();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rotateX = useSpring(rawX, { stiffness: 260, damping: 24, mass: 0.5 });
  const rotateY = useSpring(rawY, { stiffness: 260, damping: 24, mass: 0.5 });
  const transform = useMotionTemplate`perspective(960px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

  const handlePointerMove = (e) => {
    if (!enabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    rawX.set(Number((-py * maxTilt * 2).toFixed(2)));
    rawY.set(Number((px * maxTilt * 2).toFixed(2)));
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div
      className={className}
      onPointerMove={enabled ? handlePointerMove : undefined}
      onPointerLeave={enabled ? handlePointerLeave : undefined}
      {...props}
    >
      <motion.div
        style={enabled ? { transform, transformStyle: 'preserve-3d' } : undefined}
        className={`h-full ${innerClassName}`}
      >
        {children}
      </motion.div>
    </div>
  );
};

/**
 * Subtle cursor-following radial spotlight backdrop.
 * Throttled via requestAnimationFrame and updated through CSS variables so no
 * React re-renders occur on mousemove. Disabled on touch and reduced-motion.
 */
export const SpotlightSurface = ({ children, className = '', ...props }) => {
  const enabled = useFineHoverEnabled();
  const containerRef = useRef(null);
  const rafRef = useRef(null);
  const pendingCoords = useRef(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handlePointerMove = (e) => {
    if (!enabled || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    pendingCoords.current = {
      x: Math.round(e.clientX - rect.left),
      y: Math.round(e.clientY - rect.top),
    };
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      if (!containerRef.current || !pendingCoords.current) return;
      containerRef.current.style.setProperty('--spotlight-x', `${pendingCoords.current.x}px`);
      containerRef.current.style.setProperty('--spotlight-y', `${pendingCoords.current.y}px`);
    });
  };

  return (
    <div
      ref={containerRef}
      onPointerEnter={enabled ? () => setHovered(true) : undefined}
      onPointerLeave={enabled ? () => setHovered(false) : undefined}
      onPointerMove={enabled ? handlePointerMove : undefined}
      className={`relative ${className}`}
      {...props}
    >
      {enabled && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
            hovered ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            background:
              'radial-gradient(540px circle at var(--spotlight-x, 50%) var(--spotlight-y, 20%), var(--spotlight-color), transparent 72%)',
          }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
};

/**
 * Magnetic attraction wrapper for primary CTA buttons.
 * Shifts gently (max +/-4.5px) toward the cursor on fine pointers, spring-easing
 * back on leave. Disabled on touch devices and under `prefers-reduced-motion`.
 */
export const MagneticButtonWrap = ({
  children,
  maxOffset = 4.5,
  className = 'inline-block',
}) => {
  const enabled = useFineHoverEnabled();
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 300, damping: 20, mass: 0.45 });
  const y = useSpring(rawY, { stiffness: 300, damping: 20, mass: 0.45 });

  const handlePointerMove = (e) => {
    if (!enabled) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawX.set(Number(Math.max(-maxOffset, Math.min(maxOffset, nx * maxOffset)).toFixed(2)));
    rawY.set(Number(Math.max(-maxOffset, Math.min(maxOffset, ny * maxOffset)).toFixed(2)));
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div
      className={className}
      onPointerMove={enabled ? handlePointerMove : undefined}
      onPointerLeave={enabled ? handlePointerLeave : undefined}
    >
      <motion.div style={enabled ? { x, y } : undefined}>
        {children}
      </motion.div>
    </div>
  );
};

/**
 * Fixed top-of-viewport subtle reading scroll progress bar.
 * Respects `prefers-reduced-motion` by hiding completely.
 */
export const ScrollProgressBar = () => {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none no-print"
    >
      <motion.div
        className="h-full w-full bg-accent/70 origin-left"
        style={{ scaleX }}
      />
    </div>
  );
};

/**
 * Left-to-right clip-path wipe for major section headlines on scroll-into-view.
 * Falls back to instant / gentle opacity fade under `prefers-reduced-motion`.
 */
export const HeadlineWipe = ({
  children,
  as = 'h2',
  id,
  className = '',
  delay = 0,
  immediate = false,
}) => {
  const triggerRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();
  const isInView = useInView(triggerRef, { once: true });
  const shouldShow = immediate || isInView;
  const Tag = as || 'h2';

  return (
    <div ref={triggerRef}>
      <Tag
        id={id}
        style={!prefersReducedMotion && shouldShow && delay ? { animationDelay: `${delay}s` } : undefined}
        className={`${className} ${
          shouldShow
            ? prefersReducedMotion
              ? 'opacity-100 transition-opacity duration-150'
              : 'wm-headline-wipe-in'
            : 'opacity-0'
        }`}
      >
        {children}
      </Tag>
    </div>
  );
};

const MARQUEE_PLATFORMS = [
  { id: 'github', name: 'GitHub', detail: 'Repos & commits' },
  { id: 'codeforces', name: 'Codeforces', detail: 'Ratings & contests' },
  { id: 'leetcode', name: 'LeetCode', detail: 'Problem difficulty' },
  { id: 'codechef', name: 'CodeChef', detail: 'Stars & division rank' },
  { id: 'geeksforgeeks', name: 'GeeksforGeeks', detail: 'Practice consistency' },
  { id: 'hackerrank', name: 'HackerRank', detail: 'Badges & verified tests' },
  { id: 'neetcode', name: 'NeetCode', detail: 'Roadmap link' },
  { id: 'codolio', name: 'Codolio', detail: 'Unified profile link' },
  { id: 'linkedin', name: 'LinkedIn', detail: 'Professional link' },
];

/**
 * Infinite horizontal marquee of connected engineering platforms with real
 * SVG brand logos and smooth left/right edge fade masks. Pauses cleanly on
 * hover or focus, and renders a static wrapped row under `prefers-reduced-motion`.
 */
export const PlatformMarquee = ({ className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  const renderChip = (item, keyPrefix) => {
    const LogoIcon = PLATFORM_LOGOS[item.id];
    return (
      <div
        key={`${keyPrefix}-${item.id}`}
        className="shrink-0 inline-flex items-center gap-3 px-4 py-3 rounded-xl bg-surface border border-border shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
      >
        <span className="w-10 h-10 rounded-lg bg-surface-secondary border border-border/75 inline-flex items-center justify-center shrink-0 p-1.5">
          {LogoIcon ? <LogoIcon className="w-full h-full" /> : null}
        </span>
        <div className="leading-snug">
          <span className="font-display text-sm font-bold text-foreground block whitespace-nowrap tracking-tight">
            {item.name}
          </span>
          <span className="font-sans text-xs font-medium text-foreground/75 block whitespace-nowrap">
            {item.detail}
          </span>
        </div>
      </div>
    );
  };

  if (prefersReducedMotion) {
    return (
      <div
        className={`flex flex-wrap items-center gap-4 ${className}`}
        aria-label="Supported external developer platforms"
      >
        {MARQUEE_PLATFORMS.map((item) => renderChip(item, 'static'))}
      </div>
    );
  }

  return (
    <div
      className={`wm-marquee-wrapper wm-marquee-mask relative py-2 ${className}`}
      aria-label="Supported external developer platforms"
    >
      <div className="wm-marquee-track gap-5 pr-5">
        {MARQUEE_PLATFORMS.map((item) => renderChip(item, 'a'))}
        <div className="flex gap-5" aria-hidden="true">
          {MARQUEE_PLATFORMS.map((item) => renderChip(item, 'b'))}
        </div>
      </div>
    </div>
  );
};
