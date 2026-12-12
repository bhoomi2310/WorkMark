import React from 'react';
import { cn } from '../../lib/utils';

export const Badge = ({
  children,
  variant = 'default',
  difficulty,
  className,
}) => {
  const baseStyles =
    'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium tracking-tight border whitespace-nowrap';

  let variantStyles = 'bg-surface-secondary text-foreground border-border';

  if (difficulty) {
    const diff = difficulty.toLowerCase();
    if (diff === 'beginner' || diff === 'easy') {
      variantStyles = 'bg-verified-bg text-verified border-verified/30';
    } else if (diff === 'intermediate' || diff === 'medium') {
      variantStyles = 'bg-accent-muted text-accent-text border-accent/30';
    } else if (diff === 'advanced' || diff === 'hard' || diff === 'expert') {
      variantStyles =
        'bg-[#9A5804]/10 text-[#854D0E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border-[#9A5804]/30 dark:border-[#FBBF24]/30';
    }
  } else {
    const variants = {
      default: 'bg-surface-secondary text-muted-foreground border-border',
      accent: 'bg-accent-muted text-accent-text border-accent/30 font-semibold',
      success: 'bg-verified-bg text-verified border-verified/30 font-semibold',
      warning:
        'bg-[#9A5804]/10 text-[#854D0E] dark:bg-[#FBBF24]/15 dark:text-[#FBBF24] border-[#9A5804]/30 dark:border-[#FBBF24]/30',
      danger:
        'bg-[#B42318]/10 text-[#B42318] dark:bg-[#F87171]/15 dark:text-[#F87171] border-[#B42318]/30 dark:border-[#F87171]/30',
      outline: 'bg-transparent border-border text-foreground',
    };
    variantStyles = variants[variant] || variants.default;
  }

  return (
    <span className={cn(baseStyles, variantStyles, className)}>
      {children}
    </span>
  );
};
