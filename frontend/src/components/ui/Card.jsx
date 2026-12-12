import React from 'react';
import { cn } from '../../lib/utils';

export const Card = ({ children, className, interactive = false, ...props }) => {
  return (
    <div
      className={cn(
        'rounded-xl bg-surface border border-border p-6 shadow-subtle',
        interactive &&
          'transition-transform transition-colors duration-150 hover:border-foreground/30 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
