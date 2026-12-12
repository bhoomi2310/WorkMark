import React, { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
} from 'recharts';
import { Card } from './ui/Card';
import { Badge } from './ui/Badge';
import { ChevronDown, Info } from 'lucide-react';

const CATEGORY_META = [
  { key: 'verified_work', label: 'Verified Work', colorVar: 'var(--dim-4)' },
  { key: 'dev', label: 'Development', colorVar: 'var(--dim-1)' },
  { key: 'dsa', label: 'DSA', colorVar: 'var(--dim-2)' },
  { key: 'ml_ai', label: 'ML / AI', colorVar: 'var(--dim-5)' },
];

export const CategoryScoreDonut = ({ categoryScore, title = 'Cumulative Category Profile' }) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeKey, setActiveKey] = useState(null);
  const [expandedKey, setExpandedKey] = useState(null);

  const categories = categoryScore?.categories || {};
  const weights = categoryScore?.weights || {
    dev: 0.25,
    dsa: 0.25,
    verified_work: 0.4,
    ml_ai: 0.1,
  };
  const cumulativeScore = categoryScore?.cumulativeScore ?? null;
  const coveragePercent = categoryScore?.coveragePercent ?? 0;

  const activeWeightSum = CATEGORY_META.reduce((sum, meta) => {
    const entry = categories[meta.key];
    return entry?.status === 'sufficient' ? sum + (weights[meta.key] || 0) : sum;
  }, 0);

  const pieSlices = CATEGORY_META.filter((m) => categories[m.key]?.status === 'sufficient').map((meta) => {
    const entry = categories[meta.key];
    const baseWeight = weights[meta.key] || 0;
    const normalizedShare = activeWeightSum > 0 ? Math.round((baseWeight / activeWeightSum) * 100) : 0;
    return {
      key: meta.key,
      name: meta.label,
      value: normalizedShare,
      score: entry.score,
      baseWeightPercent: Math.round(baseWeight * 100),
      colorVar: meta.colorVar,
    };
  });

  const activeSlice = pieSlices.find((s) => s.key === activeKey);

  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border">
        <div>
          <h2 className="text-lg font-bold font-display text-foreground">{title}</h2>
          <p className="text-xs text-muted-foreground">
            Cumulative score normalizes active weights across categories with verified or connected evidence.
          </p>
        </div>
        <Badge variant={coveragePercent >= 65 ? 'success' : coveragePercent > 0 ? 'accent' : 'default'}>
          {coveragePercent}% score coverage
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Donut Chart */}
        <div
          className="lg:col-span-5 relative h-[230px] w-full max-w-[260px] mx-auto"
          role="img"
          aria-label={`Cumulative score ${cumulativeScore ?? 'unavailable'} with ${coveragePercent}% category coverage`}
        >
          {pieSlices.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieSlices}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  startAngle={90}
                  endAngle={-270}
                  innerRadius={62}
                  outerRadius={96}
                  paddingAngle={2}
                  stroke="var(--surface)"
                  strokeWidth={2}
                  isAnimationActive={!prefersReducedMotion}
                  onMouseEnter={(entry) => setActiveKey(entry?.key || null)}
                  onMouseLeave={() => setActiveKey(null)}
                >
                  {pieSlices.map((slice) => (
                    <Cell
                      key={slice.key}
                      fill={slice.colorVar}
                      opacity={activeKey === null || activeKey === slice.key ? 1 : 0.4}
                      className="cursor-pointer transition-opacity duration-150 outline-none"
                    />
                  ))}
                </Pie>
                <RechartsTooltip
                  formatter={(value, name, props) => [
                    `${props?.payload?.score ?? 0}/100 (${value}% active share)`,
                    name,
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--foreground)',
                    borderRadius: '8px',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="w-44 h-44 rounded-full border-[14px] border-muted flex items-center justify-center" />
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            <span
              className="font-serif text-3xl font-bold tabular-nums leading-none"
              style={{ color: activeSlice?.colorVar || 'var(--foreground)' }}
            >
              {activeSlice
                ? `${activeSlice.score}`
                : cumulativeScore !== null
                ? `${cumulativeScore}`
                : '—'}
            </span>
            <span className="text-[11px] font-mono text-muted-foreground mt-1 max-w-[115px] truncate">
              {activeSlice
                ? `${activeSlice.name} (/100)`
                : cumulativeScore !== null
                ? `${coveragePercent}% coverage`
                : 'No data yet'}
            </span>
          </div>
        </div>

        {/* Interactive Category Legend + Drill-Down */}
        <div className="lg:col-span-7 divide-y divide-border border-t border-b border-border">
          {CATEGORY_META.map((meta) => {
            const entry = categories[meta.key] || { score: null, status: 'insufficient_data', contributingSources: [] };
            const isSufficient = entry.status === 'sufficient' && entry.score !== null;
            const configuredPct = Math.round((weights[meta.key] || 0) * 100);
            const normalizedPct =
              isSufficient && activeWeightSum > 0
                ? Math.round(((weights[meta.key] || 0) / activeWeightSum) * 100)
                : null;
            const isExpanded = expandedKey === meta.key;

            return (
              <div key={meta.key} className="py-3 first:pt-2.5 last:pb-2.5">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onMouseEnter={() => isSufficient && setActiveKey(meta.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  onFocus={() => isSufficient && setActiveKey(meta.key)}
                  onBlur={() => setActiveKey(null)}
                  onClick={() => setExpandedKey(isExpanded ? null : meta.key)}
                  className="w-full text-left flex items-center justify-between gap-3 py-1 px-2 -mx-2 rounded-md hover:bg-surface-secondary/60 transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{
                        backgroundColor: isSufficient ? meta.colorVar : 'var(--border)',
                      }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <span className="text-sm font-semibold text-foreground block truncate">
                        {meta.label}
                      </span>
                      <span className="text-[11px] font-mono text-muted-foreground block">
                        Weight: {configuredPct}%
                        {isSufficient && normalizedPct !== configuredPct
                          ? ` (${normalizedPct}% normalized)`
                          : ''}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {isSufficient ? (
                      <span
                        className="font-mono text-sm font-bold tabular-nums"
                        style={{ color: meta.colorVar }}
                      >
                        {entry.score}/100
                      </span>
                    ) : (
                      <span className="text-xs font-mono text-muted-foreground">
                        Insufficient data
                      </span>
                    )}
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-muted-foreground transition-transform duration-150 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                </button>

                {isExpanded && (
                  <div className="mt-2 ml-5 pl-3 border-l-2 border-border space-y-1.5 text-xs text-muted-foreground">
                    {isSufficient && (entry.contributingSources || []).length > 0 ? (
                      entry.contributingSources.map((src, idx) => (
                        <div key={idx} className="space-y-0.5">
                          <span className="font-semibold text-foreground block">{src.label}</span>
                          <span className="block leading-relaxed">{src.detail}</span>
                        </div>
                      ))
                    ) : (
                      <p className="flex items-start gap-1.5">
                        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          {meta.key === 'dev' && 'Connect GitHub to measure Development activity and repository breadth.'}
                          {meta.key === 'dsa' && 'Connect Codeforces or LeetCode to compute DSA metrics.'}
                          {meta.key === 'verified_work' && 'Complete a WorkMark challenge to generate Verified Work evidence.'}
                          {meta.key === 'ml_ai' && 'Complete an ML/AI-tagged WorkMark challenge or connect GitHub with ML/AI projects.'}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
};

export default CategoryScoreDonut;

