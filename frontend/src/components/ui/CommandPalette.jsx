import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { 
  Search, 
  Home, 
  Briefcase, 
  LayoutDashboard, 
  Users, 
  Moon, 
  Sun, 
  LogOut, 
  PlusCircle, 
  Code 
} from 'lucide-react';

export const CommandPalette = () => {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    const down = (e) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const runCommand = (command) => {
    setOpen(false);
    command();
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div 
        className="w-full max-w-xl rounded-2xl bg-surface border border-border shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command className="w-full">
          <div className="flex items-center px-4 border-b border-border">
            <Search className="w-4 h-4 text-muted-foreground mr-3" />
            <Command.Input
              autoFocus
              placeholder="Type a command or search..."
              className="w-full py-4 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-sm font-sans"
            />
            <kbd className="text-[10px] font-mono bg-surface-secondary px-2 py-0.5 rounded text-muted-foreground border border-border">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2 space-y-1">
            <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
              No results found.
            </Command.Empty>

            <Command.Group heading="Navigation" className="text-xs font-mono text-muted-foreground px-2 py-1.5 uppercase tracking-wider">
              <Command.Item
                onSelect={() => runCommand(() => navigate('/'))}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-foreground hover:bg-surface-secondary cursor-pointer"
              >
                <Home className="w-4 h-4 text-accent" />
                <span>Home Page</span>
              </Command.Item>

              <Command.Item
                onSelect={() => runCommand(() => navigate('/tasks'))}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-foreground hover:bg-surface-secondary cursor-pointer"
              >
                <Briefcase className="w-4 h-4 text-accent" />
                <span>Task Marketplace</span>
              </Command.Item>

              {user?.role === 'student' && (
                <Command.Item
                  onSelect={() => runCommand(() => navigate('/dashboard'))}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-foreground hover:bg-surface-secondary cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4 text-accent" />
                  <span>Student Dashboard</span>
                </Command.Item>
              )}

              {user?.role === 'evaluator' && (
                <>
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/evaluator/dashboard'))}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-foreground hover:bg-surface-secondary cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 text-accent" />
                    <span>Evaluator Dashboard</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/evaluator/tasks/new'))}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-foreground hover:bg-surface-secondary cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4 text-accent" />
                    <span>Create New Task</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/recruiter/search'))}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-foreground hover:bg-surface-secondary cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-accent" />
                    <span>Talent Search</span>
                  </Command.Item>
                </>
              )}

              {user?.role === 'admin' && (
                <>
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/admin/dashboard'))}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-foreground hover:bg-surface-secondary cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 text-accent" />
                    <span>Admin Panel</span>
                  </Command.Item>
                  <Command.Item
                    onSelect={() => runCommand(() => navigate('/recruiter/search'))}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-foreground hover:bg-surface-secondary cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-accent" />
                    <span>Talent Search</span>
                  </Command.Item>
                </>
              )}
            </Command.Group>

            <Command.Group heading="Preferences & Actions" className="text-xs font-mono text-muted-foreground px-2 py-1.5 uppercase tracking-wider">
              <Command.Item
                onSelect={() => runCommand(toggleTheme)}
                className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-foreground hover:bg-surface-secondary cursor-pointer"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-blue-400" />}
                <span>Toggle Theme ({theme === 'dark' ? 'Light Mode' : 'Dark Mode'})</span>
              </Command.Item>

              {user && (
                <Command.Item
                  onSelect={() => runCommand(() => { logout(); navigate('/'); })}
                  className="flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-destructive hover:bg-destructive/10 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Log Out</span>
                </Command.Item>
              )}
            </Command.Group>
          </Command.List>

          <div className="p-3 border-t border-border bg-surface-secondary/50 flex items-center justify-between text-xs text-muted-foreground font-mono">
            <span>Navigation: ↑ ↓ Enter</span>
            <span className="flex items-center gap-1.5">
              <Code className="w-3.5 h-3.5 text-accent" /> SkillGuard v2.0
            </span>
          </div>
        </Command>
      </div>
      <div 
        className="fixed inset-0 -z-10" 
        onClick={() => setOpen(false)}
      />
    </div>
  );
};

