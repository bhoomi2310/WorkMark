import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  CheckCircle2,
  X,
  UserCheck,
  Calendar,
} from 'lucide-react';

export const CommandPalette = () => {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const getActiveRouteValue = (pathname) => {
    if (pathname === '/') return 'Home';
    if (pathname === '/tasks' || (pathname.startsWith('/tasks/') && !pathname.endsWith('/submit'))) {
      return 'Challenge Directory';
    }
    if (pathname === '/dashboard') return 'Student Dashboard';
    if (pathname === '/onboarding') return 'Skills & Profile';
    if (pathname === '/evaluator/tasks/new') return 'Create New Challenge';
    if (pathname.startsWith('/evaluator/')) return 'Evaluator Dashboard';
    if (pathname.startsWith('/admin')) return 'Admin Console';
    if (pathname.startsWith('/recruiter/')) return 'Talent Search';
    if (pathname.startsWith('/scheduling')) return 'Interviews & Invites';
    return 'Home';
  };

  const activeRouteValue = getActiveRouteValue(location.pathname);

  useEffect(() => {
    const down = (e) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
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
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/50 backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-surface border border-border shadow-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command key={location.pathname} defaultValue={activeRouteValue} className="w-full">
          <div className="flex items-center px-4 border-b border-border gap-2 focus-within:ring-2 focus-within:ring-inset focus-within:ring-accent-text">
            <Search className="w-4 h-4 text-muted-foreground shrink-0" aria-hidden="true" />
            <Command.Input
              autoFocus
              placeholder="Jump to a page or action…"
              aria-label="Search commands"
              className="w-full py-3.5 bg-transparent text-foreground placeholder:text-muted-foreground outline-none text-sm"
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close command palette"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <Command.List className="max-h-80 overflow-y-auto p-2 space-y-1 overscroll-contain">
            <Command.Empty className="py-6 text-center text-sm text-muted-foreground">
              No matching commands found.
            </Command.Empty>

            <Command.Group
              heading="Navigation"
              className="text-xs font-medium text-muted-foreground px-2 py-1.5"
            >
              <Command.Item
                value="Home"
                onSelect={() => runCommand(() => navigate('/'))}
                className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
              >
                <Home className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                <span>Home</span>
                {activeRouteValue === 'Home' && (
                  <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                )}
              </Command.Item>

              <Command.Item
                value="Challenge Directory"
                onSelect={() => runCommand(() => navigate('/tasks'))}
                className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
              >
                <Briefcase className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                <span>Challenge Directory</span>
                {activeRouteValue === 'Challenge Directory' && (
                  <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                )}
              </Command.Item>

              {user?.role === 'student' && (
                <>
                  <Command.Item
                    value="Student Dashboard"
                    onSelect={() => runCommand(() => navigate('/dashboard'))}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                    <span>Student Dashboard</span>
                    {activeRouteValue === 'Student Dashboard' && (
                      <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                    )}
                  </Command.Item>
                  <Command.Item
                    value="Skills & Profile"
                    onSelect={() => runCommand(() => navigate('/onboarding'))}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                    <span>Skills &amp; Profile</span>
                    {activeRouteValue === 'Skills & Profile' && (
                      <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                    )}
                  </Command.Item>
                </>
              )}

              {user?.role === 'evaluator' && (
                <>
                  <Command.Item
                    value="Evaluator Dashboard"
                    onSelect={() => runCommand(() => navigate('/evaluator/dashboard'))}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                    <span>Evaluator Dashboard</span>
                    {activeRouteValue === 'Evaluator Dashboard' && (
                      <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                    )}
                  </Command.Item>
                  <Command.Item
                    value="Create New Challenge"
                    onSelect={() => runCommand(() => navigate('/evaluator/tasks/new'))}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                    <span>Create New Challenge</span>
                    {activeRouteValue === 'Create New Challenge' && (
                      <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                    )}
                  </Command.Item>
                  <Command.Item
                    value="Talent Search"
                    onSelect={() => runCommand(() => navigate('/recruiter/search'))}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                    <span>Talent Search</span>
                    {activeRouteValue === 'Talent Search' && (
                      <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                    )}
                  </Command.Item>
                  <Command.Item
                    value="Interviews & Invites"
                    onSelect={() => runCommand(() => navigate('/scheduling'))}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                    <span>Interviews &amp; Invites</span>
                    {activeRouteValue === 'Interviews & Invites' && (
                      <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                    )}
                  </Command.Item>
                </>
              )}

              {user?.role === 'admin' && (
                <>
                  <Command.Item
                    value="Admin Console"
                    onSelect={() => runCommand(() => navigate('/admin/dashboard'))}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
                  >
                    <LayoutDashboard className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                    <span>Admin Console</span>
                    {activeRouteValue === 'Admin Console' && (
                      <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                    )}
                  </Command.Item>
                  <Command.Item
                    value="Talent Search"
                    onSelect={() => runCommand(() => navigate('/recruiter/search'))}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                    <span>Talent Search</span>
                    {activeRouteValue === 'Talent Search' && (
                      <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                    )}
                  </Command.Item>
                  <Command.Item
                    value="Interviews & Invites"
                    onSelect={() => runCommand(() => navigate('/scheduling'))}
                    className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
                  >
                    <Calendar className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                    <span>Interviews &amp; Invites</span>
                    {activeRouteValue === 'Interviews & Invites' && (
                      <span className="ml-auto text-[11px] font-mono text-accent-text">Current</span>
                    )}
                  </Command.Item>
                </>
              )}
            </Command.Group>

            <Command.Group
              heading="Preferences"
              className="text-xs font-medium text-muted-foreground px-2 py-1.5"
            >
              <Command.Item
                onSelect={() => runCommand(toggleTheme)}
                className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-foreground aria-selected:bg-surface-secondary cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-[#FBBF24] shrink-0" aria-hidden="true" />
                ) : (
                  <Moon className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                )}
                <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'} Theme</span>
              </Command.Item>

              {user && (
                <Command.Item
                  onSelect={() =>
                    runCommand(() => {
                      logout();
                      navigate('/');
                    })
                  }
                  className="flex items-center gap-3 min-h-[44px] px-3 rounded-lg text-sm text-[#B42318] dark:text-[#F87171] aria-selected:bg-[#B42318]/10 cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Sign out</span>
                </Command.Item>
              )}
            </Command.Group>
          </Command.List>

          <div className="px-4 py-2.5 border-t border-border bg-surface-secondary flex items-center justify-between text-xs text-muted-foreground font-mono">
            <span>↑ ↓ to navigate · Enter to open · Esc to close</span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-verified" aria-hidden="true" /> WorkMark
            </span>
          </div>
        </Command>
      </div>
    </div>
  );
};
