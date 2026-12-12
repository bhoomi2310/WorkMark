import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { recruiterService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { AnimatedProgressBar, HeadlineWipe, ScoreCountUp } from '../components/MotionPrimitives';
import { getScoreBand } from '../lib/scoreBands';
import {
  Search,
  Users,
  ExternalLink,
  CheckSquare,
  Square,
  X,
  ArrowUpDown,
  FileSpreadsheet,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';

const RecruiterSearch = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [skills, setSkills] = useState('');
  const [minScore, setMinScore] = useState('0');
  const [institution, setInstitution] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedForCompare, setSelectedForCompare] = useState([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [shortlist, setShortlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('workmark_shortlist') || localStorage.getItem('skillguard_shortlist') || '[]');
    } catch {
      return [];
    }
  });

  const fetchCandidates = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};
      if (skills.trim()) params.skills = skills.trim();
      if (minScore && minScore !== '0') params.minScore = minScore;
      if (institution.trim()) params.institution = institution.trim();
      const data = await recruiterService.searchStudents(params);
      setStudents(Array.isArray(data) ? data : []);
    } catch {
      toast.error('Failed to load candidate profiles');
    } finally {
      setLoading(false);
    }
  }, [skills, minScore, institution]);

  useEffect(() => {
    fetchCandidates();
  }, [fetchCandidates]);

  useEffect(() => {
    if (!compareModalOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setCompareModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [compareModalOpen]);

  const toggleSelectForCompare = (student) => {
    if (selectedForCompare.some((s) => s._id === student._id)) {
      setSelectedForCompare((prev) => prev.filter((s) => s._id !== student._id));
    } else if (selectedForCompare.length >= 2) {
      toast.info('Comparison is limited to 2 candidates');
      setSelectedForCompare([selectedForCompare[1], student]);
    } else {
      setSelectedForCompare((prev) => [...prev, student]);
    }
  };

  const toggleShortlist = (student) => {
    let updated;
    if (shortlist.some((s) => s._id === student._id)) {
      updated = shortlist.filter((s) => s._id !== student._id);
      toast.info('Removed from shortlist');
    } else {
      updated = [
        ...shortlist,
        {
          _id: student._id,
          name: student.name,
          email: student.email,
          skills: student.verifiedSkills,
        },
      ];
      toast.success('Added to shortlist');
    }
    setShortlist(updated);
    localStorage.setItem('workmark_shortlist', JSON.stringify(updated));
  };

  const exportShortlistCsv = () => {
    if (shortlist.length === 0) {
      toast.error('Shortlist is empty');
      return;
    }
    const headers = 'ID,Name,Email,Verified Skills\n';
    const rows = shortlist
      .map((s) => {
        const skillsStr = (s.skills || [])
          .map((vs) => `${vs.skill}(${vs.score})`)
          .join('; ');
        return `"${s._id}","${s.name}","${s.email}","${skillsStr}"`;
      })
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `WorkMark-Shortlist-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
    toast.success('Shortlist exported as CSV');
  };

  const filteredStudents = students.filter((s) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      (s.profile?.institution || '').toLowerCase().includes(q)
    );
  });

  const computeAvg = (verifiedSkills = []) => {
    if (!verifiedSkills.length) return null;
    return Math.round(
      verifiedSkills.reduce((a, b) => a + b.score, 0) / verifiedSkills.length
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-foreground">
            Verified Talent Search
          </h1>
          <p className="text-sm text-muted-foreground">
            Filter candidates by verified skills and rubric scores, compare side-by-side, and export shortlists.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {selectedForCompare.length === 2 && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setCompareModalOpen(true)}
              icon={<ArrowUpDown className="w-3.5 h-3.5" />}
            >
              Compare (2)
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={exportShortlistCsv}
            icon={<FileSpreadsheet className="w-3.5 h-3.5" />}
          >
            Export CSV ({shortlist.length})
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search
              className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter by student name, email, or institution"
              placeholder="Search name, email, or institution…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
            />
          </div>

          <input
            type="text"
            aria-label="Filter by skills (comma-separated)"
            placeholder="Skills (e.g. TypeScript, Go)…"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
          />

          <input
            type="text"
            aria-label="Filter by university or institution"
            placeholder="Institution…"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
          />

          <select
            aria-label="Minimum verified score"
            value={minScore}
            onChange={(e) => setMinScore(e.target.value)}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-surface-secondary border border-border text-sm text-foreground font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text cursor-pointer"
          >
            <option value="0">Score: Any</option>
            <option value="65">Score: 65+ (Proficient)</option>
            <option value="75">Score: 75+</option>
            <option value="85">Score: 85+ (Distinction)</option>
            <option value="90">Score: 90+</option>
          </select>
        </div>
      </Card>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-xl bg-surface border border-border p-6 animate-pulse space-y-4">
              <div className="h-5 w-40 bg-muted rounded" />
              <div className="h-12 w-full bg-muted rounded" />
              <div className="h-10 w-full bg-muted rounded" />
            </div>
          ))}
        </div>
      ) : filteredStudents.length === 0 ? (
        <Card className="p-14 text-center space-y-3">
          <Users className="w-10 h-10 text-muted-foreground mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-bold font-display text-foreground">No matching candidates</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Try lowering the minimum score threshold or clearing skill and institution filters.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredStudents.map((candidate) => {
            const isCompared = selectedForCompare.some((s) => s._id === candidate._id);
            const isShortlisted = shortlist.some((s) => s._id === candidate._id);
            const verifiedSkills = candidate.verifiedSkills || [];
            const avgCandidateScore = computeAvg(verifiedSkills);
            const band = getScoreBand(avgCandidateScore);

            return (
              <Card key={candidate._id} className="p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-bold font-display text-lg text-foreground truncate">
                        {candidate.name}
                      </h2>
                      <p className="text-xs font-mono text-muted-foreground truncate">
                        {candidate.profile?.institution || 'Independent candidate'}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      {avgCandidateScore !== null ? (
                        <>
                          <span className={`text-2xl font-bold font-mono tabular-nums ${band.textClass}`}>
                            <ScoreCountUp value={avgCandidateScore} />
                          </span>
                          <span className="text-xs font-mono text-muted-foreground">/100</span>
                        </>
                      ) : (
                        <Badge variant="default">Unverified</Badge>
                      )}
                    </div>
                  </div>

                  {verifiedSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {verifiedSkills.slice(0, 4).map((vs, idx) => {
                        const vsBand = getScoreBand(vs.score);
                        return (
                          <Badge key={idx} variant={vsBand.badgeVariant}>
                            <span>{vs.skill}</span>
                            <span className="font-mono tabular-nums font-bold">{vs.score}</span>
                          </Badge>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">No verified skills recorded yet.</p>
                  )}

                  {candidate.categoryScore && (
                    <div className="p-2.5 rounded-lg bg-surface-secondary border border-border space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-mono">
                        <span className="text-muted-foreground">Cumulative profile</span>
                        <span className="font-bold text-foreground tabular-nums">
                          {candidate.categoryScore.cumulativeScore !== null ? (
                            <ScoreCountUp value={candidate.categoryScore.cumulativeScore} suffix="/100" />
                          ) : (
                            'Insufficient data'
                          )}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-[10px] font-mono">
                        {[
                          { k: 'dev', label: 'Dev' },
                          { k: 'dsa', label: 'DSA' },
                          { k: 'verified_work', label: 'Work' },
                          { k: 'ml_ai', label: 'AI/ML' },
                        ].map(({ k, label }) => {
                          const cat = candidate.categoryScore.categories?.[k];
                          const val = cat?.status === 'sufficient' ? cat.score : null;
                          return (
                            <div key={k} className="rounded bg-surface px-1.5 py-1 text-center border border-border/60">
                              <span className="text-muted-foreground block">{label}</span>
                              <span className="font-bold text-foreground tabular-nums">
                                {val !== null ? <ScoreCountUp value={val} /> : '—'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {candidate.profile?.bio && (
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {candidate.profile.bio}
                    </p>
                  )}
                </div>

                <div className="pt-4 border-t border-border space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      aria-pressed={isCompared}
                      onClick={() => toggleSelectForCompare(candidate)}
                      className={`min-h-[36px] inline-flex items-center gap-1.5 font-mono cursor-pointer ${
                        isCompared ? 'text-accent-text font-semibold' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {isCompared ? (
                        <CheckSquare className="w-4 h-4 text-accent-text" aria-hidden="true" />
                      ) : (
                        <Square className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>{isCompared ? 'Selected' : 'Compare'}</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={isShortlisted}
                      onClick={() => toggleShortlist(candidate)}
                      className={`min-h-[36px] inline-flex items-center gap-1 font-mono cursor-pointer ${
                        isShortlisted ? 'text-verified font-semibold' : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${isShortlisted ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
                    </button>
                  </div>

                  <Link to={`/recruiter/student/${candidate._id}`} className="block">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      icon={<ExternalLink className="w-3.5 h-3.5" />}
                    >
                      Inspect audit profile
                    </Button>
                  </Link>

                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareModalOpen && selectedForCompare.length === 2 && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Candidate comparison"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setCompareModalOpen(false)}
        >
          <Card
            className="w-full max-w-4xl p-6 sm:p-8 space-y-6 bg-surface border border-border shadow-elevated max-h-[90vh] overflow-y-auto overscroll-contain"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <h2 className="text-2xl font-bold font-display text-foreground">
                Side-by-side comparison
              </h2>
              <button
                type="button"
                aria-label="Close comparison"
                onClick={() => setCompareModalOpen(false)}
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface-secondary cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {selectedForCompare.map((c, colIdx) => {
                const other = selectedForCompare[colIdx === 0 ? 1 : 0];
                const cSkills = c.verifiedSkills || [];
                const avg = computeAvg(cSkills);
                const band = getScoreBand(avg);
                const cats = c.categoryScore?.categories || {};
                const otherCats = other?.categoryScore?.categories || {};
                const cumScore = c.categoryScore?.cumulativeScore ?? null;
                const compareCategories = [
                  { key: 'verified_work', label: 'Verified Work', color: 'var(--dim-4)' },
                  { key: 'dsa', label: 'DSA', color: 'var(--dim-2)' },
                  { key: 'dev', label: 'Dev', color: 'var(--dim-1)' },
                  { key: 'ml_ai', label: 'AI / ML', color: 'var(--dim-5)' },
                ];

                return (
                  <div
                    key={c._id}
                    className="p-5 rounded-xl bg-surface-secondary border border-border space-y-5"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="min-w-0">
                        <h3 className="font-bold font-display text-lg text-foreground truncate">{c.name}</h3>
                        <p className="text-xs font-mono text-muted-foreground truncate">
                          {c.profile?.institution || 'Candidate'}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-mono text-muted-foreground block">
                          Skill avg
                        </span>
                        <span className={`text-2xl font-bold font-mono tabular-nums ${band.textClass}`}>
                          {avg !== null ? <ScoreCountUp value={avg} suffix="/100" /> : '—'}
                        </span>
                      </div>
                    </div>

                    {/* Multi-Platform Category & Cumulative Score Breakdown */}
                    <div className="p-3.5 rounded-lg bg-surface border border-border space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/70">
                        <span className="text-xs font-semibold text-foreground">
                          Profile category scores
                        </span>
                        <span className="text-xs font-mono font-bold tabular-nums text-accent-text">
                          {cumScore !== null
                            ? <>Cumulative <ScoreCountUp value={cumScore} suffix="/100" /></>
                            : 'Cumulative: —'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        {compareCategories.map((item, catIdx) => {
                          const entry = cats[item.key];
                          const otherEntry = otherCats[item.key];
                          const hasVal = entry?.status === 'sufficient' && entry?.score !== null && entry?.score !== undefined;
                          const otherVal = otherEntry?.status === 'sufficient' && otherEntry?.score !== null ? otherEntry.score : null;
                          const isHigher = hasVal && otherVal !== null && entry.score > otherVal;

                          return (
                            <div
                              key={item.key}
                              className={`p-2.5 rounded-md border space-y-1.5 ${
                                isHigher
                                  ? 'bg-verified-bg/35 border-verified/30'
                                  : 'bg-surface-secondary/70 border-border/70'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[11px] font-mono">
                                <span className="text-muted-foreground truncate">{item.label}</span>
                                <span className={`font-bold tabular-nums ${hasVal ? 'text-foreground' : 'text-muted-foreground'}`}>
                                  {hasVal ? <ScoreCountUp value={entry.score} suffix="/100" /> : '—'}
                                </span>
                              </div>
                              <AnimatedProgressBar
                                value={hasVal ? entry.score : 0}
                                color={hasVal ? item.color : 'var(--border)'}
                                delay={catIdx * 0.05}
                                className="h-1.5 w-full rounded-full overflow-hidden"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-muted-foreground block">
                        Verified skills
                      </span>
                      {cSkills.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No verified skills yet.</p>
                      ) : (
                        cSkills.map((vs, idx) => (
                          <div key={idx} className="flex justify-between text-xs font-mono">
                            <span className="text-foreground">{vs.skill}</span>
                            <span className="text-accent-text font-bold tabular-nums">
                              <ScoreCountUp value={vs.score} suffix="%" />
                            </span>
                          </div>
                        ))
                      )}
                    </div>

                    <Link to={`/recruiter/student/${c._id}`} className="block">
                      <Button variant="outline" size="sm" className="w-full">
                        Inspect evidence
                      </Button>
                    </Link>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-4 border-t border-border">
              <Button variant="secondary" onClick={() => setCompareModalOpen(false)}>
                Close comparison
              </Button>
            </div>
          </Card>
        </div>
      )}


    </div>
  );
};

export default RecruiterSearch;
