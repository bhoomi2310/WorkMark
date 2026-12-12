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
import { ChartDrawIn, ScoreCountUp } from './MotionPrimitives';
import { ChevronDown, Info } from 'lucide-react';

const CATEGORY_META = [
  { key: 'verified_work', label: 'Verified Work', colorVar: 'var(--dim-4)' },
  { key: 'dev', label: 'Development', colorVar: 'var(--dim-1)' },
  { key: 'dsa', label: 'DSA', colorVar: 'var(--dim-2)' },
  { key: 'ml_ai', label: 'ML / AI', colorVar: 'var(--dim-5)' },
];

export const CategoryScoreDonut = ({
  categoryScore,
  categoryMeta = CATEGORY_META,
  preview = false,
  title = 'Cumulative Category Profile',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [activeKey, setActiveKey] = useState(null);
  const [expandedKey, setExpandedKey] = useState(null);

  const Frame = preview ? 'div' : Card;
  const Heading = preview ? 'h3' : 'h2';
  const categories = categoryScore?.categories || {};
  const cumulativeScore = categoryScore?.cumulativeScore ?? null;
  const pieSlices = categoryMeta
    .filter(({ key }) => categories[key]?.status === 'sufficient')
    .map(({ key, label, colorVar }) => ({
      key,
      name: label,
      colorVar,
      value: 1,
      score: categories[key].score,
    }));

  const activeSlice = pieSlices.find((s) => s.key === activeKey);

  return (
    <Frame className={preview ? "p-4 sm:p-5 space-y-3" : "p-6 space-y-5"}>
      <Heading className="text-lg font-bold font-display text-foreground pb-4 border-b border-border">
        {title}
      </Heading>

      <div className={preview ? "space-y-3" : "grid grid-cols-1 xl:grid-cols-12 gap-6 items-center"}>
        {/* Donut Chart */}
        <ChartDrawIn
          className={`xl:col-span-5 relative w-full max-w-[260px] mx-auto ${preview ? "h-36" : "h-[230px]"}`}
        >
          {({ isInView }) => (
            <div
              className="relative h-full w-full"
              role="img"
              aria-label={`Cumulative score ${cumulativeScore ?? 'unavailable'}`}
            >
              {pieSlices.length > 0 && isInView ? (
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
                      innerRadius="58%"
                      outerRadius="90%"
                      paddingAngle={2}
                      stroke="var(--surface)"
                      strokeWidth={2}
                      isAnimationActive={!prefersReducedMotion}
                      onMouseEnter={preview ? undefined : (entry) => setActiveKey(entry?.key || null)}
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
                      formatter={(_, name, props) => [
                        `${props.payload?.score ?? 0}/100`,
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
                  {activeSlice ? (
                    `${activeSlice.score}`
                  ) : cumulativeScore !== null ? (
                    <ScoreCountUp value={cumulativeScore} />
                  ) : (
                    '—'
                  )}
                </span>
                <span className="text-[11px] font-mono text-muted-foreground mt-1 max-w-[115px] text-balance">
                  {activeSlice
                    ? `${activeSlice.name} (/100)`
                    : cumulativeScore !== null
                    ? (preview ? 'out of 100' : 'Overall score / 100')
                    : 'No data yet'}
                </span>
              </div>
            </div>
          )}
        </ChartDrawIn>

        {/* Interactive Category Legend + Drill-Down */}
        <div className="xl:col-span-7 divide-y divide-border border-t border-b border-border">
          {categoryMeta.map((meta) => {
            const entry = categories[meta.key] || { score: null, status: 'insufficient_data', contributingSources: [] };
            const isSufficient = entry.status === 'sufficient' && entry.score !== null;
            const isExpanded = expandedKey === meta.key;
            if (preview) {
              return (
                <div key={meta.key} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span className="flex items-center gap-2.5">
                    <span className="size-3 rounded-sm shrink-0" style={{ backgroundColor: meta.colorVar }} aria-hidden="true" />
                    {meta.label}
                  </span>
                  <span className="font-mono tabular-nums">
                    <ScoreCountUp value={entry.score} suffix="/100" />
                  </span>
                </div>
              );
            }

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
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {isSufficient ? (
                      <span
                        className="font-mono text-sm font-bold tabular-nums"
                        style={{ color: meta.colorVar }}
                      >
                        <ScoreCountUp value={entry.score} suffix="/100" />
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
                          <span className="font-semibold text-foreground block">{src.label.replace(/, best-effort(?=\)$)/, '')}</span>
                          <span className="block leading-relaxed">{src.detail.replace(/ \(\d+(?:\.\d+)?% normalized DSA weight\)$/, '')}</span>
                        </div>
                      ))
                    ) : (
                      <p className="flex items-start gap-1.5">
                        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          {meta.key === 'dev' && 'Connect GitHub to measure Development activity and repository breadth.'}
                          {meta.key === 'dsa' && 'Connect Codeforces, LeetCode, CodeChef, GeeksforGeeks, or HackerRank to compute DSA metrics.'}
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

    </Frame>
  );
};

export default CategoryScoreDonut;
