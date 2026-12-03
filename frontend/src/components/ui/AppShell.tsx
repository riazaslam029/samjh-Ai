import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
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
  const location = useLocation();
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
    `admin-nav-btn ${collapsed ? 'justify-center px-2.5' : ''} ${isActive ? 'active' : ''}`;

  const q = searchQuery.trim().toLowerCase();
  const matchedRoutes = NAV_ITEMS.filter((i) => !q || i.label.toLowerCase().includes(q));
  const matchedCourses = courses.filter(
    (c) => !q || c.title.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
  );

  const isDiagnostics = location.pathname.startsWith('/app/assessments');
  const isPractice = location.pathname.startsWith('/app/practice');

  const renderGroupedNav = (isCollapsed: boolean, onItemClick?: () => void) => (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Workspace navigation">
      {(['Learn', 'Analyze', 'Account'] as const).map((group) => (
        <div key={group}>
          {!isCollapsed && (
            <p className="px-3 mb-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#94a3b8]">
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
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!isCollapsed && item.to === '/app/mastery' && gapCount > 0 && (
                    <span className="rounded-full bg-[#D97706]/25 border border-[#F59E0B]/40 px-2 py-0.5 text-[10px] font-bold text-[#FCD34D] tabular-nums">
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
    <div className="min-h-screen grid-paper text-[var(--text-primary)] flex">
      {/* Desktop Obsidian Sidebar (SehatStock Workspace Shell) */}
      <aside
        className={`admin-sidebar hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 transition-all duration-200 z-30 ${
          collapsed ? 'lg:w-20' : 'lg:w-64'
        }`}
      >
        <div className="flex h-[58px] items-center justify-between px-4 border-b border-white/10">
          <Link to="/" className="focus:outline-none">
            <SamajhaiLogo variant={collapsed ? 'icon' : 'horizontal'} tone="dark-bg" size="md" />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="rounded-lg p-1.5 text-[#94a3b8] hover:bg-white/10 hover:text-white cursor-pointer transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderGroupedNav(collapsed)}

        <div className="border-t border-white/10 p-3 space-y-2.5">
          {!collapsed && (
            <div className="saas-plan-box">
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold text-white truncate">
                  {user?.full_name || 'Samajhai Learner'}
                </span>
                <span className="rounded-full bg-[#27C6B4]/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#5EEAD4]">
                  Active
                </span>
              </div>
              <p className="text-[11px] text-[#94a3b8] truncate">
                {user?.academic_level || 'Undergraduate'} · {user?.coach_style || 'socratic'}
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            className={`flex w-full items-center ${
              collapsed ? 'justify-center' : ''
            } gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-[#cbd5e1] hover:bg-white/10 hover:text-white cursor-pointer transition-colors`}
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
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="admin-sidebar fixed inset-y-0 left-0 w-72 flex flex-col z-10">
            <div className="flex h-[58px] items-center justify-between px-5 border-b border-white/10">
              <SamajhaiLogo tone="dark-bg" size="md" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="rounded-lg p-1.5 text-[#94a3b8] hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderGroupedNav(false, () => setMobileOpen(false))}
            <div className="border-t border-white/10 p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#cbd5e1] hover:bg-white/10 hover:text-white"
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
        <header className="saas-topbar">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="saas-mode-switch hidden md:inline-flex" role="group" aria-label="Workspace mode switcher">
              <Link
                to="/app/dashboard"
                className={`saas-mode-btn ${!isDiagnostics && !isPractice ? 'active' : ''}`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Workspace
              </Link>
              <Link
                to="/app/assessments"
                className={`saas-mode-btn ${isDiagnostics ? 'active' : ''}`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                Assessments
              </Link>
              <Link
                to="/app/practice"
                className={`saas-mode-btn ${isPractice ? 'active' : ''}`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Coach
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:border-[var(--brand-primary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Quick jump...</span>
              <kbd className="hidden md:inline-block rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-mono">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="saas-shift-pill hidden xl:inline-flex">
              <span className="saas-shift-dot" />
              Coach Active · {gapCount} {gapCount === 1 ? 'gap' : 'gaps'} tracked
            </span>
            <Link to="/app/assessments" className="saas-btn primary hidden sm:inline-flex">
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
