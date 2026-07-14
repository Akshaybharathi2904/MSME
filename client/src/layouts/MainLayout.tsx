import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, CheckSquare, FileText, Bell, BookOpen,
  BarChart3, Settings, LogOut, Menu, X, Sun, Moon,
  Building2, Bot, Shield, ChevronDown, User, ChevronLeft,
  Calendar, Zap
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { notificationService } from '../services';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/compliance', icon: CheckSquare, label: 'Compliance' },
  { to: '/documents', icon: FileText, label: 'Documents' },
  { to: '/regulatory', icon: BookOpen, label: 'Regulatory' },
  { to: '/reports', icon: BarChart3, label: 'Reports' },
  { to: '/ai-assistant', icon: Bot, label: 'AI Assistant', highlight: true },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const NotificationBell = () => {
  const [count, setCount] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    notificationService.getAll().then(({ data }) => {
      setCount(data.unreadCount || 0);
    }).catch(() => {});
  }, []);

  return (
    <button
      onClick={() => navigate('/notifications')}
      className="relative p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
    >
      <Bell size={18} className="text-gray-600 dark:text-slate-400" />
      {count > 0 && (
        <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
          {count > 9 ? '9+' : count}
        </span>
      )}
    </button>
  );
};

export const MainLayout = ({ children }: { children: React.ReactNode }) => {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  // Close mobile sidebar on route change
  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  const sidebarWidth = collapsed ? 'w-16' : 'w-64';

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-[#0a0a14]">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30 flex flex-col
        bg-white dark:bg-[#0d0d1f] border-r border-gray-200/80 dark:border-slate-700/40
        transition-all duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        ${sidebarWidth}
      `}>
        {/* Logo */}
        <div className={`flex items-center gap-3 px-4 py-4 border-b border-gray-200/80 dark:border-slate-700/40 flex-shrink-0 ${collapsed ? 'justify-center' : ''}`}>
          <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-indigo-500/30">
            <Shield size={15} className="text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-gray-900 dark:text-slate-100 leading-tight">ComplianceHub</p>
              <p className="text-[10px] text-gray-400 dark:text-slate-500 font-medium tracking-wide">MSME Platform</p>
            </div>
          )}
          <button
            className="ml-auto lg:hidden p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} className="text-gray-500" />
          </button>
        </div>

        {/* User info */}
        {!collapsed && (
          <div className="px-3 py-3 border-b border-gray-200/80 dark:border-slate-700/40">
            <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800/60">
              <div className="w-7 h-7 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-bold">{user?.name?.[0]?.toUpperCase()}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-gray-900 dark:text-slate-100 truncate">{user?.name}</p>
                <p className="text-[10px] text-gray-400 dark:text-slate-500 capitalize font-medium">{user?.role}</p>
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className={`flex-1 py-3 space-y-0.5 overflow-y-auto ${collapsed ? 'px-2' : 'px-3'}`}>
          {!collapsed && <p className="section-label px-2 mb-2">Navigation</p>}
          {navItems.map(({ to, icon: Icon, label, highlight }) => (
            <NavLink
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              className={({ isActive }) => `
                sidebar-link relative
                ${isActive ? 'active' : ''}
                ${collapsed ? 'justify-center px-2' : ''}
                ${highlight && !isActive ? 'text-indigo-600 dark:text-indigo-400' : ''}
              `}
            >
              <Icon size={17} className="flex-shrink-0" />
              {!collapsed && <span>{label}</span>}
              {highlight && !collapsed && (
                <span className="ml-auto flex items-center gap-1 text-[10px] font-semibold bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 px-1.5 py-0.5 rounded-full">
                  <Zap size={9} /> AI
                </span>
              )}
            </NavLink>
          ))}
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              title={collapsed ? 'Admin Panel' : undefined}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''} ${collapsed ? 'justify-center px-2' : ''}`}
            >
              <Shield size={17} className="flex-shrink-0" />
              {!collapsed && <span>Admin Panel</span>}
            </NavLink>
          )}
        </nav>

        {/* Bottom */}
        <div className={`py-3 border-t border-gray-200/80 dark:border-slate-700/40 space-y-1 ${collapsed ? 'px-2' : 'px-3'}`}>
          {/* Collapse toggle - desktop only */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`hidden lg:flex sidebar-link w-full ${collapsed ? 'justify-center px-2' : ''}`}
          >
            <ChevronLeft size={17} className={`flex-shrink-0 transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} />
            {!collapsed && <span>Collapse</span>}
          </button>
          <button
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className={`sidebar-link w-full text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 ${collapsed ? 'justify-center px-2' : ''}`}
          >
            <LogOut size={17} className="flex-shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center gap-3 px-4 lg:px-6 py-3.5 bg-white/80 dark:bg-[#0d0d1f]/80 backdrop-blur-xl border-b border-gray-200/80 dark:border-slate-700/40 flex-shrink-0 z-10">
          <button
            className="lg:hidden p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={18} className="text-gray-600 dark:text-slate-400" />
          </button>

          {/* Breadcrumb */}
          <div className="hidden sm:flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
            <span className="font-medium text-gray-900 dark:text-slate-100">
              {navItems.find(n => n.to === location.pathname)?.label ||
               (location.pathname === '/admin' ? 'Admin Panel' : 'Dashboard')}
            </span>
          </div>

          <div className="flex-1" />

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
          >
            {isDark
              ? <Sun size={17} className="text-amber-400" />
              : <Moon size={17} className="text-gray-500" />
            }
          </button>

          {/* Notifications */}
          <NotificationBell />

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors border border-transparent hover:border-gray-200 dark:hover:border-slate-700"
            >
              <div className="w-7 h-7 bg-gradient-to-br from-indigo-400 to-violet-500 rounded-lg flex items-center justify-center">
                <span className="text-white text-xs font-bold">{user?.name?.[0]?.toUpperCase()}</span>
              </div>
              <span className="text-sm font-semibold text-gray-700 dark:text-slate-300 hidden sm:block">{user?.name?.split(' ')[0]}</span>
              <ChevronDown size={13} className="text-gray-400 hidden sm:block" />
            </button>
            {showUserMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
                <div className="absolute right-0 top-full mt-2 w-52 card shadow-xl py-1.5 z-50 animate-scale-in">
                  <div className="px-4 py-2.5 border-b border-gray-100 dark:border-slate-700/60 mb-1">
                    <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{user?.name}</p>
                    <p className="text-xs text-gray-500 dark:text-slate-400">{user?.email}</p>
                  </div>
                  <NavLink
                    to="/settings"
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-gray-700 dark:text-slate-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
                    onClick={() => setShowUserMenu(false)}
                  >
                    <Settings size={14} /> Settings
                  </NavLink>
                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 w-full transition-colors"
                  >
                    <LogOut size={14} /> Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
};
