import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Logo from './Logo';
import { Button } from './ui/Button';
import { Sun, Moon, Search, Menu, X, LogOut } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileMenuOpen(false);
  };

  const getNavLinks = () => {
    if (!user) {
      return [{ to: '/tasks', label: 'Challenge Directory' }];
    }
    if (user.role === 'student') {
      return [
        { to: '/dashboard', label: 'Dashboard' },
        { to: '/tasks', label: 'Challenges' },
      ];
    }
    if (user.role === 'evaluator') {
      return [
        { to: '/evaluator/dashboard', label: 'My Challenges' },
        { to: '/evaluator/tasks/new', label: 'New Challenge' },
        { to: '/recruiter/search', label: 'Talent Search' },
      ];
    }
    if (user.role === 'admin') {
      return [
        { to: '/admin/dashboard', label: 'Admin Console' },
        { to: '/recruiter/search', label: 'Talent Search' },
        { to: '/tasks', label: 'Directory' },
      ];
    }
    return [];
  };

  const navLinks = getNavLinks();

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
          aria-label="SkillGuard home"
        >
          <Logo className="w-8 h-8" showText={true} />
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                aria-current={isActive ? 'page' : undefined}
                className={`relative min-h-[44px] inline-flex items-center px-3.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'text-accent-text bg-accent-muted font-semibold'
                    : 'text-muted-foreground hover:text-foreground hover:bg-surface-secondary'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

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
            <div className="hidden sm:flex items-center gap-3 pl-1">
              <div className="flex flex-col text-right">
                <span className="text-xs font-semibold text-foreground leading-tight max-w-[140px] truncate">
                  {user.name}
                </span>
                <span className="text-[11px] font-mono text-accent-text capitalize">
                  {user.role}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                icon={<LogOut className="w-3.5 h-3.5" />}
              >
                Sign out
              </Button>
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
          className="md:hidden border-t border-border bg-surface px-4 py-4 space-y-2"
        >
          {navLinks.map((link) => {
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
