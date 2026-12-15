import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AppUser } from '../types';
import { getUserExpiryDetails, formatUserDate } from '../utils/userStatus';
import { 
  User, 
  Clock, 
  Crown, 
  Calendar, 
  ShieldCheck, 
  ShieldAlert,
  Sparkles, 
  ExternalLink, 
  ChevronDown, 
  Send, 
  CheckCircle2, 
  AlertTriangle,
  LogOut,
  Zap,
  ArrowRight,
  Layout,
  Coins
} from 'lucide-react';

interface UserProfileMenuProps {
  currentUser: AppUser | { uid?: string; name: string; email: string; role: string; status?: string; expiryDate?: string; durationDays?: number | string; approvedAt?: string; createdAt?: string } | null;
  onLogout?: () => void;
}

export default function UserProfileMenu({ currentUser, onLogout }: UserProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminView = location.pathname === '/admin';

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  if (!currentUser) return null;

  const appUser = currentUser as AppUser;
  const expiryDetails = getUserExpiryDetails(appUser);

  // Calculate days remaining number for color coding
  let remainingDaysNumber: number | null = null;
  if (!expiryDetails.isLifetime && !expiryDetails.isSuperAdmin && appUser.expiryDate) {
    const expiryTime = new Date(appUser.expiryDate).getTime();
    if (!isNaN(expiryTime)) {
      remainingDaysNumber = Math.max(0, Math.ceil((expiryTime - Date.now()) / (1000 * 60 * 60 * 24)));
    }
  }

  // Get badge color styling based on validity
  const getBadgeStyle = () => {
    if (expiryDetails.isLifetime || expiryDetails.isSuperAdmin) {
      return 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300';
    }
    if (remainingDaysNumber !== null) {
      if (remainingDaysNumber <= 3) {
        return 'bg-rose-500/15 border-rose-500/30 text-rose-300 animate-pulse';
      }
      if (remainingDaysNumber <= 7) {
        return 'bg-amber-500/15 border-amber-500/30 text-amber-300';
      }
    }
    return 'bg-[#22d3ee]/15 border-[#22d3ee]/30 text-[#22d3ee]';
  };

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button in Header */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs transition-all active:scale-95 group shadow-sm"
        title="View Profile & Account Expiry Details"
        id="account-menu-button"
      >
        <div className="w-5 h-5 rounded-lg bg-gradient-to-br from-[#22d3ee]/30 to-[#3b82f6]/30 border border-[#22d3ee]/30 flex items-center justify-center text-[#22d3ee] font-bold text-[11px] shrink-0">
          {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
        </div>

        <div className="flex flex-col text-left">
          <div className="flex items-center gap-1.5">
            <span className="text-white font-semibold text-xs truncate max-w-[90px] sm:max-w-[120px]">
              {currentUser.name}
            </span>
            <ChevronDown className={`w-3 h-3 text-[#c2c6d6]/60 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
          </div>

          {/* Expiry / Role mini status */}
          <div className="flex items-center gap-1 mt-0.5">
            {expiryDetails.isLifetime || expiryDetails.isSuperAdmin ? (
              <span className="text-[9px] font-bold text-emerald-400 flex items-center gap-0.5">
                <Crown className="w-2.5 h-2.5 text-amber-400" />
                Lifetime
              </span>
            ) : (
              <span className={`text-[9px] font-bold flex items-center gap-0.5 ${
                remainingDaysNumber !== null && remainingDaysNumber <= 3 
                  ? 'text-rose-400' 
                  : remainingDaysNumber !== null && remainingDaysNumber <= 7 
                    ? 'text-amber-400' 
                    : 'text-[#22d3ee]'
              }`}>
                <Clock className="w-2.5 h-2.5" />
                {remainingDaysNumber !== null ? `${remainingDaysNumber}d left` : 'Active'}
              </span>
            )}
          </div>
        </div>
      </button>

      {/* Profile & Expiration Dropdown Modal */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-88 rounded-2xl bg-[#0b1326]/95 backdrop-blur-xl border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.85)] z-50 overflow-hidden text-left animate-in fade-in zoom-in-95 duration-150">
          {/* Header Banner */}
          <div className="p-4 bg-gradient-to-r from-white/[0.04] to-white/[0.01] border-b border-white/10 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-[#22d3ee]/10 to-transparent rounded-full filter blur-xl pointer-events-none" />

            <div className="flex items-start gap-3 relative z-10">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#22d3ee] to-[#3b82f6] p-0.5 shadow-[0_4px_14px_rgba(34,211,238,0.4)] shrink-0">
                <div className="w-full h-full bg-[#0b1326] rounded-[14px] flex items-center justify-center font-bold text-white text-lg">
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-white truncate">
                    {currentUser.name}
                  </h4>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border ${
                    currentUser.role === 'admin' 
                      ? 'bg-purple-500/20 text-purple-300 border-purple-500/30' 
                      : currentUser.role === 'sub-admin'
                        ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                  }`}>
                    {currentUser.role}
                  </span>
                </div>
                <p className="text-xs text-[#c2c6d6]/70 truncate mt-0.5">
                  {currentUser.email}
                </p>
              </div>
            </div>
          </div>

          {/* Account Details Body */}
          <div className="p-4 space-y-3">
            {/* Expiry Card Highlight */}
            <div className={`p-3.5 rounded-xl border ${getBadgeStyle()} space-y-2 relative overflow-hidden`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-xs uppercase tracking-wider">
                  {expiryDetails.isLifetime || expiryDetails.isSuperAdmin ? (
                    <>
                      <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Lifetime Access</span>
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>Account Validity</span>
                    </>
                  )}
                </div>

                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-black/30 backdrop-blur-sm border border-white/10">
                  {expiryDetails.remainingText}
                </span>
              </div>

              {/* Expiry Date Display */}
              <div className="pt-1 border-t border-white/10">
                <div className="text-[11px] text-[#c2c6d6]/80 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 opacity-70" />
                    Expire Date:
                  </span>
                  <span className="font-mono font-bold text-white text-xs">
                    {expiryDetails.formattedExpiry}
                  </span>
                </div>
              </div>

              {/* Progress Bar for Remaining Days (if not lifetime) */}
              {!expiryDetails.isLifetime && !expiryDetails.isSuperAdmin && remainingDaysNumber !== null && (
                <div className="space-y-1 pt-1">
                  <div className="w-full bg-black/40 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-500 ${
                        remainingDaysNumber <= 3 
                          ? 'bg-rose-500' 
                          : remainingDaysNumber <= 7 
                            ? 'bg-amber-500' 
                            : 'bg-[#22d3ee]'
                      }`}
                      style={{ 
                        width: `${Math.min(100, Math.max(5, (remainingDaysNumber / (Number(appUser.durationDays) || 30)) * 100))}%` 
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Additional Info Rows */}
            <div className="bg-white/[0.02] border border-white/5 rounded-xl p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between text-[#c2c6d6]/70">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Account Status:
                </span>
                <span className="font-semibold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Active
                </span>
              </div>

              {appUser.approvedAt && (
                <div className="flex items-center justify-between text-[#c2c6d6]/70">
                  <span>Approved Date:</span>
                  <span className="text-white font-mono text-[11px]">
                    {formatUserDate(appUser.approvedAt)}
                  </span>
                </div>
              )}

              {appUser.durationDays && appUser.durationDays !== 'lifetime' && (
                <div className="flex items-center justify-between text-[#c2c6d6]/70">
                  <span>Package Duration:</span>
                  <span className="text-white font-semibold">
                    {appUser.durationDays} Days Plan
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between text-[#c2c6d6]/70 pt-1 border-t border-white/5">
                <span className="flex items-center gap-1.5">
                  <Coins
                    className={`w-3.5 h-3.5 ${
                      appUser.role === 'admin' || (typeof appUser.credits === 'number' && appUser.credits > 0)
                        ? 'text-emerald-400'
                        : 'text-red-400'
                    }`}
                  />
                  UA Credits:
                </span>
                <span
                  className={`font-mono font-bold ${
                    appUser.role === 'admin' || (typeof appUser.credits === 'number' && appUser.credits > 0)
                      ? 'text-emerald-300'
                      : 'text-red-300'
                  }`}
                >
                  {appUser.role === 'admin'
                    ? '∞ Unlimited'
                    : `${typeof appUser.credits === 'number' ? appUser.credits : 0} Credits`}
                </span>
              </div>
            </div>

            {/* Admin Panel Action Button (for Admin and Sub-Admin) */}
            {(currentUser.role === 'admin' || currentUser.role === 'sub-admin') && (
              <button
                onClick={() => {
                  setIsOpen(false);
                  if (isAdminView) {
                    navigate('/tools');
                  } else {
                    navigate('/admin');
                  }
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 hover:border-purple-500/50 text-purple-200 transition-all group/admin active:scale-98 shadow-[0_0_15px_rgba(168,85,247,0.15)]"
                id="account-admin-panel-btn"
              >
                <div className="flex items-center gap-2">
                  <div className="p-1 rounded-lg bg-purple-500/20 text-purple-300 group-hover/admin:scale-110 transition-transform">
                    <ShieldAlert className="w-4 h-4 text-purple-400" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-white">
                      {isAdminView ? 'Switch to Tool Panel' : 'Admin Panel'}
                    </p>
                    <p className="text-[10px] text-purple-300/70">
                      {isAdminView ? 'Return to User Tools' : 'Manage Users, Codes & Approvals'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-purple-400 group-hover/admin:translate-x-1 transition-transform" />
              </button>
            )}

            {/* Telegram Support & Renewal Button */}
            <a
              href="https://t.me/M_MuiN"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between p-2.5 rounded-xl bg-gradient-to-r from-[#229ED9]/10 to-[#22d3ee]/10 border border-[#229ED9]/30 hover:border-[#229ED9]/50 text-white hover:text-cyan-200 transition-all group/tg"
            >
              <div className="flex items-center gap-2">
                <div className="p-1 rounded-lg bg-[#229ED9]/20 text-[#229ED9] group-hover/tg:scale-110 transition-transform">
                  <Send className="w-3.5 h-3.5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">Renew or Extend Access</p>
                  <p className="text-[10px] text-[#c2c6d6]/60">Contact Admin on Telegram (@M_MuiN)</p>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#229ED9]" />
            </a>
          </div>

          {/* Footer with Logout */}
          {onLogout && (
            <div className="p-3 border-t border-white/10 bg-white/[0.01]">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onLogout();
                }}
                className="w-full py-2 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-bold text-xs transition-all flex items-center justify-center gap-1.5 active:scale-98"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
