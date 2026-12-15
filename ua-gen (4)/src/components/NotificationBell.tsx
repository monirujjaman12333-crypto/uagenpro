import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Bell, UserCheck, Clock, ArrowRight, ShieldAlert, CheckCircle2, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface PendingUser {
  uid: string;
  name: string;
  email: string;
  createdAt: string;
  status: string;
  role: string;
}

interface NotificationBellProps {
  currentUser: { uid?: string; name: string; email: string; role: string } | null;
  onNavigateToAdmin?: () => void;
}

export default function NotificationBell({ currentUser, onNavigateToAdmin }: NotificationBellProps) {
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hasNewAlert, setHasNewAlert] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  // Only show for Admin or Sub-Admin
  const isAdminOrSubAdmin = currentUser && (currentUser.role === 'admin' || currentUser.role === 'sub-admin');

  // Real-time listener for pending users
  useEffect(() => {
    if (!isAdminOrSubAdmin) return;

    const q = query(collection(db, 'users'), where('status', '==', 'pending'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const pendingList: PendingUser[] = [];
      snapshot.forEach((doc) => {
        pendingList.push(doc.data() as PendingUser);
      });

      // Sort newest registration first
      pendingList.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
      
      // If new pending items detected compared to previous count
      if (pendingList.length > 0) {
        setHasNewAlert(true);
      } else {
        setHasNewAlert(false);
      }

      setPendingUsers(pendingList);
    }, (error) => {
      console.error('Error listening to pending users for notifications:', error);
    });

    return () => unsubscribe();
  }, [isAdminOrSubAdmin]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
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

  if (!isAdminOrSubAdmin) {
    return null;
  }

  const formatRelativeTime = (isoString?: string) => {
    if (!isoString) return 'Recently';
    try {
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMin = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMin / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMin < 1) return 'Just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      return `${diffDays}d ago`;
    } catch {
      return 'Recently';
    }
  };

  const handleGoToAdmin = () => {
    setIsOpen(false);
    if (onNavigateToAdmin) {
      onNavigateToAdmin();
    } else {
      navigate('/admin');
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          setHasNewAlert(false);
        }}
        className={`relative p-2 rounded-xl border transition-all active:scale-95 flex items-center justify-center ${
          pendingUsers.length > 0
            ? 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.2)]'
            : 'bg-white/5 border-white/10 text-[#c2c6d6] hover:bg-white/10 hover:text-white'
        }`}
        title={pendingUsers.length > 0 ? `${pendingUsers.length} Pending User Registrations` : 'No new notifications'}
        aria-label="Notifications"
      >
        <Bell className={`w-4 h-4 ${pendingUsers.length > 0 ? 'animate-[swing_2s_ease-in-out_infinite]' : ''}`} />
        
        {/* Unread Count Badge */}
        {pendingUsers.length > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gradient-to-r from-red-500 to-amber-500 px-1 text-[10px] font-black text-white shadow-[0_0_10px_rgba(239,68,68,0.7)] ring-2 ring-[#0b1326] animate-pulse">
            {pendingUsers.length > 9 ? '9+' : pendingUsers.length}
          </span>
        )}
      </button>

      {/* Notification Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 rounded-2xl bg-[#0b1326]/95 backdrop-blur-xl border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.8)] z-50 overflow-hidden text-left animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 bg-white/[0.02]">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                  Registration Alerts
                </h4>
                <p className="text-[10px] text-[#c2c6d6]/60">
                  {pendingUsers.length} awaiting your approval
                </p>
              </div>
            </div>

            {pendingUsers.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {pendingUsers.length} Pending
              </span>
            )}
          </div>

          {/* List of Pending Users */}
          <div className="max-h-72 overflow-y-auto divide-y divide-white/5 scrollbar-thin scrollbar-thumb-white/10">
            {pendingUsers.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-white">All caught up!</p>
                <p className="text-xs text-[#c2c6d6]/60 mt-1 max-w-[200px]">
                  No new user registrations waiting for approval at this moment.
                </p>
              </div>
            ) : (
              pendingUsers.map((user) => (
                <div
                  key={user.uid}
                  className="p-3.5 hover:bg-white/[0.04] transition-colors flex items-start justify-between gap-3 group"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/20 border border-amber-500/30 text-amber-300 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-white truncate max-w-[150px] sm:max-w-[180px]">
                          {user.name || 'New User'}
                        </p>
                        <span className="text-[9px] font-semibold px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/20">
                          New
                        </span>
                      </div>
                      <p className="text-[11px] text-[#c2c6d6]/70 truncate max-w-[160px] sm:max-w-[200px]">
                        {user.email}
                      </p>
                      <div className="flex items-center gap-1 text-[10px] text-[#c2c6d6]/50 mt-1 font-mono">
                        <Clock className="w-3 h-3 text-[#c2c6d6]/40" />
                        <span>{formatRelativeTime(user.createdAt)}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={handleGoToAdmin}
                    className="shrink-0 p-1.5 rounded-lg bg-[#22d3ee]/10 text-[#22d3ee] hover:bg-[#22d3ee] hover:text-[#0b1326] transition-all text-xs font-semibold flex items-center gap-1 group/btn"
                    title="Review & Approve"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline text-[10px]">Approve</span>
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Footer Action */}
          <div className="p-3 border-t border-white/10 bg-white/[0.01]">
            <button
              onClick={handleGoToAdmin}
              className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-[#22d3ee] to-[#3b82f6] text-[#0b1326] font-bold text-xs hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(34,211,238,0.3)]"
            >
              <span>Manage in Admin Panel</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
