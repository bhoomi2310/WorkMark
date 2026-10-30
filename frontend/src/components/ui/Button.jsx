import React from 'react';
import { cn } from '../../lib/utils';

export const Button = React.forwardRef(({
  children,
  className,
  variant = 'primary', // 'primary', 'secondary', 'outline', 'ghost', 'accent'
  size = 'md', // 'sm', 'md', 'lg'
  disabled = false,
  loading = false,
  icon,
  ...props
}, ref) => {
  const baseStyles = "inline-flex items-center justify-center font-medium transition-all duration-200 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]";
  
  const variants = {
    primary: "bg-accent text-accent-foreground hover:bg-accent-hover font-semibold shadow-glow-sm hover:shadow-glow-accent",
    secondary: "bg-surface-secondary text-foreground hover:bg-muted border border-border",
    outline: "border border-border/80 text-foreground hover:bg-surface-secondary hover:border-accent/50",
    ghost: "text-muted-foreground hover:text-foreground hover:bg-surface-secondary",
    danger: "bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20",
  };

  const sizes = {
    sm: "text-xs px-3 py-1.5 gap-1.5",
    md: "text-sm px-4 py-2.5 gap-2",
    lg: "text-base px-6 py-3.5 gap-2.5 rounded-2xl",
  };

  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      {...props}
    >
      {loading ? (
        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
        </svg>
      ) : icon ? (
        <span className="shrink-0">{icon}</span>
      ) : null}
      {children}
    </button>
  );
});

Button.displayName = 'Button';

