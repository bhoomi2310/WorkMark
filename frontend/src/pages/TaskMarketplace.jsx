import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { taskService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import {
  Search,
  ArrowRight,
  Bookmark,
  Code,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import { toast } from 'sonner';

const SKILL_FILTERS = [
  'All',
  'HTML',
  'CSS',
  'JavaScript',
  'React',
  'Node.js',
  'TypeScript',
  'Python',
  'System Design',
  'Debugging',
  'Agentic AI',
  'Machine Learning',
  'LLM',
  'Go',
  'Redis',
  'Docker',
];

const TaskMarketplace = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [skill, setSkill] = useState('');
  const [savedTasks, setSavedTasks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('workmark_saved_tasks') || localStorage.getItem('skillguard_saved_tasks') || '[]');
    } catch {
      return [];
    }
  });
  const [viewSavedOnly, setViewSavedOnly] = useState(false);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const params = {};
      if (difficulty) params.difficulty = difficulty;
      if (skill) params.skill = skill;
      const data = await taskService.getTasks(params);
      if (!Array.isArray(data)) throw new Error('Unexpected challenge directory response.');
      setTasks(data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load challenge directory';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [difficulty, skill]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const toggleSaveTask = (taskId) => {
    let updated;
    if (savedTasks.includes(taskId)) {
      updated = savedTasks.filter((id) => id !== taskId);
      toast.info('Removed from saved challenges');
    } else {
      updated = [...savedTasks, taskId];
      toast.success('Challenge saved');
    }
    setSavedTasks(updated);
    localStorage.setItem('workmark_saved_tasks', JSON.stringify(updated));
  };

  const clearFilters = () => {
    setSearch('');
    setDifficulty('');
    setSkill('');
    setViewSavedOnly(false);
  };

  const filteredTasks = tasks.filter((t) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      (t.requiredSkills || []).some((s) => s.toLowerCase().includes(q));
    const matchesSaved = !viewSavedOnly || savedTasks.includes(t._id);
    return matchesSearch && matchesSaved;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-border">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-foreground">
            Challenge Directory
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Solve production-grade engineering specifications and earn evidence-backed skill scores.
          </p>
        </div>
        <span className="text-xs font-mono text-muted-foreground tabular-nums">
          {filteredTasks.length} {filteredTasks.length === 1 ? 'challenge' : 'challenges'} shown
        </span>
      </div>

      {/* Search & Filter Toolbar */}
      <Card className="p-4 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search challenges by title, description, or skill"
              placeholder="Search by title, stack, or requirement…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-lg bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
            />
          </div>

          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="min-h-[44px] px-3.5 py-2 rounded-lg bg-surface-secondary border border-border text-sm text-foreground font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text cursor-pointer"
          >
            <option value="">All difficulties</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          <button
            type="button"
            aria-pressed={viewSavedOnly}
            onClick={() => setViewSavedOnly((prev) => !prev)}
            className={`min-h-[44px] px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 border transition-colors duration-150 cursor-pointer ${
              viewSavedOnly
                ? 'bg-accent text-accent-foreground border-accent'
                : 'bg-surface-secondary text-foreground border-border hover:border-foreground/30'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${viewSavedOnly ? 'fill-current' : ''}`} aria-hidden="true" />
            <span className="tabular-nums">Saved ({savedTasks.length})</span>
          </button>
        </div>

        {/* Skill pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1" role="group" aria-label="Filter by technology">
          {SKILL_FILTERS.map((s) => {
            const isSelected = (s === 'All' && !skill) || skill === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSkill(s === 'All' ? '' : s)}
                className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-mono border transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-accent-muted text-accent-text border-accent/40 font-semibold'
                    : 'bg-surface-secondary text-muted-foreground border-border hover:text-foreground'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </Card>

      {/* States: Error / Loading / Empty / Results */}
      {error ? (
        <Card className="p-8 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-[#B42318] dark:text-[#F87171] mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-bold font-display text-foreground">Unable to load challenges</h2>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button variant="outline" size="sm" onClick={fetchTasks}>
            Retry
          </Button>
        </Card>
      ) : loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" aria-busy="true">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-xl bg-surface border border-border p-6 animate-pulse space-y-4">
              <div className="h-4 w-24 bg-muted rounded" />
              <div className="h-6 w-3/4 bg-muted rounded" />
              <div className="h-14 w-full bg-muted rounded" />
              <div className="h-8 w-1/2 bg-muted rounded" />
            </div>
          ))}
        </div>
      ) : filteredTasks.length === 0 ? (
        <Card className="py-16 text-center space-y-3">
          <Code className="w-10 h-10 text-muted-foreground mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-bold font-display text-foreground">No matching challenges</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            No active challenges matched your current filters. Clear filters to view the full directory.
          </p>
          <div className="pt-2">
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Clear all filters
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTasks.map((task) => {
            const isSaved = savedTasks.includes(task._id);
            const providerName =
              task.providerId?.profile?.company || task.providerId?.name || 'WorkMark Partner';

            return (
              <Card key={task._id} interactive className="h-full flex flex-col justify-between p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-muted-foreground truncate">
                      {providerName}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleSaveTask(task._id)}
                      aria-label={isSaved ? `Remove ${task.title} from saved` : `Save ${task.title}`}
                      aria-pressed={isSaved}
                      className="min-h-[44px] min-w-[44px] -mr-2 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-accent-text hover:bg-surface-secondary transition-colors duration-150 cursor-pointer"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${isSaved ? 'fill-current text-accent-text' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <h2 className="font-bold font-display text-xl text-foreground leading-snug line-clamp-2">
                      <Link
                        to={`/tasks/${task._id}`}
                        className="hover:text-accent-text transition-colors duration-150 focus-visible:outline-none focus-visible:underline"
                      >
                        {task.title}
                      </Link>
                    </h2>
                    <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed">
                      {task.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(task.requiredSkills || []).map((sk, idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded bg-surface-secondary border border-border text-xs font-mono text-foreground"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 mt-5 border-t border-border flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge difficulty={task.difficulty}>{task.difficulty}</Badge>
                    <span className="text-xs font-mono text-muted-foreground inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" aria-hidden="true" />
                      {new Date(task.deadline).toLocaleDateString()}
                    </span>
                  </div>
                  <Link
                    to={`/tasks/${task._id}`}
                    className="inline-flex items-center gap-1 min-h-[44px] px-2 text-xs font-semibold text-accent-text hover:underline"
                  >
                    <span>Inspect</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TaskMarketplace;
