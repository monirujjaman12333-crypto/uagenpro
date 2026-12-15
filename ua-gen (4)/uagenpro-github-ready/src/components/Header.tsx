/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Layers } from 'lucide-react';
import NewsTicker from './NewsTicker';
import NotificationBell from './NotificationBell';
import UserProfileMenu from './UserProfileMenu';
import { useNavigate, useLocation } from 'react-router-dom';

interface HeaderProps {
  currentUser: { name: string; email: string; role: string } | null;
  isAdminView?: boolean;
  onToggleAdminView?: () => void;
  onLogout: () => void;
  onLogoClick?: () => void;
}

export default function Header({
  currentUser,
  isAdminView: propIsAdminView,
  onToggleAdminView,
  onLogout,
  onLogoClick,
}: HeaderProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminView = propIsAdminView !== undefined ? propIsAdminView : location.pathname === '/admin';
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 w-full z-40 flex flex-col transition-colors duration-200 ${
        isScrolled || currentUser ? 'bg-[#0b1326]' : 'bg-transparent'
      }`}
    >
      {/* Main Header Container */}
      <div className="flex items-center justify-between px-4 md:px-8 h-18 w-full max-w-7xl mx-auto relative gap-8">
        
        {/* Branding (Left) */}
        <div 
          onClick={() => {
            if (onLogoClick) {
              onLogoClick();
            } else {
              navigate('/');
            }
          }}
          className="flex items-center gap-3 group transition-all cursor-pointer hover:opacity-90 relative z-10 shrink-0"
        >
          {/* Logo Icon with gradient, rounded corners, glow, and scale-up hover */}
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#22d3ee] via-[#3b82f6] to-[#8b5cf6] shadow-[0_0_15px_rgba(99,102,241,0.4)] transition-all duration-300 group-hover:scale-105 active:scale-95">
            <Layers className="w-4.5 h-4.5 text-white" />
          </div>
          <div className="flex items-center hidden sm:block">
            <h1 className="text-xl font-extrabold tracking-widest leading-tight flex items-center gap-1.5 filter drop-shadow-[0_0_8px_rgba(34,211,238,0.65)] group-hover:drop-shadow-[0_0_16px_rgba(139,92,246,0.85)] transition-all duration-300 select-none whitespace-nowrap">
              <span className="text-white">UA</span>
              <span className="bg-gradient-to-r from-[#22d3ee] to-[#a78bfa] bg-clip-text text-transparent">GEN</span>
            </h1>
          </div>
        </div>

        {/* Desktop News Ticker (Middle of Header - uses flex-1 to take available space) */}
        {currentUser ? (
          <div className="hidden lg:flex flex-1 justify-center items-center pointer-events-auto z-10 overflow-hidden px-4">
            <div className="w-full max-w-4xl">
              <NewsTicker layoutMode="desktop-inline" />
            </div>
          </div>
        ) : (
          /* Navigation Menu (Middle of Header) - Only for public pages (not logged in) */
          location.pathname !== '/login' && (
            <div className="hidden md:flex flex-1 justify-center items-center pointer-events-auto z-10">
              <nav className="flex items-center gap-9 px-6 py-2">
                <button 
                  onClick={() => {
                    if (location.pathname === '/') window.scrollTo({ top: 0, behavior: 'smooth' });
                    else navigate('/');
                  }} 
                  className="group relative text-sm font-semibold text-white hover:text-[#22d3ee] transition-colors active:scale-95 whitespace-nowrap shrink-0"
                >
                  Home
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-[#22d3ee] transition-all duration-300 group-hover:w-full"></span>
                </button>
                <button 
                  onClick={() => {
                    if (location.pathname === '/') {
                      document.getElementById('tools-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                      navigate('/');
                      setTimeout(() => document.getElementById('tools-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
                    }
                  }} 
                  className="group relative text-sm font-semibold text-white/90 hover:text-[#22d3ee] transition-colors active:scale-95 whitespace-nowrap shrink-0"
                >
                  Tools
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-[#22d3ee] transition-all duration-300 group-hover:w-full"></span>
                </button>
                <button 
                  onClick={() => {
                    if (location.pathname === '/') {
                      document.getElementById('features')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    } else {
                      navigate('/');
                      setTimeout(() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
                    }
                  }} 
                  className="group relative text-sm font-semibold text-white/90 hover:text-[#22d3ee] transition-colors active:scale-95 whitespace-nowrap shrink-0"
                >
                  Features
                  <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-[#22d3ee] transition-all duration-300 group-hover:w-full"></span>
                </button>
              </nav>
            </div>
          )
        )}

        {/* Mobile/Tablet filler when no middle content */}
        <div className="flex-1 md:hidden"></div>

        {/* Utility Actions (Right) */}
        {currentUser ? (
          <div className="flex items-center gap-2 sm:gap-3 relative z-10 shrink-0">
            {/* Notification Bell (for Admin and Sub-Admin) */}
            <NotificationBell 
              currentUser={currentUser} 
              onNavigateToAdmin={() => {
                if (location.pathname !== '/admin') {
                  navigate('/admin');
                }
              }}
            />

            {/* Account / User Profile Menu Button (includes Admin Panel option inside) */}
            <UserProfileMenu currentUser={currentUser} onLogout={onLogout} />
          </div>
        ) : (
          location.pathname !== '/login' && (
            <div className="flex items-center gap-2.5 shrink-0">
              <button 
                onClick={() => navigate('/login')}
                className="px-5 py-2 rounded-full border border-white/15 bg-white/[0.04] text-white hover:bg-white/[0.1] hover:border-white/25 transition-all text-sm font-semibold whitespace-nowrap shrink-0"
              >
                Login
              </button>
              <button 
                onClick={() => navigate('/login', { state: { initialTab: 'register' } })}
                className="px-5 py-2 rounded-full bg-[#22d3ee] text-[#0b1326] hover:bg-[#4cd7f6] transition-all text-sm font-bold shadow-[0_0_15px_rgba(34,211,238,0.35)] whitespace-nowrap shrink-0"
              >
                Sign Up
              </button>
            </div>
          )
        )}
      </div>

      {/* Mobile News Ticker (Directly attached below main Header on mobile/tablet) */}
      {currentUser && (
        <NewsTicker layoutMode="mobile-bar" />
      )}
    </header>
  );
}
