import React from 'react';
import { cn } from '../../lib/utils';

export const Button = React.forwardRef(({
  children,
  className,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  icon,
  type = 'button',
  ...props
}, ref) => {
  const isIconOnly = !children && Boolean(icon);

  const baseStyles =
    'inline-flex items-center justify-center font-medium rounded-lg select-none cursor-pointer touch-manipulation transition-[background-color,color,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 disabled:pointer-events-none active:scale-[0.97] active:shadow-none';

  const variants = {
    primary: 'bg-accent text-accent-foreground hover:bg-accent-hover font-semibold shadow-sm hover:shadow-md',
    secondary: 'bg-surface-secondary text-foreground hover:bg-muted border border-border active:bg-muted',
    outline: 'bg-surface border border-border text-foreground hover:bg-surface-secondary hover:border-foreground/30 shadow-[0_1px_1px_rgba(0,0,0,0.03)]',
    ghost: 'text-muted-foreground hover:text-foreground hover:bg-surface-secondary',
    danger: 'bg-[#B42318]/10 text-[#B42318] dark:bg-[#F87171]/15 dark:text-[#F87171] border border-[#B42318]/30 dark:border-[#F87171]/30 hover:bg-[#B42318]/15 dark:hover:bg-[#F87171]/25',
  };

  const sizes = {
    sm: isIconOnly ? 'min-h-[44px] min-w-[44px] p-2' : 'min-h-[44px] text-xs px-3.5 py-2 gap-1.5',
    md: isIconOnly ? 'min-h-[44px] min-w-[44px] p-2.5' : 'min-h-[44px] text-sm px-4 py-2.5 gap-2',
    lg: isIconOnly ? 'min-h-[48px] min-w-[48px] p-3' : 'min-h-[48px] text-base px-6 py-3 gap-2.5 rounded-xl',
  };

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(baseStyles, variants[variant] || variants.primary, sizes[size] || sizes.md, className)}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
      ) : icon ? (
        <span className="shrink-0" aria-hidden="true">{icon}</span>
      ) : null}
      {children}
    </button>
  );
});

Button.displayName = 'Button';
