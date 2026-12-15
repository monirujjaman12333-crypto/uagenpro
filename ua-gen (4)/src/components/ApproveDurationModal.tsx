import React, { useState, useMemo } from 'react';
import { AppUser } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  Clock, 
  Check, 
  X, 
  Loader2, 
  Sparkles, 
  Infinity as InfinityIcon,
  ShieldCheck,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { calculateExpiryDate, formatUserDate, getUserExpiryDetails } from '../utils/userStatus';

export type DurationOption = 7 | 15 | 30 | 90 | 'lifetime' | 'custom';

interface ApproveDurationModalProps {
  isOpen: boolean;
  user: AppUser | null;
  mode: 'approve' | 'renew';
  onClose: () => void;
  onConfirm: (user: AppUser, duration: number | 'lifetime', expiryIso: string) => Promise<void>;
}

export default function ApproveDurationModal({
  isOpen,
  user,
  mode,
  onClose,
  onConfirm
}: ApproveDurationModalProps) {
  const [selectedPreset, setSelectedPreset] = useState<DurationOption>(30);
  const [customDays, setCustomDays] = useState<string>('60');
  const [renewBase, setRenewBase] = useState<'today' | 'currentExpiry'>('today');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const presetOptions: { label: string; value: DurationOption; desc: string; icon?: any }[] = [
    { label: '7 Days', value: 7, desc: 'Trial access' },
    { label: '15 Days', value: 15, desc: 'Half month' },
    { label: '30 Days', value: 30, desc: '1 Month standard' },
    { label: '90 Days', value: 90, desc: '3 Months VIP' },
    { label: 'Life time', value: 'lifetime', desc: 'Permanent Unlimited', icon: InfinityIcon },
    { label: 'Custom Days', value: 'custom', desc: 'Enter custom days' }
  ];

  // Calculate the effective start date for renewal
  const effectiveBaseDate = useMemo(() => {
    if (mode === 'renew' && renewBase === 'currentExpiry' && user?.expiryDate && user.expiryDate !== 'lifetime') {
      const exp = new Date(user.expiryDate);
      if (!isNaN(exp.getTime()) && exp.getTime() > Date.now()) {
        return exp;
      }
    }
    return new Date();
  }, [mode, renewBase, user]);

  // Calculate the new expiry date based on selection
  const calculatedExpiryIso = useMemo(() => {
    if (selectedPreset === 'lifetime') {
      return 'lifetime';
    }
    if (selectedPreset === 'custom') {
      const days = parseInt(customDays, 10);
      if (isNaN(days) || days <= 0) {
        return calculateExpiryDate(30, effectiveBaseDate);
      }
      return calculateExpiryDate(days, effectiveBaseDate);
    }
    return calculateExpiryDate(selectedPreset, effectiveBaseDate);
  }, [selectedPreset, customDays, effectiveBaseDate]);

  const effectiveDaysCount = useMemo<number | 'lifetime'>(() => {
    if (selectedPreset === 'lifetime') return 'lifetime';
    if (selectedPreset === 'custom') {
      const d = parseInt(customDays, 10);
      return isNaN(d) || d <= 0 ? 30 : d;
    }
    return selectedPreset;
  }, [selectedPreset, customDays]);

  if (!isOpen || !user) return null;

  const userDetails = getUserExpiryDetails(user);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedPreset === 'custom') {
      const d = parseInt(customDays, 10);
      if (isNaN(d) || d <= 0) {
        return;
      }
    }
    setIsSubmitting(true);
    try {
      await onConfirm(user, effectiveDaysCount, calculatedExpiryIso);
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="bg-[#11192e] border border-white/10 max-w-lg w-full rounded-2xl shadow-[0_16px_50px_rgba(0,0,0,0.7)] overflow-hidden my-6"
        >
          {/* Header Banner */}
          <div className="px-6 pt-6 pb-4 border-b border-white/5 flex items-start justify-between gap-4 bg-gradient-to-r from-[#22d3ee]/10 to-transparent">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#22d3ee]/15 text-[#22d3ee] border border-[#22d3ee]/30 shadow-[0_0_15px_rgba(34,211,238,0.2)]">
                {mode === 'approve' ? (
                  <ShieldCheck className="w-5 h-5 text-[#22d3ee]" />
                ) : (
                  <RefreshCw className="w-5 h-5 text-[#22d3ee]" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-white tracking-wide flex items-center gap-2">
                  {mode === 'approve' ? 'Approve User Account' : 'Renew / Extend Account Expiry'}
                </h3>
                <p className="text-xs text-[#c2c6d6]/60 mt-0.5">
                  Set validity duration and access expiration date
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              disabled={isSubmitting}
              className="p-1 rounded-lg text-[#c2c6d6]/60 hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* User Details Summary Card */}
            <div className="bg-white/5 border border-white/5 rounded-xl p-3.5 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#c2c6d6]/60">Target User:</span>
                <span className="font-bold text-white">{user.name}</span>
              </div>
              <div className="flex justify-between items-center text-xs font-mono">
                <span className="text-[#c2c6d6]/60">Email:</span>
                <span className="text-[#22d3ee] truncate max-w-[240px]">{user.email}</span>
              </div>
              {mode === 'renew' && (
                <div className="flex justify-between items-center text-xs font-mono pt-1.5 border-t border-white/5">
                  <span className="text-[#c2c6d6]/60">Current Status:</span>
                  <span className="flex items-center gap-1.5 font-semibold">
                    {userDetails.isExpired ? (
                      <span className="text-red-400">🔴 Expired ({userDetails.remainingText})</span>
                    ) : (
                      <span className="text-emerald-400">🟢 Active ({userDetails.remainingText})</span>
                    )}
                  </span>
                </div>
              )}
            </div>

            {/* If Renew Mode: option to extend from today vs current expiry */}
            {mode === 'renew' && user.expiryDate && user.expiryDate !== 'lifetime' && !userDetails.isExpired && (
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-[#c2c6d6]/80 uppercase tracking-wider">
                  Calculation Baseline:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRenewBase('today')}
                    className={`p-2.5 rounded-xl border text-xs text-left transition-all ${
                      renewBase === 'today'
                        ? 'bg-[#22d3ee]/15 border-[#22d3ee] text-[#22d3ee] font-semibold'
                        : 'bg-white/5 border-white/5 text-[#c2c6d6]/70 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-bold">From Today</div>
                    <div className="text-[10px] text-[#c2c6d6]/50">Reset validity from current date</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenewBase('currentExpiry')}
                    className={`p-2.5 rounded-xl border text-xs text-left transition-all ${
                      renewBase === 'currentExpiry'
                        ? 'bg-[#22d3ee]/15 border-[#22d3ee] text-[#22d3ee] font-semibold'
                        : 'bg-white/5 border-white/5 text-[#c2c6d6]/70 hover:bg-white/10'
                    }`}
                  >
                    <div className="font-bold">Add to Expiry</div>
                    <div className="text-[10px] text-[#c2c6d6]/50">Extend existing validity</div>
                  </button>
                </div>
              </div>
            )}

            {/* Duration Presets */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-[#c2c6d6]/80 uppercase tracking-wider">
                Select Validity Duration:
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {presetOptions.map((opt) => {
                  const isSelected = selectedPreset === opt.value;
                  const Icon = opt.icon || Clock;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      onClick={() => setSelectedPreset(opt.value)}
                      className={`relative p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'bg-gradient-to-br from-[#22d3ee]/20 to-[#3b82f6]/20 border-[#22d3ee] text-white shadow-[0_0_15px_rgba(34,211,238,0.15)] ring-1 ring-[#22d3ee]'
                          : 'bg-white/5 border-white/10 text-[#c2c6d6]/70 hover:bg-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-xs font-bold ${isSelected ? 'text-[#22d3ee]' : 'text-white'}`}>
                          {opt.label}
                        </span>
                        <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-[#22d3ee]' : 'text-[#c2c6d6]/40'}`} />
                      </div>
                      <span className="text-[10px] text-[#c2c6d6]/50 leading-tight">
                        {opt.desc}
                      </span>
                      {isSelected && (
                        <div className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#22d3ee] shadow-[0_0_8px_#22d3ee]" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom Days Input Box */}
            {selectedPreset === 'custom' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="bg-[#0b1326]/60 border border-[#22d3ee]/30 rounded-xl p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#22d3ee]" />
                    Custom Duration (Number of Days):
                  </label>
                  <span className="text-[10px] font-mono text-[#c2c6d6]/60">e.g. 45, 60, 180, 365</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={customDays}
                    onChange={(e) => setCustomDays(e.target.value)}
                    placeholder="Enter days..."
                    className="flex-1 px-3.5 py-2 bg-white/5 border border-white/10 rounded-xl text-sm font-mono text-white focus:outline-none focus:border-[#22d3ee] transition-all"
                    required
                  />
                  <span className="text-xs font-semibold text-[#c2c6d6]/80 px-2">Days</span>
                </div>
              </motion.div>
            )}

            {/* Live Expiry Preview Box */}
            <div className="bg-gradient-to-r from-[#22d3ee]/10 via-[#3b82f6]/10 to-transparent border border-[#22d3ee]/20 rounded-xl p-3.5 flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-[10px] uppercase tracking-wider font-bold text-[#22d3ee]">
                  Calculated Expiry Date
                </span>
                <div className="text-xs font-bold font-mono text-white flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#22d3ee]" />
                  {selectedPreset === 'lifetime' ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <InfinityIcon className="w-4 h-4" /> Lifetime (Never Expires)
                    </span>
                  ) : (
                    <span>{formatUserDate(calculatedExpiryIso)}</span>
                  )}
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#c2c6d6]/60 font-mono block">Duration</span>
                <span className="text-xs font-bold text-white font-mono">
                  {selectedPreset === 'lifetime' ? 'Unlimited' : `${effectiveDaysCount} Days`}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-end gap-3 border-t border-white/5">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[#dae2fd] text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#22d3ee] to-[#3b82f6] text-white hover:opacity-95 transition-all text-xs font-bold shadow-[0_2px_12px_rgba(34,211,238,0.25)] flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    {mode === 'approve' ? 'Confirm Approve' : 'Confirm Renew'}
                  </>
                )}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
