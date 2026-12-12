// The preview uses the existing sample results. The two stored development
// scores contribute to one display category in the same proportion as the default scoring weights.
const development = 84;
const aiMl = 72;

export const SAMPLE_CATEGORY_SCORE = {
  cumulativeScore: 85,
  categories: {
    verified_work: { score: 92, status: 'sufficient' },
    development_ai_ml: {
      score: Math.round((development * 25 + aiMl * 10) / 35),
      status: 'sufficient',
    },
    dsa: { score: 81, status: 'sufficient' },
  },
};

export const SAMPLE_CATEGORY_META = [
  { key: 'verified_work', label: 'Verified Work', colorVar: 'var(--dim-4)' },
  { key: 'development_ai_ml', label: 'Dev / AI / ML', colorVar: 'var(--dim-1)' },
  { key: 'dsa', label: 'DSA', colorVar: 'var(--dim-2)' },
];
