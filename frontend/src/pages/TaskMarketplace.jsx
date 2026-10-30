import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { taskService } from '../services/api';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { 
  Search, 
  Filter, 
  ArrowRight, 
  Bookmark, 
  Briefcase, 
  Clock, 
  Layers, 
  CheckCircle2, 
  Sparkles,
  Code
} from 'lucide-react';
import { toast } from 'sonner';

const TaskMarketplace = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [skill, setSkill] = useState('');
  const [savedTasks, setSavedTasks] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('skillguard_saved_tasks') || '[]');
    } catch {
      return [];
    }
  });
  const [viewSavedOnly, setViewSavedOnly] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, [difficulty, skill]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const params = {};
      if (difficulty) params.difficulty = difficulty;
      if (skill) params.skill = skill;
      const data = await taskService.getTasks(params);
      setTasks(data);
    } catch (error) {
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const toggleSaveTask = (taskId, e) => {
    e.preventDefault();
    e.stopPropagation();
    let updated;
    if (savedTasks.includes(taskId)) {
      updated = savedTasks.filter(id => id !== taskId);
      toast.info('Task removed from saved');
    } else {
      updated = [...savedTasks, taskId];
      toast.success('Task saved to bookmarks!');
    }
    setSavedTasks(updated);
    localStorage.setItem('skillguard_saved_tasks', JSON.stringify(updated));
  };

  // Client-side search and saved filtering
  const filteredTasks = tasks.filter((t) => {
    const matchesSearch = 
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.requiredSkills.some(s => s.toLowerCase().includes(search.toLowerCase()));

    const matchesSaved = !viewSavedOnly || savedTasks.includes(t._id);
    return matchesSearch && matchesSaved;
  });

  const allSkills = ['All', 'React', 'Node.js', 'TypeScript', 'Python', 'Go', 'Redis', 'Docker'];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-secondary border border-border text-xs font-mono text-muted-foreground">
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span>Active Micro-Tasks</span>
        </div>
        <h1 className="text-3xl sm:text-5xl font-bold font-display tracking-tight text-foreground">
          Task Marketplace
        </h1>
        <p className="text-muted-foreground text-sm sm:text-base max-w-2xl">
          Complete real-world engineering issues designed by tech companies. Submit working code and earn deterministic verified skill scores.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-surface border border-border space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search tasks by title, description, or stack..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            />
          </div>

          {/* Difficulty Dropdown */}
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="px-3 py-2.5 rounded-xl bg-surface-secondary border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent font-mono"
          >
            <option value="">Difficulty: All</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>

          {/* Saved toggle */}
          <button
            onClick={() => setViewSavedOnly(!viewSavedOnly)}
            className={`px-4 py-2.5 rounded-xl text-xs font-mono font-medium flex items-center gap-2 border transition-all ${
              viewSavedOnly 
                ? 'bg-accent text-accent-foreground border-accent' 
                : 'bg-surface-secondary text-muted-foreground border-border hover:text-foreground'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${viewSavedOnly ? 'fill-current' : ''}`} />
            <span>Saved ({savedTasks.length})</span>
          </button>
        </div>

        {/* Skill tags pill filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar">
          {allSkills.map((s) => {
            const isSelected = (s === 'All' && !skill) || skill === s;
            return (
              <button
                key={s}
                onClick={() => setSkill(s === 'All' ? '' : s)}
                className={`px-3 py-1 rounded-lg text-xs font-mono whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-accent/15 text-accent border border-accent/40 font-semibold'
                    : 'bg-surface-secondary text-muted-foreground border border-border/80 hover:text-foreground'
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>
      </div>

      {/* Task Grid with Layout Animations */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-surface border border-border p-6 animate-pulse space-y-4">
              <div className="h-4 w-20 bg-muted rounded" />
              <div className="h-6 w-3/4 bg-muted rounded" />
              <div className="h-12 w-full bg-muted rounded" />
              <div className="h-8 w-1/2 bg-muted rounded mt-4" />
            </div>
          ))}
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="py-20 text-center space-y-3 rounded-2xl bg-surface border border-border">
          <Code className="w-10 h-10 text-muted-foreground mx-auto" />
          <h3 className="text-lg font-bold font-display text-foreground">No matching tasks found</h3>
          <p className="text-xs text-muted-foreground">Try clearing filters or checking back as new tasks are posted.</p>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredTasks.map((task) => {
              const isSaved = savedTasks.includes(task._id);
              const providerName = task.providerId?.profile?.company || task.providerId?.name || 'SkillGuard Partner';

              return (
                <motion.div
                  key={task._id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                >
                  <Link to={`/tasks/${task._id}`}>
                    <Card spotlight={true} className="h-full flex flex-col justify-between p-6 hover:border-accent/50 group">
                      
                      <div className="space-y-4">
                        {/* Top row */}
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono text-muted-foreground">
                            {providerName}
                          </span>
                          <button
                            onClick={(e) => toggleSaveTask(task._id, e)}
                            className="p-1 rounded-md text-muted-foreground hover:text-accent transition-colors"
                          >
                            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-accent text-accent' : ''}`} />
                          </button>
                        </div>

                        {/* Title & Description */}
                        <div>
                          <h3 className="font-bold font-display text-xl text-foreground group-hover:text-accent transition-colors line-clamp-2">
                            {task.title}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-2 line-clamp-3 leading-relaxed">
                            {task.description}
                          </p>
                        </div>

                        {/* Skill Badges */}
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {task.requiredSkills?.map((sk, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded-md bg-surface-secondary border border-border text-[11px] font-mono text-foreground"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div className="pt-6 border-t border-border/80 flex items-center justify-between mt-4">
                        <Badge difficulty={task.difficulty}>
                          {task.difficulty}
                        </Badge>
                        <span className="text-xs font-mono text-muted-foreground flex items-center gap-1 group-hover:text-accent group-hover:translate-x-0.5 transition-all">
                          <span>View Task</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </span>
                      </div>

                    </Card>
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

    </div>
  );
};

export default TaskMarketplace;
