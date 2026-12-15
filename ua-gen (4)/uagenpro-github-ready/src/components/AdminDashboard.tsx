import React, { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  onSnapshot, 
  doc, 
  updateDoc, 
  deleteDoc,
  setDoc,
  serverTimestamp,
  runTransaction
} from 'firebase/firestore';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut as authSignOut } from 'firebase/auth';
import { db, firebaseConfig } from '../lib/firebase';
import { AppUser } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  UserCheck, 
  UserX, 
  Trash2, 
  Check, 
  X, 
  AlertTriangle, 
  Loader2, 
  Calendar,
  Mail,
  ShieldAlert,
  Search,
  ShieldCheck,
  UserCheck2,
  UserPlus,
  Plus,
  Lock,
  User,
  Megaphone,
  Save,
  Clock,
  RefreshCw,
  Infinity as InfinityIcon,
  Ban,
  RotateCcw,
  Coins,
  Minus
} from 'lucide-react';
import ApproveDurationModal from './ApproveDurationModal';
import { getUserExpiryDetails, formatUserDate } from '../utils/userStatus';

interface AdminDashboardProps {
  currentUser: { uid: string; name: string; email: string; role: string } | null;
  onBackToApp?: () => void;
  showToast: (message: string, type: 'success' | 'info' | 'error') => void;
}

type AdminTab = 'pending' | 'approved' | 'rejected' | 'banned';

export default function AdminDashboard({ currentUser, onBackToApp, showToast }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('pending');
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<AppUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Duration Modal State (Approve / Renew)
  const [durationModalUser, setDurationModalUser] = useState<AppUser | null>(null);
  const [durationModalMode, setDurationModalMode] = useState<'approve' | 'renew'>('approve');
  const [isDurationModalOpen, setIsDurationModalOpen] = useState(false);

  // New Sub-Admin creation state
  const [showAddSubAdminModal, setShowAddSubAdminModal] = useState(false);
  const [newSubAdminName, setNewSubAdminName] = useState('');
  const [newSubAdminEmail, setNewSubAdminEmail] = useState('');
  const [newSubAdminPassword, setNewSubAdminPassword] = useState('');
  const [isCreatingSubAdmin, setIsCreatingSubAdmin] = useState(false);

  // User Credits Management Modal State
  const [creditModalUser, setCreditModalUser] = useState<AppUser | null>(null);
  const [creditActionMode, setCreditActionMode] = useState<'add' | 'remove'>('add');
  const [creditAmountInput, setCreditAmountInput] = useState<string>('100');
  const [isUpdatingCredits, setIsUpdatingCredits] = useState<boolean>(false);

  // News Ticker states
  const [tickerText, setTickerText] = useState('');
  const [tickerEnabled, setTickerEnabled] = useState(false);
  const [isSavingTicker, setIsSavingTicker] = useState(false);

  // Load current ticker settings from Firestore on mount
  useEffect(() => {
    const tickerRef = doc(db, 'settings', 'ticker');
    const unsubscribe = onSnapshot(tickerRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setTickerText(data.text || '');
        setTickerEnabled(!!data.enabled);
      }
    }, (error) => {
      console.error('Error fetching ticker in admin:', error);
    });
    return () => unsubscribe();
  }, []);

  const handleSaveTicker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    
    setIsSavingTicker(true);
    try {
      const tickerRef = doc(db, 'settings', 'ticker');
      await setDoc(tickerRef, {
        text: tickerText.trim(),
        enabled: tickerEnabled,
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid
      });
      showToast('News Ticker updated successfully!', 'success');
    } catch (error: any) {
      console.error('Error saving ticker:', error);
      showToast('Failed to save News Ticker!', 'error');
    } finally {
      setIsSavingTicker(false);
    }
  };

  // Load all users from Firestore
  useEffect(() => {
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersList: AppUser[] = [];
      snapshot.forEach((doc) => {
        usersList.push(doc.data() as AppUser);
      });
      // Sort by creation date (newest first)
      usersList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setUsers(usersList);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching users: ", error);
      showToast("Failed to load user list!", "error");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleOpenApproveModal = (user: AppUser) => {
    setDurationModalUser(user);
    setDurationModalMode('approve');
    setIsDurationModalOpen(true);
  };

  const handleOpenRenewModal = (user: AppUser) => {
    setDurationModalUser(user);
    setDurationModalMode('renew');
    setIsDurationModalOpen(true);
  };

  const handleConfirmDuration = async (user: AppUser, duration: number | 'lifetime', expiryIso: string) => {
    try {
      const userRef = doc(db, 'users', user.uid);
      const nowIso = new Date().toISOString();
      const updatePayload: Partial<AppUser> = {
        status: 'approved',
        approvedAt: user.approvedAt || nowIso,
        expiryDate: expiryIso,
        durationDays: duration,
        lastRenewedAt: nowIso
      };
      await updateDoc(userRef, updatePayload);
      const durationText = duration === 'lifetime' ? 'Lifetime Access' : `${duration} Days`;
      showToast(
        durationModalMode === 'approve'
          ? `${user.name}'s account approved successfully for ${durationText}!`
          : `${user.name}'s account renewed successfully for ${durationText}!`,
        'success'
      );
    } catch (error) {
      console.error(error);
      showToast(`Failed to ${durationModalMode} user account!`, 'error');
      throw error;
    }
  };

  const handleReject = async (userUid: string, userName: string) => {
    try {
      const userRef = doc(db, 'users', userUid);
      await updateDoc(userRef, { status: 'rejected' });
      showToast(`${userName}'s account request has been rejected!`, 'info');
    } catch (error) {
      console.error(error);
      showToast('Failed to reject account request!', 'error');
    }
  };

  const handleBanUser = async (user: AppUser) => {
    if (user.role === 'admin' || user.email === 'mdmuinali2006@gmail.com') {
      showToast('Super Admin account cannot be banned!', 'error');
      return;
    }
    if (user.uid === currentUser?.uid) {
      showToast('You cannot ban your own account!', 'error');
      return;
    }
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        status: 'banned',
        bannedAt: new Date().toISOString()
      });
      showToast(`${user.name} has been banned!`, 'error');
    } catch (error) {
      console.error(error);
      showToast('Failed to ban user!', 'error');
    }
  };

  const handleUnbanUser = async (user: AppUser) => {
    try {
      const userRef = doc(db, 'users', user.uid);
      const nowIso = new Date().toISOString();
      await updateDoc(userRef, {
        status: 'approved',
        approvedAt: user.approvedAt || nowIso,
        expiryDate: user.expiryDate || 'lifetime',
        durationDays: user.durationDays || 'lifetime'
      });
      showToast(`${user.name} has been unbanned and restored!`, 'success');
    } catch (error) {
      console.error(error);
      showToast('Failed to unban user!', 'error');
    }
  };

  const handleUpdateRole = async (userUid: string, newRole: 'user' | 'sub-admin', userName: string) => {
    try {
      const userRef = doc(db, 'users', userUid);
      await updateDoc(userRef, { role: newRole });
      showToast(`${userName}'s role has been successfully changed to ${newRole === 'sub-admin' ? 'Sub-Admin' : 'User'}!`, 'success');
    } catch (error) {
      console.error(error);
      showToast('Failed to update user role!', 'error');
    }
  };

  const handleOpenCreditsModal = (user: AppUser, mode: 'add' | 'remove' = 'add') => {
    setCreditModalUser(user);
    setCreditActionMode(mode);
    setCreditAmountInput(mode === 'add' ? '100' : '50');
  };

  const handleConfirmCreditChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creditModalUser) return;

    const amount = parseInt(creditAmountInput, 10);
    if (isNaN(amount) || amount <= 0) {
      showToast('Please enter a valid positive credit amount!', 'error');
      return;
    }

    setIsUpdatingCredits(true);
    try {
      const userRef = doc(db, 'users', creditModalUser.uid);
      const nextBalance = await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(userRef);
        if (!snap.exists()) {
          throw new Error('User document not found.');
        }
        const currentCredits =
          typeof snap.data()?.credits === 'number' ? snap.data()!.credits : 0;
        const computed =
          creditActionMode === 'add'
            ? currentCredits + amount
            : Math.max(0, currentCredits - amount);
        transaction.update(userRef, { credits: computed });
        return computed;
      });

      showToast(
        creditActionMode === 'add'
          ? `Added ${amount} credits to ${creditModalUser.name} (New balance: ${nextBalance})`
          : `Removed credits from ${creditModalUser.name} (New balance: ${nextBalance})`,
        creditActionMode === 'add' ? 'success' : 'info'
      );
      setCreditModalUser(null);
    } catch (error: any) {
      console.error('Credit update error:', error);
      showToast(error?.message || 'Failed to update user credits!', 'error');
    } finally {
      setIsUpdatingCredits(false);
    }
  };

  const handleDeleteClick = (user: AppUser) => {
    setConfirmDeleteUser(user);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteUser) return;
    setIsDeleting(true);
    try {
      const userRef = doc(db, 'users', confirmDeleteUser.uid);
      await deleteDoc(userRef);
      showToast(`${confirmDeleteUser.name}'s account has been successfully deleted!`, 'success');
      setConfirmDeleteUser(null);
    } catch (error) {
      console.error(error);
      showToast('Failed to delete user!', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreateSubAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubAdminName.trim() || !newSubAdminEmail.trim() || !newSubAdminPassword) {
      showToast('All fields are required!', 'error');
      return;
    }
    if (newSubAdminPassword.length < 6) {
      showToast('Password must be at least 6 characters long!', 'error');
      return;
    }
    setIsCreatingSubAdmin(true);
    try {
      // 1. Create a secondary Firebase app instance to register without logging out the Super-Admin
      let secondaryApp;
      const secondaryAppName = 'SubAdminCreatorInstance';
      const existingApps = getApps();
      const appExists = existingApps.find(app => app.name === secondaryAppName);
      if (appExists) {
        secondaryApp = appExists;
      } else {
        secondaryApp = initializeApp(firebaseConfig, secondaryAppName);
      }
      
      const secondaryAuth = getAuth(secondaryApp);
      const formattedEmail = newSubAdminEmail.trim().toLowerCase();
      
      // 2. Register user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(secondaryAuth, formattedEmail, newSubAdminPassword);
      const user = userCredential.user;
      
      // 3. Immediately sign them out of the secondary auth instance
      await authSignOut(secondaryAuth);
      
      // 4. Create approved sub-admin profile in Firestore (with lifetime validity)
      const nowIso = new Date().toISOString();
      const newUserData: AppUser = {
        uid: user.uid,
        name: newSubAdminName.trim(),
        email: formattedEmail,
        status: 'approved',
        role: 'sub-admin',
        createdAt: nowIso,
        approvedAt: nowIso,
        expiryDate: 'lifetime',
        durationDays: 'lifetime',
        credits: 0
      };
      
      await setDoc(doc(db, 'users', user.uid), newUserData);
      
      showToast(`Sub-Admin account for ${newSubAdminName.trim()} created successfully!`, 'success');
      
      // Reset form states and close modal
      setNewSubAdminName('');
      setNewSubAdminEmail('');
      setNewSubAdminPassword('');
      setShowAddSubAdminModal(false);
    } catch (error: any) {
      console.error('Error creating sub-admin:', error);
      let errMsg = 'Failed to create Sub-Admin!';
      if (error.code === 'auth/email-already-in-use') {
        errMsg = 'This email is already registered!';
      } else if (error.code === 'auth/invalid-email') {
        errMsg = 'Invalid email address!';
      } else if (error.code === 'auth/weak-password') {
        errMsg = 'Password is too weak!';
      }
      showToast(errMsg, 'error');
    } finally {
      setIsCreatingSubAdmin(false);
    }
  };

  // Filter users based on active tab and search query
  const filteredUsers = users.filter((user) => {
    // For approved tab, include approved status (or expired if previously approved)
    let matchesTab = false;
    if (activeTab === 'approved') {
      matchesTab = user.status === 'approved' || user.status === 'expired';
    } else if (activeTab === 'pending') {
      matchesTab = user.status === 'pending';
    } else if (activeTab === 'rejected') {
      matchesTab = user.status === 'rejected';
    } else if (activeTab === 'banned') {
      matchesTab = user.status === 'banned';
    }
    
    const matchesSearch = 
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  const approvedUsersCount = users.filter(u => u.status === 'approved' || u.status === 'expired').length;
  const pendingUsersCount = users.filter(u => u.status === 'pending').length;
  const rejectedUsersCount = users.filter(u => u.status === 'rejected').length;
  const bannedUsersCount = users.filter(u => u.status === 'banned').length;

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return isoString;
    }
  };

  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto">
      {/* Header Info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
            <ShieldAlert className="w-7 h-7 text-[#22d3ee] shadow-[0_0_15px_rgba(34,211,238,0.2)]" />
            Admin Dashboard
          </h2>
          <p className="text-xs text-[#c2c6d6]/60 mt-1">
            Manage user registration requests, approve, reject, delete accounts, and assign roles.
          </p>
        </div>
        <div className="flex items-center gap-3 self-start md:self-auto">
          {currentUser?.role === 'admin' && (
            <button
              onClick={() => setShowAddSubAdminModal(true)}
              className="px-4 py-2 rounded-xl bg-[#22d3ee]/10 hover:bg-[#22d3ee]/20 text-[#22d3ee] border border-[#22d3ee]/25 transition-all text-xs font-bold font-mono uppercase tracking-wider flex items-center gap-1.5"
            >
              <UserPlus className="w-4 h-4" />
              Add Sub-Admin
            </button>
          )}
          {onBackToApp && (
            <button
              onClick={onBackToApp}
              className="px-4 py-2 rounded-xl bg-white/5 text-[#22d3ee] border border-[#22d3ee]/20 hover:bg-[#22d3ee]/10 transition-colors text-xs font-bold font-mono uppercase tracking-wider"
            >
              Back to App
            </button>
          )}
        </div>
      </div>

      {/* News Ticker / Announcement Configuration Card */}
      <div className="bg-[#11192e]/80 border border-white/10 p-5 rounded-2xl mb-8 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[#22d3ee]/10 text-[#22d3ee] border border-[#22d3ee]/20 shadow-[0_0_15px_rgba(34,211,238,0.1)]">
              <Megaphone className="w-5 h-5 text-[#22d3ee]" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-white tracking-wide">
                Global News Ticker / Announcements
              </h3>
              <p className="text-[11px] text-[#c2c6d6]/60 mt-0.5">
                Broadcast scrolling alerts and marquee messages instantly across all user workspaces in real-time. Supports emojis, Bengali, and English.
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          <div className="flex items-center gap-3 bg-white/5 border border-white/5 px-3 py-1.5 rounded-xl self-start md:self-auto">
            <span className="text-xs font-semibold text-white/80">Status:</span>
            <span className={`text-[10px] font-bold font-mono uppercase px-2 py-0.5 rounded ${tickerEnabled ? 'bg-[#10b981]/20 text-[#10b981] border border-[#10b981]/20' : 'bg-red-500/20 text-red-400 border border-red-500/20'}`}>
              {tickerEnabled ? 'Enabled' : 'Disabled'}
            </span>
            <button
              type="button"
              onClick={() => setTickerEnabled(!tickerEnabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${tickerEnabled ? 'bg-[#22d3ee]' : 'bg-white/10'}`}
              title={tickerEnabled ? "Disable News Ticker" : "Enable News Ticker"}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-[#0b1326] shadow ring-0 transition duration-200 ease-in-out ${tickerEnabled ? 'translate-x-5' : 'translate-x-0'}`}
              />
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveTicker} className="space-y-4">
          <div>
            <textarea
              value={tickerText}
              onChange={(e) => setTickerText(e.target.value)}
              placeholder="Type your announcement marquee text here... e.g. 📢 PixelConvert is now fully rebranded as ImageConvert! New compression formats added. 🚀 ❤️"
              rows={2}
              maxLength={1000}
              className="w-full p-3 bg-[#0b1326]/50 border border-white/10 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#22d3ee] transition-all resize-y font-medium leading-relaxed"
            />
            <div className="flex justify-between items-center mt-1.5 text-[10px] text-[#c2c6d6]/40 font-mono">
              <span>Characters: {tickerText.length} / 1000</span>
              <span>Bengal / English & Emojis are supported</span>
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-white/5">
            <button
              type="submit"
              disabled={isSavingTicker}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#22d3ee] to-[#3b82f6] text-white hover:opacity-95 transition-all text-xs font-bold font-mono uppercase tracking-wider flex items-center gap-1.5 shadow-[0_2px_8px_rgba(34,211,238,0.2)] disabled:opacity-50"
            >
              {isSavingTicker ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving config...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Save Announcement
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#11192e]/80 border border-white/10 p-4 rounded-2xl mb-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
        <div className="grid grid-cols-2 md:flex gap-2 p-1 bg-white/5 rounded-xl self-start w-full md:w-auto">
          <button
            onClick={() => setActiveTab('pending')}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-all shrink-0 col-span-1 ${
              activeTab === 'pending'
                ? 'bg-[#22d3ee]/20 text-[#22d3ee] border border-[#22d3ee]/30'
                : 'text-[#c2c6d6]/60 hover:text-white border border-transparent'
            }`}
          >
            <Users className="w-4 h-4" />
            <span className="truncate">Pending ({pendingUsersCount})</span>
          </button>
          <button
            onClick={() => setActiveTab('approved')}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-all shrink-0 col-span-1 ${
              activeTab === 'approved'
                ? 'bg-[#22d3ee]/20 text-[#22d3ee] border border-[#22d3ee]/30'
                : 'text-[#c2c6d6]/60 hover:text-white border border-transparent'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span className="truncate">Approved ({approvedUsersCount})</span>
          </button>
          <button
            onClick={() => setActiveTab('rejected')}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-all shrink-0 col-span-1 ${
              activeTab === 'rejected'
                ? 'bg-[#22d3ee]/20 text-[#22d3ee] border border-[#22d3ee]/30'
                : 'text-[#c2c6d6]/60 hover:text-white border border-transparent'
            }`}
          >
            <UserX className="w-4 h-4" />
            <span className="truncate">Rejected ({rejectedUsersCount})</span>
          </button>
          <button
            onClick={() => setActiveTab('banned')}
            className={`flex items-center justify-center md:justify-start gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-all shrink-0 col-span-1 ${
              activeTab === 'banned'
                ? 'bg-red-500/20 text-red-400 border border-red-500/35'
                : 'text-[#c2c6d6]/60 hover:text-red-300 border border-transparent'
            }`}
          >
            <Ban className="w-4 h-4" />
            <span className="truncate">Banned ({bannedUsersCount})</span>
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-72">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#c2c6d6]/40 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search user name or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#22d3ee] transition-all"
          />
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-[#11192e]/40 border border-white/5 rounded-2xl">
          <Loader2 className="w-10 h-10 text-[#22d3ee] animate-spin mb-4" />
          <p className="text-xs text-[#c2c6d6]/60 font-mono">Loading user data...</p>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 bg-[#11192e]/40 border border-white/5 rounded-2xl text-center px-4">
          <Users className="w-12 h-12 text-[#c2c6d6]/20 mb-3" />
          <p className="text-sm font-semibold text-[#c2c6d6]/60">No users found!</p>
          <p className="text-xs text-[#c2c6d6]/40 mt-1 font-sans">Search with a valid name/email, or check another tab.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence mode="popLayout">
            {filteredUsers.map((user) => {
              const details = getUserExpiryDetails(user);

              return (
                <motion.div
                  key={user.uid}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-[#11192e]/80 border border-white/10 hover:border-[#22d3ee]/20 p-5 rounded-2xl flex flex-col justify-between gap-4 transition-all group shadow-[0_4px_20px_rgba(0,0,0,0.2)]"
                >
                  <div>
                    {/* Header: User Name, Role and Status */}
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white tracking-wide">{user.name}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-[9px] px-2 py-0.5 rounded-full border font-mono tracking-wider font-semibold uppercase ${
                            user.role === 'admin' 
                              ? 'bg-purple-500/10 text-purple-400 border-purple-500/20 shadow-[0_0_10px_rgba(168,85,247,0.1)]' 
                              : user.role === 'sub-admin'
                              ? 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-[0_0_10px_rgba(59,130,246,0.1)]'
                              : 'bg-white/5 text-[#c2c6d6]/60 border-white/5'
                          }`}>
                            {user.role === 'sub-admin' ? 'Sub-Admin' : user.role}
                          </span>
                          
                          {activeTab === 'approved' && (
                            details.isExpired ? (
                              <span className="flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full font-mono font-bold uppercase bg-red-500/15 text-red-400 border border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.15)]">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
                                Expired
                              </span>
                            ) : (
                              <span className="flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full font-mono font-bold uppercase bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-[0_0_10px_rgba(16,185,129,0.15)]">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                Active
                              </span>
                            )
                          )}

                          {activeTab === 'banned' && (
                            <span className="flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full font-mono font-bold uppercase bg-red-500/20 text-red-400 border border-red-500/35 shadow-[0_0_10px_rgba(239,68,68,0.15)]">
                              <Ban className="w-3 h-3 text-red-400" />
                              Banned
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* User Attributes Grid */}
                    <div className="mt-3.5 space-y-2 text-xs text-[#c2c6d6]/80 font-mono">
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-[#22d3ee]/60 shrink-0" />
                        <span className="truncate">{user.email}</span>
                      </div>

                      {activeTab === 'approved' ? (
                        <>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/5 text-[11px]">
                            <div className="space-y-0.5 bg-white/[0.02] p-2 rounded-lg border border-white/5">
                              <span className="text-[10px] text-[#c2c6d6]/50 block flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[#22d3ee]/60" /> Approved Date
                              </span>
                              <span className="text-white font-medium truncate block">
                                {details.formattedApproved}
                              </span>
                            </div>

                            <div className="space-y-0.5 bg-white/[0.02] p-2 rounded-lg border border-white/5">
                              <span className="text-[10px] text-[#c2c6d6]/50 block flex items-center gap-1">
                                <Clock className="w-3 h-3 text-[#22d3ee]/60" /> Expiry Date
                              </span>
                              <span className="text-white font-medium truncate block flex items-center gap-1">
                                {details.isLifetime ? (
                                  <span className="text-emerald-400 flex items-center gap-1">
                                    <InfinityIcon className="w-3.5 h-3.5" /> Lifetime Access
                                  </span>
                                ) : (
                                  <span>{details.formattedExpiry}</span>
                                )}
                              </span>
                            </div>
                          </div>

                          {/* Remaining Time Status Bar */}
                          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/5 text-[11px]">
                            <span className="text-[#c2c6d6]/60">Access Duration:</span>
                            <span className="font-semibold font-mono">
                              {details.isLifetime ? (
                                <span className="text-emerald-400 flex items-center gap-1">
                                  <InfinityIcon className="w-3.5 h-3.5" /> Lifetime (Never Expires)
                                </span>
                              ) : details.isExpired ? (
                                <span className="text-red-400 font-bold">🔴 {details.remainingText}</span>
                              ) : (
                                <span className="text-[#22d3ee] font-bold">🟢 {details.remainingText}</span>
                              )}
                            </span>
                          </div>

                          {/* UA Credits Balance Bar */}
                          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px]">
                            <span className="text-amber-200/80 flex items-center gap-1.5">
                              <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              UA Credits Balance:
                            </span>
                            <span className="font-bold font-mono text-amber-300">
                              {user.role === 'admin'
                                ? '∞ Unlimited'
                                : `${typeof user.credits === 'number' ? user.credits : 0} Credits`}
                            </span>
                          </div>
                        </>
                      ) : activeTab === 'banned' ? (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex items-center gap-2">
                            <Ban className="w-3.5 h-3.5 text-red-400 shrink-0" />
                            <span className="text-red-300">
                              Banned: {user.bannedAt ? formatDate(user.bannedAt) : 'Active Ban'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[#c2c6d6]/60">
                            <Calendar className="w-3.5 h-3.5 text-[#22d3ee]/60" />
                            <span>Joined: {formatDate(user.createdAt)}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 pt-1">
                          <Calendar className="w-3.5 h-3.5 text-[#22d3ee]/60" />
                          <span>Requested: {formatDate(user.createdAt)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end items-center gap-2 pt-3.5 border-t border-white/5">
                    {activeTab === 'pending' && (
                      <>
                        <button
                          onClick={() => handleReject(user.uid, user.name)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all text-[11px] font-bold"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                        <button
                          onClick={() => handleOpenApproveModal(user)}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#22d3ee] to-[#3b82f6] text-white shadow-[0_2px_8px_rgba(34,211,238,0.2)] hover:opacity-95 transition-all text-[11px] font-bold"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      </>
                    )}

                    {activeTab === 'approved' && (
                      <div className="flex items-center gap-2 w-full justify-between flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          {/* Renew / Extend Button */}
                          <button
                            onClick={() => handleOpenRenewModal(user)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#22d3ee]/15 to-[#3b82f6]/15 text-[#22d3ee] border border-[#22d3ee]/30 hover:bg-[#22d3ee]/25 transition-all text-[11px] font-bold shadow-[0_0_10px_rgba(34,211,238,0.1)]"
                            title="Renew or extend expiration date"
                          >
                            <RefreshCw className="w-3.5 h-3.5 text-[#22d3ee]" />
                            Renew
                          </button>

                          {/* Manage Credits (Add / Remove) Button */}
                          {user.role !== 'admin' && (
                            <button
                              onClick={() => handleOpenCreditsModal(user, 'add')}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-all text-[11px] font-bold shadow-[0_0_10px_rgba(245,158,11,0.1)]"
                              title="Add or Remove UA Generator credits"
                            >
                              <Coins className="w-3.5 h-3.5 text-amber-400" />
                              Credits
                            </button>
                          )}

                          {/* Sub-Admin promotion/demotion tool - only visible for Super-Admin */}
                          {currentUser?.role === 'admin' && user.role !== 'admin' && (
                            <>
                              {user.role === 'sub-admin' ? (
                                <button
                                  onClick={() => handleUpdateRole(user.uid, 'user', user.name)}
                                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20 transition-all text-[10px] font-bold"
                                  title="Demote to standard user"
                                >
                                  <X className="w-3 h-3" />
                                  Demote
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleUpdateRole(user.uid, 'sub-admin', user.name)}
                                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 hover:bg-purple-500/20 transition-all text-[10px] font-bold"
                                  title="Promote to Sub-Admin"
                                >
                                  <UserCheck2 className="w-3 h-3" />
                                  Make Sub-Admin
                                </button>
                              )}
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {user.role !== 'admin' && user.uid !== currentUser?.uid && (
                            <button
                              onClick={() => handleBanUser(user)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/25 hover:bg-amber-500/20 transition-all text-[11px] font-bold"
                              title="Ban user from logging in or using tools"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              Ban
                            </button>
                          )}

                          <button
                            onClick={() => handleDeleteClick(user)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 text-red-400 border border-red-500/10 hover:bg-red-500/15 hover:border-red-500/20 transition-all text-[11px] font-bold"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </div>
                      </div>
                    )}

                    {activeTab === 'rejected' && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => handleOpenApproveModal(user)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#22d3ee]/10 text-[#22d3ee] border border-[#22d3ee]/20 hover:bg-[#22d3ee]/20 transition-all text-[11px] font-bold"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Re-Approve
                        </button>
                        {user.role !== 'admin' && user.uid !== currentUser?.uid && (
                          <button
                            onClick={() => handleBanUser(user)}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/25 hover:bg-amber-500/20 transition-all text-[11px] font-bold"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Ban
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteClick(user)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 text-red-400 border border-red-500/10 hover:bg-red-500/10 hover:border-red-500/20 transition-all text-[11px] font-bold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete Permanently
                        </button>
                      </div>
                    )}

                    {activeTab === 'banned' && (
                      <div className="flex items-center gap-2 w-full justify-between flex-wrap">
                        <button
                          onClick={() => handleUnbanUser(user)}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 hover:bg-emerald-500/25 transition-all text-[11px] font-bold"
                          title="Unban user and restore access"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Unban User
                        </button>
                        <button
                          onClick={() => handleDeleteClick(user)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 text-red-400 border border-red-500/10 hover:bg-red-500/15 hover:border-red-500/20 transition-all text-[11px] font-bold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete Permanently
                        </button>
                      </div>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#11192e] border border-white/10 max-w-sm w-full rounded-2xl p-6 shadow-[0_12px_40px_rgba(0,0,0,0.6)] text-center"
            >
              <div className="mx-auto flex items-center justify-center w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 mb-4">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <h3 className="text-base font-bold text-white mb-2">Confirm Account Deletion</h3>
              <p className="text-xs text-[#c2c6d6]/80 leading-relaxed mb-6">
                Are you sure you want to permanently delete the account of <strong className="text-white">{confirmDeleteUser.name}</strong>? This action is irreversible.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmDeleteUser(null)}
                  disabled={isDeleting}
                  className="flex-1 py-2 rounded-xl bg-white/5 border border-white/10 text-[#dae2fd] hover:bg-white/10 transition-colors text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="flex-1 py-2 rounded-xl bg-red-500 text-white hover:bg-red-600 transition-colors text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  {isDeleting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    'Delete'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Sub-Admin Modal */}
      <AnimatePresence>
        {showAddSubAdminModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#11192e] border border-white/10 max-w-md w-full rounded-2xl p-6 shadow-[0_12px_40px_rgba(0,0,0,0.6)]"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <UserPlus className="w-5 h-5 text-[#22d3ee]" />
                  Add New Sub-Admin
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddSubAdminModal(false);
                    setNewSubAdminName('');
                    setNewSubAdminEmail('');
                    setNewSubAdminPassword('');
                  }}
                  className="p-1 rounded-lg text-[#c2c6d6]/60 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateSubAdmin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#c2c6d6]/80 tracking-wider uppercase mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#c2c6d6]/40 pointer-events-none">
                      <User className="w-4 h-4" />
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="e.g. John Doe"
                      value={newSubAdminName}
                      onChange={(e) => setNewSubAdminName(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-[#0b1326]/50 border border-white/10 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#22d3ee] transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#c2c6d6]/80 tracking-wider uppercase mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#c2c6d6]/40 pointer-events-none">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      type="email"
                      required
                      placeholder="sub-admin@domain.com"
                      value={newSubAdminEmail}
                      onChange={(e) => setNewSubAdminEmail(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-[#0b1326]/50 border border-white/10 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#22d3ee] transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#c2c6d6]/80 tracking-wider uppercase mb-1.5">
                    Account Password
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-[#c2c6d6]/40 pointer-events-none">
                      <Lock className="w-4 h-4" />
                    </span>
                    <input
                      type="password"
                      required
                      minLength={6}
                      placeholder="Minimum 6 characters"
                      value={newSubAdminPassword}
                      onChange={(e) => setNewSubAdminPassword(e.target.value)}
                      className="w-full pl-9 pr-4 py-2.5 bg-[#0b1326]/50 border border-white/10 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none focus:border-[#22d3ee] transition-all"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5 flex gap-3">
                  <button
                    type="button"
                    disabled={isCreatingSubAdmin}
                    onClick={() => {
                      setShowAddSubAdminModal(false);
                      setNewSubAdminName('');
                      setNewSubAdminEmail('');
                      setNewSubAdminPassword('');
                    }}
                    className="flex-1 py-2.5 rounded-xl bg-white/5 border border-white/10 text-[#dae2fd] hover:bg-white/10 transition-colors text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingSubAdmin}
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#22d3ee] to-[#3b82f6] text-white hover:opacity-95 transition-all text-xs font-semibold flex items-center justify-center gap-1.5 shadow-[0_2px_8px_rgba(34,211,238,0.2)] disabled:opacity-50"
                  >
                    {isCreatingSubAdmin ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        Add Sub-Admin
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Approve / Renew Duration Modal */}
      <ApproveDurationModal
        isOpen={isDurationModalOpen}
        user={durationModalUser}
        mode={durationModalMode}
        onClose={() => {
          setIsDurationModalOpen(false);
          setDurationModalUser(null);
        }}
        onConfirm={handleConfirmDuration}
      />

      {/* Manage User Credits Modal (Add / Remove) */}
      <AnimatePresence>
        {creditModalUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="bg-[#11192e] border border-amber-500/30 max-w-md w-full rounded-2xl shadow-[0_16px_50px_rgba(0,0,0,0.75)] overflow-hidden"
            >
              {/* Modal Header */}
              <div className="px-6 pt-5 pb-4 border-b border-white/10 flex items-start justify-between gap-4 bg-gradient-to-r from-amber-500/10 to-transparent">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
                    <Coins className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Manage UA Credits</h3>
                    <p className="text-xs text-[#c2c6d6]/70">
                      Add or remove UA Generator credits for {creditModalUser.name}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isUpdatingCredits}
                  onClick={() => setCreditModalUser(null)}
                  className="p-1 rounded-lg text-[#c2c6d6]/60 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleConfirmCreditChange} className="p-6 space-y-5">
                {/* Current Balance Summary */}
                <div className="bg-[#0b1326]/70 border border-white/10 rounded-xl p-3.5 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#c2c6d6]/60 block">
                      Current Balance
                    </span>
                    <span className="text-xs text-[#c2c6d6]/80 truncate block max-w-[200px]">
                      {creditModalUser.email}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-extrabold font-mono text-amber-300 flex items-center gap-1.5">
                      <Coins className="w-4 h-4 text-amber-400" />
                      {typeof creditModalUser.credits === 'number' ? creditModalUser.credits : 0}
                    </span>
                  </div>
                </div>

                {/* Action Mode Toggle: Add vs Remove */}
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#0b1326] border border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setCreditActionMode('add');
                      if (!creditAmountInput || creditAmountInput === '0') setCreditAmountInput('100');
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      creditActionMode === 'add'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                        : 'text-[#c2c6d6]/60 hover:text-white border border-transparent'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    Add Credits
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCreditActionMode('remove');
                      if (!creditAmountInput || creditAmountInput === '0') setCreditAmountInput('50');
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      creditActionMode === 'remove'
                        ? 'bg-red-500/20 text-red-300 border border-red-500/40 shadow-sm'
                        : 'text-[#c2c6d6]/60 hover:text-white border border-transparent'
                    }`}
                  >
                    <Minus className="w-4 h-4" />
                    Remove Credits
                  </button>
                </div>

                {/* Amount Input */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-[#c2c6d6]/80 uppercase tracking-wider">
                    {creditActionMode === 'add' ? 'Credits to Add' : 'Credits to Remove'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000000}
                    required
                    value={creditAmountInput}
                    onChange={(e) => setCreditAmountInput(e.target.value)}
                    placeholder="Enter credit amount..."
                    className="w-full px-4 py-2.5 bg-[#0b1326]/80 border border-white/15 focus:border-amber-400 rounded-xl text-sm font-mono font-bold text-white focus:outline-none transition-all"
                  />

                  {/* Quick Presets */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {[10, 50, 100, 500, 1000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCreditAmountInput(String(preset))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-colors ${
                          creditAmountInput === String(preset)
                            ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                            : 'bg-white/5 border-white/10 text-[#c2c6d6]/80 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {creditActionMode === 'add' ? `+${preset}` : `-${preset}`}
                      </button>
                    ))}
                    {creditActionMode === 'remove' &&
                      typeof creditModalUser.credits === 'number' &&
                      creditModalUser.credits > 0 && (
                        <button
                          type="button"
                          onClick={() => setCreditAmountInput(String(creditModalUser.credits))}
                          className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold border bg-red-500/15 border-red-500/35 text-red-300 hover:bg-red-500/25 transition-colors"
                        >
                          Remove All ({creditModalUser.credits})
                        </button>
                      )}
                  </div>
                </div>

                {/* Live Preview */}
                {(() => {
                  const currentBal =
                    typeof creditModalUser.credits === 'number' ? creditModalUser.credits : 0;
                  const parsed = parseInt(creditAmountInput, 10);
                  const delta = isNaN(parsed) || parsed < 0 ? 0 : parsed;
                  const nextBal =
                    creditActionMode === 'add'
                      ? currentBal + delta
                      : Math.max(0, currentBal - delta);
                  return (
                    <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3 flex items-center justify-between text-xs font-mono">
                      <span className="text-[#c2c6d6]/70">New Balance Preview:</span>
                      <span className="font-bold text-white">
                        {currentBal} →{' '}
                        <span
                          className={
                            creditActionMode === 'add' ? 'text-emerald-400' : 'text-amber-300'
                          }
                        >
                          {nextBal} Credits
                        </span>
                      </span>
                    </div>
                  );
                })()}

                {/* Modal Actions */}
                <div className="pt-2 border-t border-white/10 flex gap-3">
                  <button
                    type="button"
                    disabled={isUpdatingCredits}
                    onClick={() => setCreditModalUser(null)}
                    className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[#dae2fd] text-xs font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdatingCredits}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 ${
                      creditActionMode === 'add'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-[0_2px_12px_rgba(16,185,129,0.3)]'
                        : 'bg-gradient-to-r from-red-500 to-rose-600 text-white shadow-[0_2px_12px_rgba(239,68,68,0.3)]'
                    }`}
                  >
                    {isUpdatingCredits ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Updating...
                      </>
                    ) : creditActionMode === 'add' ? (
                      <>
                        <Plus className="w-4 h-4" />
                        Confirm Add
                      </>
                    ) : (
                      <>
                        <Minus className="w-4 h-4" />
                        Confirm Remove
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
