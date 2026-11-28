import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  FileUp,
  LayoutDashboard,
  LogOut,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { SamajhaiLogo } from '@/components/brand/SamajhaiLogo';
import { ThemeToggle } from '@/components/ui/MotionPrimitives';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import type { Course } from '@/types/api';

type NavGroup = 'Learn' | 'Analyze' | 'Account';

const NAV_ITEMS: {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  group: NavGroup;
}[] = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Learn' },
  { to: '/app/courses', label: 'Courses', icon: BookOpen, group: 'Learn' },
  { to: '/app/uploads', label: 'Document Uploads', icon: FileUp, group: 'Learn' },
  { to: '/app/topic-map', label: 'Topic Maps', icon: Network, group: 'Learn' },
  { to: '/app/learning-path', label: 'Learning Paths', icon: Compass, group: 'Learn' },
  { to: '/app/practice', label: 'Practice Sessions', icon: Sparkles, group: 'Learn' },
  { to: '/app/assessments', label: 'Assessments', icon: ClipboardCheck, group: 'Analyze' },
  { to: '/app/mastery', label: 'Knowledge Mastery', icon: CheckCircle2, group: 'Analyze' },
  { to: '/app/analytics', label: 'Progress Analytics', icon: BarChart3, group: 'Analyze' },
  { to: '/app/settings', label: 'Settings', icon: Settings, group: 'Account' },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [gapCount, setGapCount] = useState<number>(0);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    api
      .getProgressOverview()
      .then((ov) => setGapCount(ov.mastery_distribution.needs_attention))
      .catch(() => null);
    api
      .listCourses()
      .then(setCourses)
      .catch(() => null);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center ${collapsed ? 'justify-center px-2.5' : 'justify-between px-3.5'} gap-2.5 rounded-xl py-2.5 text-sm font-medium transition-all ${
      isActive
        ? 'bg-[var(--brand-primary-soft)] text-[var(--brand-primary)] font-semibold'
        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]'
    }`;

  const q = searchQuery.trim().toLowerCase();
  const matchedRoutes = NAV_ITEMS.filter((i) => !q || i.label.toLowerCase().includes(q));
  const matchedCourses = courses.filter(
    (c) => !q || c.title.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
  );

  const renderGroupedNav = (isCollapsed: boolean, onItemClick?: () => void) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Workspace navigation">
      {(['Learn', 'Analyze', 'Account'] as const).map((group) => (
        <div key={group}>
          {!isCollapsed && (
            <p className="px-3.5 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {group}
            </p>
          )}
          <div className="space-y-1">
            {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={isCollapsed ? item.label : undefined}
                  onClick={onItemClick}
                  className={navLinkClass}
                >
                  <span className="inline-flex items-center gap-3 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!isCollapsed && item.to === '/app/mastery' && gapCount > 0 && (
                    <span className="rounded-full bg-[var(--status-attention-bg)] px-2 py-0.5 text-[11px] font-bold text-[var(--status-attention-text)] tabular-nums">
                      {gapCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-[var(--border-subtle)]">
          <Link to="/" className="focus:outline-none">
            <SamajhaiLogo variant={collapsed ? 'icon' : 'horizontal'} size="md" />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderGroupedNav(collapsed)}

        <div className="border-t border-[var(--border-subtle)] p-3 space-y-2.5">
          {!collapsed && (
            <div className="rounded-xl bg-[var(--bg-surface-subtle)] px-3 py-2.5">
              <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {user?.full_name}
              </p>
              <p className="text-[11px] text-[var(--text-muted)] truncate">{user?.academic_level}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className={`flex w-full items-center ${
              collapsed ? 'justify-center' : ''
            } gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer transition-colors`}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] flex flex-col z-10">
            <div className="flex h-16 items-center justify-between px-5 border-b border-[var(--border-subtle)]">
              <SamajhaiLogo size="md" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderGroupedNav(false, () => setMobileOpen(false))}
            <div className="border-t border-[var(--border-subtle)] p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-200 ${
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick jump to page or course...</span>
              <span className="sm:hidden">Search</span>
              <kbd className="hidden md:inline-block rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-mono">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/app/assessments"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Diagnostic Check
            </Link>
            <ThemeToggle compact />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Ctrl/Cmd + K Quick Search Palette */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setSearchOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Quick navigation search"
            className="relative z-10 w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-lg)] overflow-hidden"
          >
            <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
              <Search className="h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to workspace section or course..."
                className="w-full bg-transparent text-sm text-[var(--text-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-3 space-y-4">
              <div>
                <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Workspace Sections
                </p>
                <div className="space-y-0.5">
                  {matchedRoutes.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.to}
                        type="button"
                        onClick={() => {
                          navigate(item.to);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                      >
                        <Icon className="h-4 w-4 text-[var(--brand-primary)]" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              {matchedCourses.length > 0 && (
                <div>
                  <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Your Courses
                  </p>
                  <div className="space-y-0.5">
                    {matchedCourses.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          navigate(`/app/topic-map?courseId=${c.id}`);
                          setSearchOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                      >
                        <span className="truncate">{c.title}</span>
                        <span className="text-xs text-[var(--text-muted)] shrink-0">
                          {c.code || c.subject}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
