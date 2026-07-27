import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation, Outlet } from 'react-router-dom';
import {
  LayoutDashboard, CheckSquare, FileText, Bell, BookOpen,
  BarChart3, Settings, LogOut, Menu, X, Sun, Moon,
  Bot, Shield, ChevronDown, ChevronLeft, Zap, Map, Globe
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLang } from '../context/LanguageContext';
import { notificationService } from '../services';

const navItems = [
  { to: '/dashboard',    icon: LayoutDashboard, label: 'dashboard' },
  { to: '/compliance',   icon: CheckSquare,     label: 'compliance' },
  { to: '/journey',      icon: Map,             label: 'journey' },
  { to: '/documents',    icon: FileText,        label: 'documents' },
  { to: '/regulatory',   icon: BookOpen,        label: 'regulatory' },
  { to: '/reports',      icon: BarChart3,       label: 'reports' },
  { to: '/ai-assistant', icon: Bot,             label: 'aiAssistant', highlight: true },
  { to: '/notifications',icon: Bell,            label: 'notifications' },
  { to: '/settings',     icon: Settings,        label: 'settings' },
];

const NotificationBell = () => {
  const [count, setCount] = useState(0);
  const navigate = useNavigate();
  useEffect(() => {
    notificationService.getAll().then(({ data }) => setCount(data.unreadCount || 0)).catch(() => {});
  }, []);
  return (
    <button
      onClick={() => navigate('/notifications')}
      aria-label="Notifications"
      style={{ position: 'relative' }}
      className="p-2 rounded-xl transition-colors"
      onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
    >
      <Bell size={17} style={{ color: 'var(--text-secondary)' }} />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-[10px] font-bold rounded-full flex items-center justify-center"
          style={{ color: '#fff' }}>
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );
};

export const MainLayout = ({ children }: { children?: React.ReactNode }) => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { lang, setLang, t } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };
  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: 'var(--bg)' }}>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-20 lg:hidden" style={{ backgroundColor: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}
          onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 flex flex-col transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${collapsed ? 'w-[60px]' : 'w-[240px]'}`}
        style={{ backgroundColor: 'var(--sidebar)', borderRight: '1px solid var(--sidebar-border)' }}
      >
        {/* Logo */}
        <div className={`flex items-center gap-3 px-4 py-4 flex-shrink-0 ${collapsed ? 'justify-center' : ''}`}
          style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg"
            style={{ boxShadow: '0 4px 12px rgba(99,102,241,0.35)' }}>
            <Shield size={15} style={{ color: '#fff' }} />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>ComplianceHub</p>
              <p className="text-[10px] font-medium tracking-wide" style={{ color: 'var(--text-tertiary)' }}>MSME Platform</p>
            </div>
          )}
          <button className="ml-auto lg:hidden p-1 rounded-lg" onClick={() => setSidebarOpen(false)}
            style={{ color: 'var(--text-secondary)' }}>
            <X size={16} />
          </button>
        </div>

        {/* User info */}
        {!collapsed && (
          <div className="px-3 py-3" style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <div className="w-7 h-7 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-bold" style={{ color: '#fff' }}>{user?.name?.[0]?.toUpperCase()}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
                <p className="text-[10px] capitalize font-medium" style={{ color: 'var(--text-tertiary)' }}>{user?.role}</p>
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className={`flex-1 py-3 space-y-0.5 overflow-y-auto ${collapsed ? 'px-2' : 'px-3'}`}>
          {!collapsed && <p className="section-label px-2 mb-2">{t('dashboard') !== 'dashboard' ? 'Navigation' : 'Navigation'}</p>}
          {navItems.map(({ to, icon: Icon, label, highlight }) => (
            <NavLink key={to} to={to} title={collapsed ? t(label as any) : undefined}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''} ${collapsed ? 'justify-center !px-2' : ''}`}
              style={({ isActive }) => !isActive && highlight ? { color: 'var(--primary-text)' } : {}}>
              <Icon size={16} className="flex-shrink-0" />
              {!collapsed && <span>{t(label as any)}</span>}
              {highlight && !collapsed && (
                <span className="ml-auto flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                  style={{ backgroundColor: 'var(--primary-subtle)', color: 'var(--primary-text)' }}>
                  <Zap size={9} /> AI
                </span>
              )}
            </NavLink>
          ))}
          {user?.role === 'admin' && (
            <NavLink to="/admin" title={collapsed ? t('adminPanel') : undefined}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''} ${collapsed ? 'justify-center !px-2' : ''}`}>
              <Shield size={16} className="flex-shrink-0" />
              {!collapsed && <span>{t('adminPanel')}</span>}
            </NavLink>
          )}
        </nav>

        {/* Bottom */}
        <div className={`py-3 space-y-1 ${collapsed ? 'px-2' : 'px-3'}`}
          style={{ borderTop: '1px solid var(--sidebar-border)' }}>
          {/* Language toggle */}
          {!collapsed && (
            <div className="flex items-center gap-1 rounded-xl p-1 mx-1 mb-1"
              style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <Globe size={11} className="ml-1 flex-shrink-0" style={{ color: 'var(--text-tertiary)' }} />
              {(['en', 'ta'] as const).map(l => (
                <button key={l} onClick={() => setLang(l)}
                  className="flex-1 py-1 rounded-lg text-[10px] font-semibold transition-all"
                  style={{
                    backgroundColor: lang === l ? 'var(--card)' : 'transparent',
                    color: lang === l ? 'var(--primary-text)' : 'var(--text-tertiary)',
                    boxShadow: lang === l ? 'var(--card-shadow)' : 'none',
                  }}>
                  {l === 'en' ? 'EN' : 'தமிழ்'}
                </button>
              ))}
            </div>
          )}
          <button onClick={() => setCollapsed(!collapsed)} title={collapsed ? 'Expand' : 'Collapse'}
            className="hidden lg:flex sidebar-link w-full" style={collapsed ? { justifyContent: 'center', padding: '0.5rem' } : {}}>
            <ChevronLeft size={16} className={`flex-shrink-0 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} />
            {!collapsed && <span>{t('collapse')}</span>}
          </button>
          <button onClick={handleLogout} title={collapsed ? t('signOut') : undefined}
            className={`sidebar-link w-full ${collapsed ? 'justify-center !px-2' : ''}`}
            style={{ color: 'var(--danger)' }}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--danger-bg)')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
            <LogOut size={16} className="flex-shrink-0" />
            {!collapsed && <span>{t('signOut')}</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center gap-3 px-4 lg:px-6 py-3 flex-shrink-0 z-10"
          style={{
            backgroundColor: 'var(--navbar)',
            borderBottom: '1px solid var(--navbar-border)',
            backdropFilter: 'blur(12px)',
          }}>
          <button className="lg:hidden p-2 rounded-xl transition-colors" onClick={() => setSidebarOpen(true)}
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
            <Menu size={18} style={{ color: 'var(--text-secondary)' }} />
          </button>

          {/* Breadcrumb */}
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {(() => {
                const item = navItems.find(n => n.to === location.pathname);
                if (item) return t(item.label as any);
                if (location.pathname === '/admin') return t('adminPanel');
                return t('dashboard');
              })()}
            </span>
          </div>

          <div className="flex-1" />

          {/* Theme toggle */}
          <button onClick={toggleTheme} aria-label="Toggle theme"
            className="p-2 rounded-xl transition-colors"
            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
            {isDark
              ? <Sun size={17} style={{ color: '#FBBF24' }} />
              : <Moon size={17} style={{ color: 'var(--text-secondary)' }} />}
          </button>

          <NotificationBell />

          {/* User menu */}
          <div className="relative">
            <button onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl transition-colors border"
              style={{ borderColor: 'transparent' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-secondary)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLElement).style.borderColor = 'transparent'; }}>
              <div className="w-7 h-7 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-lg flex items-center justify-center">
                <span className="text-xs font-bold" style={{ color: '#fff' }}>{user?.name?.[0]?.toUpperCase()}</span>
              </div>
              <span className="text-sm font-semibold hidden sm:block" style={{ color: 'var(--text-primary)' }}>{user?.name?.split(' ')[0]}</span>
              <ChevronDown size={13} className="hidden sm:block" style={{ color: 'var(--text-tertiary)' }} />
            </button>
            {showUserMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
                <div className="absolute right-0 top-full mt-2 w-52 card shadow-xl py-1.5 z-50 animate-scale-in">
                  <div className="px-4 py-2.5 mb-1" style={{ borderBottom: '1px solid var(--border)' }}>
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{user?.name}</p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>{user?.email}</p>
                  </div>
                  <NavLink to="/settings"
                    className="flex items-center gap-2.5 px-4 py-2 text-sm transition-colors"
                    style={{ color: 'var(--text-primary)' }}
                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                    onClick={() => setShowUserMenu(false)}>
                    <Settings size={14} /> Settings
                  </NavLink>
                  <button onClick={handleLogout}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm w-full transition-colors"
                    style={{ color: 'var(--danger)' }}
                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--danger-bg)')}
                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
};
