import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export function formatDate(dateString) {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getScoreGrade(score) {
  if (score >= 90) return { label: 'Exceptional', color: 'text-accent', bg: 'bg-accent/15 border-accent/40' };
  if (score >= 80) return { label: 'Strong', color: 'text-emerald-400', bg: 'bg-emerald-500/15 border-emerald-500/40' };
  if (score >= 70) return { label: 'Competent', color: 'text-blue-400', bg: 'bg-blue-500/15 border-blue-500/40' };
  return { label: 'Needs Improvement', color: 'text-amber-400', bg: 'bg-amber-500/15 border-amber-500/40' };
}

