import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Logo from './Logo';
import { Button } from './ui/Button';
import {
  Sun,
  Moon,
  Search,
  Menu,
  X,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  PlusCircle,
  UserCheck,
  Briefcase,
  Users,
} from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!accountMenuOpen) return undefined;
    const handleClickOutside = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setAccountMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [accountMenuOpen]);

  const handleLogout = () => {
    logout();
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    navigate('/');
  };

  // Links shown in the Account Menu dropdown and mobile drawer (top bar stays clean with Cmd+K search)
  const getAccountLinks = () => {
    if (!user) return [{ to: '/tasks', label: 'Challenges', Icon: Briefcase }];
    if (user.role === 'student') {
      return [
        { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
        { to: '/tasks', label: 'Challenges', Icon: Briefcase },
        { to: '/onboarding', label: 'Skills & Profile', Icon: UserCheck },
      ];
    }
    if (user.role === 'evaluator') {
      return [
        { to: '/evaluator/dashboard', label: 'Evaluator Workspace', Icon: LayoutDashboard },
        { to: '/evaluator/tasks/new', label: 'New Challenge', Icon: PlusCircle },
        { to: '/tasks', label: 'Challenges', Icon: Briefcase },
        { to: '/recruiter/search', label: 'Talent Search', Icon: Users },
      ];
    }
    if (user.role === 'admin') {
      return [
        { to: '/admin/dashboard', label: 'Admin Console', Icon: LayoutDashboard },
        { to: '/tasks', label: 'Challenges', Icon: Briefcase },
        { to: '/recruiter/search', label: 'Talent Search', Icon: Users },
      ];
    }
    return [];
  };

  const accountLinks = getAccountLinks();

  return (
    <header className="fixed top-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-sm border-b border-border no-print">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-accent focus:text-accent-foreground focus:font-semibold"
      >
        Skip to main content
      </a>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="flex items-center min-h-[44px] rounded-lg px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
          aria-label="WorkMark home"
        >
          <Logo className="w-8 h-8" showText={true} />
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true });
              document.dispatchEvent(event);
            }}
            aria-label="Open command palette"
            className="hidden sm:inline-flex items-center gap-2 min-h-[44px] px-3 rounded-lg bg-surface-secondary text-xs text-muted-foreground border border-border hover:border-foreground/30 hover:text-foreground transition-colors duration-150 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="font-mono text-[11px]">⌘&nbsp;K</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg bg-surface-secondary text-foreground border border-border hover:border-foreground/30 transition-colors duration-150 cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-accent-text" aria-hidden="true" />
            )}
          </button>

          {user ? (
            <div className="hidden sm:block relative" ref={accountMenuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={accountMenuOpen}
                onClick={() => setAccountMenuOpen((prev) => !prev)}
                className="min-h-[44px] inline-flex items-center gap-2.5 pl-3 pr-2.5 rounded-lg bg-surface-secondary border border-border hover:border-foreground/30 transition-colors duration-150 cursor-pointer"
              >
                <span className="flex flex-col text-right">
                  <span className="text-xs font-semibold text-foreground leading-tight max-w-[130px] truncate">
                    {user.name}
                  </span>
                  <span className="text-[11px] font-mono text-accent-text capitalize">
                    {user.role}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-muted-foreground transition-transform duration-150 ${
                    accountMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {accountMenuOpen && (
                <div
                  role="menu"
                  aria-label="Account menu"
                  className="absolute right-0 mt-2 w-56 rounded-xl bg-surface border border-border shadow-elevated p-1.5 z-50"
                >
                  {accountLinks.map(({ to, label, Icon }) => (
                    <Link
                      key={to}
                      to={to}
                      role="menuitem"
                      onClick={() => setAccountMenuOpen(false)}
                      className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-lg text-sm text-foreground hover:bg-surface-secondary transition-colors duration-150"
                    >
                      <Icon className="w-4 h-4 text-accent-text shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </Link>
                  ))}
                  {accountLinks.length > 0 && <div className="my-1 border-t border-border" />}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 min-h-[44px] px-3 rounded-lg text-sm text-[#B42318] dark:text-[#F87171] hover:bg-[#B42318]/10 transition-colors duration-150 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="primary" size="sm">
                  Get started
                </Button>
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-foreground hover:bg-surface-secondary transition-colors duration-150 cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-border bg-surface px-4 py-4 space-y-1.5"
        >
          {accountLinks.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center min-h-[44px] px-3 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-accent-muted text-accent-text font-semibold'
                    : 'text-foreground hover:bg-surface-secondary'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          {user ? (
            <div className="pt-3 mt-2 border-t border-border flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
                <p className="text-xs font-mono text-accent-text capitalize">{user.role}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleLogout}>
                Sign out
              </Button>
            </div>
          ) : (
            <div className="pt-3 mt-2 border-t border-border grid grid-cols-2 gap-2">
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="outline" size="sm" className="w-full">
                  Sign in
                </Button>
              </Link>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                <Button variant="primary" size="sm" className="w-full">
                  Get started
                </Button>
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
};

export default Navbar;
