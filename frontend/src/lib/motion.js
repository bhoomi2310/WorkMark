/**
 * Shared Framer Motion variants and timing constants.
 * Confident deceleration curve, subtle displacement, reduced-motion safe.
 */
export const EASE_OUT_QUINT = [0.16, 1, 0.3, 1];

export const VIEWPORT_ONCE = { once: true, amount: 0.18 };

export const sectionReveal = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: EASE_OUT_QUINT },
  },
};

export const reducedSectionReveal = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.15 },
  },
};

export const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: EASE_OUT_QUINT },
  },
};

export const reducedStaggerItem = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.15 },
  },
};

