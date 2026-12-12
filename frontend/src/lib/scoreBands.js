/**
 * Colorblind-safe score band descriptors pairing color with explicit text label & rank code.
 * Never rely on hue alone to convey evaluation meaning.
 */
export function getScoreBand(score) {
  const num = Number(score);
  if (!Number.isFinite(num)) {
    return {
      label: 'Pending',
      code: 'N/A',
      badgeVariant: 'default',
      barClass: 'bg-muted-foreground',
      textClass: 'text-muted-foreground',
    };
  }
  if (num >= 85) {
    return {
      label: 'Distinction',
      code: 'A',
      badgeVariant: 'success',
      barClass: 'bg-verified',
      textClass: 'text-verified',
    };
  }
  if (num >= 65) {
    return {
      label: 'Proficient',
      code: 'B',
      badgeVariant: 'accent',
      barClass: 'bg-accent',
      textClass: 'text-accent-text',
    };
  }
  if (num >= 40) {
    return {
      label: 'Developing',
      code: 'C',
      badgeVariant: 'warning',
      barClass: 'bg-[#9A5804] dark:bg-[#FBBF24]',
      textClass: 'text-[#854D0E] dark:text-[#FBBF24]',
    };
  }
  return {
    label: 'Insufficient',
    code: 'D',
    badgeVariant: 'danger',
    barClass: 'bg-[#B42318] dark:bg-[#F87171]',
    textClass: 'text-[#B42318] dark:text-[#F87171]',
  };
}

export const RUBRIC_DIMENSIONS = [
  { key: 'correctness', label: 'Correctness & Requirements', weight: '25%', colorVar: 'var(--dim-1)' },
  { key: 'codeQuality', label: 'Code Quality & Architecture', weight: '20%', colorVar: 'var(--dim-2)' },
  { key: 'errorHandling', label: 'Error Handling & Resilience', weight: '15%', colorVar: 'var(--dim-3)' },
  { key: 'testing', label: 'Testing & Assertions', weight: '15%', colorVar: 'var(--dim-4)' },
  { key: 'security', label: 'Security & Sanitization', weight: '10%', colorVar: 'var(--dim-5)' },
  { key: 'relevance', label: 'Specification Relevance', weight: '10%', colorVar: 'var(--dim-6)' },
  { key: 'documentation', label: 'Documentation & Clarity', weight: '5%', colorVar: 'var(--dim-7)' },
];

