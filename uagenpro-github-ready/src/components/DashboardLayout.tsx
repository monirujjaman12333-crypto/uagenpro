import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Layers,
  LayoutGrid,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  LogOut,
  LogIn,
  ShieldAlert,
} from 'lucide-react';
import { AppUser } from '../types';
import { DASHBOARD_TOOLS, findDashboardToolByPath } from '../config/dashboardTools';
import NotificationBell from './NotificationBell';
import UserProfileMenu from './UserProfileMenu';

interface DashboardLayoutProps {
  currentUser: AppUser | null;
  onLogout: () => void;
  children: React.ReactNode;
}

const SIDEBAR_STORAGE_KEY = 'uagen_dashboard_sidebar_collapsed';

export default function DashboardLayout({
  currentUser,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();

  // Persist desktop collapsed state (72px vs 260px)
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  // Mobile/tablet slide-in drawer state (<1024px)
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(isCollapsed));
    } catch {
      // ignore storage failure
    }
  }, [isCollapsed]);

  // Close mobile drawer automatically on route change
  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  const activeTool = findDashboardToolByPath(location.pathname);
  const isOverview = location.pathname === '/tools';
  const isAdminRoute =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');

  const handleNavigate = (path: string) => {
    navigate(path);
    setIsMobileOpen(false);
  };

  const pageTitle = activeTool
    ? activeTool.name
    : isAdminRoute
    ? 'Admin Panel'
    : 'Dashboard';
  const pageDescription = activeTool
    ? activeTool.description
    : isAdminRoute
    ? 'Manage user registration requests, announcements, roles, and access.'
    : 'High-speed client-side utilities and generators in one workspace.';

  return (
    <div className="min-h-screen w-full bg-[#0b1326] text-[#dae2fd] flex box-border overflow-x-clip relative">
      {/* Subtle Ambient Background Glows */}
      <div className="fixed top-[-10%] left-[-10%] w-[45%] h-[45%] rounded-full bg-[#adc6ff] filter blur-[110px] opacity-10 pointer-events-none z-0" />
      <div className="fixed bottom-[-10%] right-[-10%] w-[45%] h-[45%] rounded-full bg-[#571bc1] filter blur-[110px] opacity-10 pointer-events-none z-0" />

      {/* Mobile / Tablet Dark Backdrop Overlay (<1024px) */}
      <div
        onClick={() => setIsMobileOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/70 backdrop-blur-sm transition-opacity duration-200 lg:hidden ${
          isMobileOpen
            ? 'opacity-100 pointer-events-auto'
            : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Fixed Left Sidebar (260px expanded, 72px collapsed on desktop; slide-in drawer on <1024px) */}
      <aside
        aria-label="Dashboard tools navigation"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col justify-between bg-[#0b1326]/95 backdrop-blur-xl border-r border-white/[0.08] box-border transition-all duration-200 ease-out w-[260px] ${
          isCollapsed ? 'lg:w-[72px]' : 'lg:w-[260px]'
        } ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Brand + Collapse / Close Controls */}
        <div
          className={`h-16 shrink-0 flex items-center border-b border-white/[0.08] px-3.5 ${
            isCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => handleNavigate(currentUser ? '/tools' : '/')}
            className={`flex items-center gap-3 group cursor-pointer focus:outline-none min-w-0 ${
              isCollapsed ? 'lg:justify-center' : ''
            }`}
            title="UA GEN"
          >
            <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#22d3ee] via-[#3b82f6] to-[#8b5cf6] shadow-[0_0_15px_rgba(99,102,241,0.35)] transition-transform duration-200 group-hover:scale-105 shrink-0">
              <Layers className="w-4.5 h-4.5 text-white" />
            </div>
            <span
              className={`text-lg font-extrabold tracking-widest select-none whitespace-nowrap transition-opacity duration-200 ${
                isCollapsed ? 'lg:hidden' : 'block'
              }`}
            >
              <span className="text-white">UA </span>
              <span className="bg-gradient-to-r from-[#22d3ee] to-[#a78bfa] bg-clip-text text-transparent">
                GEN
              </span>
            </span>
          </button>

          {/* Desktop Collapse Button (expanded state) */}
          {!isCollapsed && (
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              className="hidden lg:inline-flex items-center justify-center p-1.5 rounded-lg text-[#c2c6d6]/60 hover:text-white hover:bg-white/[0.06] transition-colors duration-200 shrink-0"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}

          {/* Mobile Drawer Close Button */}
          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            className="lg:hidden inline-flex items-center justify-center p-1.5 rounded-lg text-[#c2c6d6]/70 hover:text-white hover:bg-white/[0.06] transition-colors duration-200 shrink-0"
            aria-label="Close navigation menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Desktop Expand Button (when collapsed to 72px) */}
        {isCollapsed && (
          <div className="hidden lg:flex justify-center pt-3 px-2">
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              className="w-10 h-9 flex items-center justify-center rounded-xl text-[#c2c6d6]/60 hover:text-white hover:bg-white/[0.06] border border-white/[0.06] transition-colors duration-200"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-2.5 space-y-4">
          {/* Default Overview Item */}
          <div>
            <button
              type="button"
              onClick={() => handleNavigate('/tools')}
              title={isCollapsed ? 'All Tools' : undefined}
              className={`group relative w-full flex items-center gap-3 px-2.5 py-2 rounded-xl transition-all duration-200 whitespace-nowrap ${
                isCollapsed ? 'lg:justify-center lg:px-0' : ''
              } ${
                isOverview
                  ? 'bg-white/[0.07] text-white'
                  : 'text-[#c2c6d6]/75 hover:bg-white/[0.04] hover:text-white'
              }`}
              style={
                isOverview
                  ? {
                      boxShadow:
                        '0 0 20px -6px rgba(34, 211, 238, 0.45), inset 0 1px 0 rgba(255,255,255,0.06)',
                    }
                  : undefined
              }
            >
              {/* 3px Left Accent Bar when active */}
              {isOverview && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#22d3ee]"
                />
              )}

              <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border border-white/10 bg-white/[0.04] text-[#22d3ee] transition-transform duration-200 group-hover:-translate-y-0.5">
                <LayoutGrid className="w-4 h-4" />
              </span>

              <span
                className={`text-[13px] font-medium truncate flex-1 text-left ${
                  isCollapsed ? 'lg:hidden' : 'block'
                }`}
              >
                All Tools
              </span>
            </button>
          </div>

          {/* TOOLS Section */}
          <div className="space-y-1.5">
            <div
              className={`px-2.5 text-[10px] font-mono uppercase tracking-[0.2em] text-[#c2c6d6]/40 ${
                isCollapsed ? 'lg:hidden' : 'block'
              }`}
            >
              TOOLS
            </div>
            {isCollapsed && (
              <div className="hidden lg:block mx-3 border-t border-white/[0.06]" />
            )}

            <ul className="space-y-1">
              {DASHBOARD_TOOLS.map((tool) => {
                const IconComponent = tool.icon;
                const isActive = activeTool?.id === tool.id;

                return (
                  <li key={tool.id}>
                    <button
                      type="button"
                      onClick={() => handleNavigate(tool.path)}
                      title={isCollapsed ? tool.name : undefined}
                      id={`sidebar-item-${tool.id}`}
                      className={`group relative w-full flex items-center gap-3 px-2.5 py-2 rounded-xl transition-all duration-200 whitespace-nowrap ${
                        isCollapsed ? 'lg:justify-center lg:px-0' : ''
                      } ${
                        isActive
                          ? 'bg-white/[0.07] text-white'
                          : 'text-[#c2c6d6]/75 hover:bg-white/[0.04] hover:text-white'
                      }`}
                      style={
                        isActive
                          ? {
                              boxShadow: `0 0 22px -6px ${tool.accent}66, inset 0 1px 0 rgba(255,255,255,0.06)`,
                            }
                          : undefined
                      }
                    >
                      {/* 3px Left Accent Bar in tool's color */}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full"
                          style={{ backgroundColor: tool.accent }}
                        />
                      )}

                      {/* Icon inside small rounded box */}
                      <span
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:-translate-y-0.5"
                        style={{
                          backgroundColor: isActive
                            ? `${tool.accent}24`
                            : `${tool.accent}14`,
                          borderColor: isActive
                            ? `${tool.accent}55`
                            : `${tool.accent}28`,
                          color: tool.accent,
                        }}
                      >
                        <IconComponent className="w-4 h-4" />
                      </span>

                      {/* Tool Name */}
                      <span
                        className={`text-[13px] font-medium truncate flex-1 text-left ${
                          isCollapsed ? 'lg:hidden' : 'block'
                        }`}
                      >
                        {tool.name}
                      </span>

                      {/* Optional Small Mono Tag */}
                      {tool.tag && (
                        <span
                          className={`text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border border-white/[0.06] bg-white/[0.03] shrink-0 ${
                            isCollapsed ? 'lg:hidden' : 'inline-block'
                          }`}
                          style={{
                            color: isActive ? tool.accent : 'rgba(194,198,214,0.55)',
                          }}
                        >
                          {tool.tag}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </nav>

        {/* Bottom Sidebar: User Profile / Admin / Login / Logout */}
        <div className="shrink-0 border-t border-white/[0.08] p-3 space-y-2 bg-[#0b1326]/90">
          {currentUser ? (
            <>
              {/* Profile Summary */}
              <div
                className={`flex items-center gap-2.5 px-2 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.06] ${
                  isCollapsed ? 'lg:justify-center lg:px-0' : ''
                }`}
                title={isCollapsed ? `${currentUser.name} (${currentUser.email})` : undefined}
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#22d3ee]/30 to-[#3b82f6]/30 border border-[#22d3ee]/35 flex items-center justify-center text-[#22d3ee] font-bold text-xs shrink-0">
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div
                  className={`min-w-0 flex-1 ${isCollapsed ? 'lg:hidden' : 'block'}`}
                >
                  <p className="text-xs font-semibold text-white truncate">
                    {currentUser.name}
                  </p>
                  <p className="text-[10px] font-mono text-[#c2c6d6]/55 truncate uppercase">
                    {currentUser.role || 'member'}
                  </p>
                </div>
              </div>

              {/* Admin shortcut if admin/sub-admin */}
              {(currentUser.role === 'admin' || currentUser.role === 'sub-admin') && (
                <button
                  type="button"
                  onClick={() => handleNavigate('/admin')}
                  title={isCollapsed ? 'Admin Panel' : undefined}
                  className={`relative w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                    isCollapsed ? 'lg:justify-center lg:px-0' : ''
                  } ${
                    isAdminRoute
                      ? 'bg-purple-500/20 border-purple-400/50 text-white shadow-[0_0_20px_-6px_rgba(168,85,247,0.55)]'
                      : 'bg-purple-500/10 hover:bg-purple-500/20 border-purple-500/25 text-purple-200'
                  }`}
                >
                  {isAdminRoute && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-purple-400"
                    />
                  )}
                  <ShieldAlert className="w-4 h-4 text-purple-400 shrink-0" />
                  <span className={isCollapsed ? 'lg:hidden' : 'inline'}>
                    Admin Panel
                  </span>
                </button>
              )}

              {/* Logout Button */}
              <button
                type="button"
                onClick={onLogout}
                title={isCollapsed ? 'Logout' : undefined}
                id="sidebar-logout-btn"
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 hover:text-rose-200 text-xs font-semibold transition-all duration-200 whitespace-nowrap ${
                  isCollapsed ? 'lg:justify-center lg:px-0' : ''
                }`}
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className={isCollapsed ? 'lg:hidden' : 'inline'}>Logout</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleNavigate('/login')}
              title={isCollapsed ? 'Login' : undefined}
              id="sidebar-login-btn"
              className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#22d3ee] hover:bg-[#4cd7f6] text-[#0b1326] text-xs font-bold transition-all duration-200 shadow-[0_0_15px_rgba(34,211,238,0.25)] whitespace-nowrap ${
                isCollapsed ? 'lg:px-0' : ''
              }`}
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span className={isCollapsed ? 'lg:hidden' : 'inline'}>Login</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area (Right) */}
      <div
        className={`relative z-10 flex-1 flex flex-col min-w-0 w-full box-border overflow-x-clip pt-16 transition-[padding] duration-200 ease-out ${
          isCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]'
        }`}
      >
        {/* Fixed Top Bar */}
        <header
          className={`fixed top-0 right-0 left-0 z-30 h-16 box-border border-b border-white/[0.08] bg-[#0b1326]/90 backdrop-blur-xl px-4 sm:px-6 flex items-center justify-between gap-4 transition-[left] duration-200 ease-out ${
            isCollapsed ? 'lg:left-[72px]' : 'lg:left-[260px]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {/* Hamburger Button (<1024px) */}
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              id="dashboard-hamburger-btn"
              className="lg:hidden p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[#c2c6d6] hover:text-white transition-colors duration-200 shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Current Tool / Page Title & Small Description */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <h1 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
                  {pageTitle}
                </h1>
                {activeTool && (
                  <span
                    className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border border-white/10 bg-white/[0.03] shrink-0"
                    style={{ color: activeTool.accent }}
                  >
                    {activeTool.category}
                  </span>
                )}
                {isAdminRoute && (
                  <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded border border-purple-400/25 bg-purple-500/10 text-purple-300 shrink-0">
                    Administration
                  </span>
                )}
              </div>
              <p className="text-xs text-[#c2c6d6]/60 truncate hidden sm:block">
                {pageDescription}
              </p>
            </div>
          </div>

          {/* Top Bar Right Utility */}
          <div className="flex items-center gap-2.5 shrink-0">
            {currentUser ? (
              <>
                <NotificationBell
                  currentUser={currentUser}
                  onNavigateToAdmin={() => handleNavigate('/admin')}
                />
                <UserProfileMenu currentUser={currentUser} onLogout={onLogout} />
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleNavigate('/login')}
                className="px-3.5 py-1.5 rounded-xl bg-[#22d3ee] hover:bg-[#4cd7f6] text-[#0b1326] text-xs font-bold transition-all duration-200 whitespace-nowrap"
              >
                Login
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 w-full min-w-0 box-border overflow-x-clip p-4 sm:p-6 lg:p-8">
          <div className="w-full min-w-0 max-w-full box-border">{children}</div>
        </main>

        {/* Quiet Footer */}
        <footer className="mt-auto px-4 sm:px-6 lg:px-8 py-5 border-t border-white/[0.06] flex flex-col sm:flex-row justify-between items-center gap-3 text-[10px] uppercase tracking-widest text-slate-500 box-border">
          <div>&copy; {new Date().getFullYear()} UA GEN. All rights reserved.</div>
          <div className="flex items-center gap-4">
            {!currentUser && (
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleNavigate('/login')}
                  className="text-slate-400 hover:text-[#22d3ee] transition-colors"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() =>
                    navigate('/login', { state: { initialTab: 'register' } })
                  }
                  className="text-slate-400 hover:text-[#a78bfa] transition-colors"
                >
                  Sign Up
                </button>
              </div>
            )}
            <span>
              Made by{' '}
              <a
                href="https://t.me/M_MuiN"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#22d3ee] font-bold hover:text-[#4cd7f6] transition-colors"
              >
                @M_MuiN
              </a>
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
