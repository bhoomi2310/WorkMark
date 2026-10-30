import React from 'react';
import { cn } from '../../lib/utils';

export const Badge = ({
  children,
  variant = 'default', // 'default', 'accent', 'success', 'warning', 'outline', 'difficulty'
  difficulty,
  className,
}) => {
  const baseStyles = "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium tracking-wide";

  let variantStyles = "bg-muted text-foreground border border-border";

  if (difficulty) {
    const diff = difficulty.toLowerCase();
    if (diff === 'beginner' || diff === 'easy') {
      variantStyles = "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
    } else if (diff === 'intermediate' || diff === 'medium') {
      variantStyles = "bg-amber-500/10 text-amber-400 border border-amber-500/20";
    } else if (diff === 'advanced' || diff === 'hard' || diff === 'expert') {
      variantStyles = "bg-rose-500/10 text-rose-400 border border-rose-500/20";
    }
  } else {
    const variants = {
      default: "bg-surface-secondary text-muted-foreground border border-border",
      accent: "bg-accent/10 text-accent border border-accent/30 font-semibold",
      success: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30",
      warning: "bg-amber-500/10 text-amber-400 border border-amber-500/30",
      outline: "border border-border text-muted-foreground",
    };
    variantStyles = variants[variant] || variants.default;
  }

  return (
    <span className={cn(baseStyles, variantStyles, className)}>
      {children}
    </span>
  );
};

