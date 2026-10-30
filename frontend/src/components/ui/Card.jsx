import React from 'react';
import { cn } from '../../lib/utils';

export const Card = ({ children, className, spotlight = false, ...props }) => {
  const handleMouseMove = (e) => {
    if (!spotlight) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mouse-x', `${x}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${y}px`);
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      className={cn(
        "rounded-2xl bg-surface border border-border/70 p-6 transition-all duration-300",
        spotlight && "spotlight-card hover:border-accent/30",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

