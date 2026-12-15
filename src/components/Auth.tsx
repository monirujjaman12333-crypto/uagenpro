import React, { useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signOut,
  GoogleAuthProvider,
  signInWithPopup,
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  User,
  ShieldCheck,
  Loader2,
  ExternalLink,
  Clock,
  ShieldAlert,
  ArrowRight,
  Eye,
  EyeOff,
  Check,
  ArrowLeft,
  Layers,
} from 'lucide-react';
import { isUserExpired } from '../utils/userStatus';
import AuthMascot, { MascotMood } from './AuthMascot';

interface AuthProps {
  onAuthSuccess: (user: any) => void;
  showToast: (message: string, type: 'success' | 'info' | 'error') => void;
  initialTab?: 'login' | 'register';
}

const REMEMBERED_EMAIL_KEY = 'uagen_remembered_email';

export default function Auth({ onAuthSuccess, showToast, initialTab = 'login' }: AuthProps) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [forgotPasswordMode, setForgotPasswordMode] = useState(false);

  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) !== null;
    } catch {
      return true;
    }
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<
    'none' | 'name' | 'email' | 'password' | 'confirmPassword'
  >('none');
  const [authReaction, setAuthReaction] = useState<'none' | 'error' | 'success'>('none');

  const triggerErrorReaction = () => {
    setAuthReaction('error');
  };

  useEffect(() => {
    if (authReaction !== 'error') return;
    const timer = setTimeout(() => setAuthReaction('none'), 2600);
    return () => clearTimeout(timer);
  }, [authReaction]);

  // Sync if initialTab prop changes from router state
  useEffect(() => {
    setTab(initialTab);
    setForgotPasswordMode(false);
    setAuthReaction('none');
  }, [initialTab]);

  const mascotMood: MascotMood =
    authReaction === 'error'
      ? 'error'
      : authReaction === 'success'
      ? 'success'
      : focusedField === 'password'
      ? showPassword
        ? 'peek'
        : 'password'
      : focusedField === 'confirmPassword'
      ? showConfirmPassword
        ? 'peek'
        : 'password'
      : focusedField === 'email' || focusedField === 'name'
      ? 'email'
      : 'idle';

  // Registration Pending / Expired / Banned Notification State
  const [statusNotice, setStatusNotice] = useState<{
    type: 'pending' | 'rejected' | 'expired' | 'banned';
    title: string;
    message: string;
  } | null>(null);

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      const isInIframe = window.self !== window.top;
      const userCredential = await (isInIframe
        ? Promise.race([
            signInWithPopup(auth, provider),
            new Promise<never>((_, reject) => {
              setTimeout(() => {
                reject({ code: 'auth/popup-blocked', message: 'Popup timed out.' });
              }, 30000);
            }),
          ])
        : signInWithPopup(auth, provider));
      const user = userCredential.user;

      const userDocRef = doc(db, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();

        if (isUserExpired(userData)) {
          if (userData.status !== 'expired') {
            updateDoc(userDocRef, { status: 'expired' }).catch(console.error);
          }
          await signOut(auth);
          setStatusNotice({
            type: 'expired',
            title: 'Account Expired',
            message:
              'Your account has expired. To reactivate your account, please contact via Telegram: 👉 @M_MuiN',
          });
          showToast('Your account has expired. Please contact @M_MuiN on Telegram!', 'error');
          setIsLoading(false);
          return;
        }

        if (userData.status === 'pending') {
          await signOut(auth);
          setStatusNotice({
            type: 'pending',
            title: 'Awaiting Approval',
            message:
              'Your account is not approved yet. Please wait for an administrator to approve your request.',
          });
          showToast('Your account is still pending approval!', 'info');
          setIsLoading(false);
          return;
        }

        if (userData.status === 'banned') {
          await signOut(auth);
          setStatusNotice({
            type: 'banned',
            title: 'Account Banned',
            message:
              'Your account has been banned by an administrator. Please contact support on Telegram (@M_MuiN) if you believe this is a mistake.',
          });
          showToast('Your account has been banned!', 'error');
          setIsLoading(false);
          return;
        }

        if (userData.status === 'rejected') {
          await signOut(auth);
          setStatusNotice({
            type: 'rejected',
            title: 'Account Rejected',
            message:
              'Your account registration request has been rejected. Please contact support on Telegram if you believe this is an error.',
          });
          showToast('Your account registration request has been rejected!', 'error');
          setIsLoading(false);
          return;
        }

        setAuthReaction('success');
        showToast('Logged in successfully with Google!', 'success');
        onAuthSuccess({
          ...user,
          ...userData,
          credits: typeof userData.credits === 'number' ? userData.credits : 0,
        });
      } else {
        const formattedEmail = user.email ? user.email.trim().toLowerCase() : '';
        const isAdmin = formattedEmail === 'mdmuinali2006@gmail.com';
        const initialStatus = isAdmin ? 'approved' : 'pending';
        const initialRole = isAdmin ? 'admin' : 'user';
        const nowIso = new Date().toISOString();

        const userData: Record<string, any> = {
          uid: user.uid,
          name: user.displayName || 'Google User',
          email: formattedEmail,
          status: initialStatus,
          role: initialRole,
          createdAt: nowIso,
          credits: 0,
        };

        if (isAdmin) {
          userData.approvedAt = nowIso;
          userData.expiryDate = 'lifetime';
          userData.durationDays = 'lifetime';
        }

        await setDoc(doc(db, 'users', user.uid), userData);

        if (isAdmin) {
          showToast('Admin account created and logged in with Google successfully!', 'success');
          onAuthSuccess({ ...user, ...userData });
        } else {
          setStatusNotice({
            type: 'pending',
            title: 'Registration Successful',
            message:
              'Your account has been registered via Google. Please wait for an administrator to approve your registration request.',
          });
          showToast('Google registration successful! Waiting for admin approval.', 'success');
          await signOut(auth);
        }
      }
    } catch (error: any) {
      console.error('Google Sign-In Error:', error);
      let errMsg = 'Google Sign-In failed!';
      if (error.code === 'auth/popup-closed-by-user') {
        errMsg = 'Google sign-in popup was closed before completion.';
      } else if (error.code === 'auth/network-request-failed') {
        errMsg = 'Network request failed. Check your internet connection!';
      } else if (error.code === 'auth/popup-blocked') {
        errMsg = 'Popup was blocked or timed out! Please allow popups or try in a new tab.';
      } else if (
        error.code === 'permission-denied' ||
        (error.message && error.message.includes('insufficient permissions'))
      ) {
        errMsg = 'Security Error: Firestore profile creation denied. Please contact admin.';
      }
      triggerErrorReaction();
      showToast(errMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      triggerErrorReaction();
      showToast('Please fill in all fields!', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );

      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // ignore storage failure
      }

      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const user = userCredential.user;

      const userDocRef = doc(db, 'users', user.uid);
      const userDocSnap = await getDoc(userDocRef);

      if (!userDocSnap.exists()) {
        const formattedEmail = user.email ? user.email.trim().toLowerCase() : '';
        const isAdmin = formattedEmail === 'mdmuinali2006@gmail.com';
        const initialStatus = isAdmin ? 'approved' : 'pending';
        const initialRole = isAdmin ? 'admin' : 'user';
        const nowIso = new Date().toISOString();

        const recoveredUserData: Record<string, any> = {
          uid: user.uid,
          name: user.displayName || formattedEmail.split('@')[0] || 'User',
          email: formattedEmail,
          status: initialStatus,
          role: initialRole,
          createdAt: nowIso,
          credits: 0,
        };

        if (isAdmin) {
          recoveredUserData.approvedAt = nowIso;
          recoveredUserData.expiryDate = 'lifetime';
          recoveredUserData.durationDays = 'lifetime';
        }

        await setDoc(userDocRef, recoveredUserData);

        if (isAdmin) {
          showToast('Admin account recovered & logged in!', 'success');
          onAuthSuccess({ ...user, ...recoveredUserData });
          setIsLoading(false);
          return;
        } else {
          await signOut(auth);
          setStatusNotice({
            type: 'pending',
            title: 'Awaiting Approval',
            message:
              'Your account registration is received. Please wait for an administrator to approve your request.',
          });
          showToast('Your account is pending approval!', 'info');
          setIsLoading(false);
          return;
        }
      }

      const userData = userDocSnap.data();

      if (isUserExpired(userData)) {
        if (userData.status !== 'expired') {
          updateDoc(userDocRef, { status: 'expired' }).catch(console.error);
        }
        await signOut(auth);
        setStatusNotice({
          type: 'expired',
          title: 'Account Expired',
          message:
            'Your account has expired. To reactivate your account, please contact via Telegram: 👉 @M_MuiN',
        });
        showToast('Your account has expired. Please contact @M_MuiN on Telegram!', 'error');
        setIsLoading(false);
        return;
      }

      if (userData.status === 'pending') {
        await signOut(auth);
        setStatusNotice({
          type: 'pending',
          title: 'Awaiting Approval',
          message:
            'Your account is not approved yet. Please wait for an administrator to approve your request.',
        });
        showToast('Your account is still pending approval!', 'info');
        setIsLoading(false);
        return;
      }

      if (userData.status === 'banned') {
        await signOut(auth);
        setStatusNotice({
          type: 'banned',
          title: 'Account Banned',
          message:
            'Your account has been banned by an administrator. Please contact support on Telegram (@M_MuiN) if you believe this is a mistake.',
        });
        showToast('Your account has been banned!', 'error');
        setIsLoading(false);
        return;
      }

      if (userData.status === 'rejected') {
        await signOut(auth);
        setStatusNotice({
          type: 'rejected',
          title: 'Account Rejected',
          message:
            'Your account registration request has been rejected. Please contact support on Telegram if you believe this is an error.',
        });
        showToast('Your account registration request has been rejected!', 'error');
        setIsLoading(false);
        return;
      }

      setAuthReaction('success');
      showToast('Logged in successfully!', 'success');
      onAuthSuccess({
        ...user,
        ...userData,
        credits: typeof userData.credits === 'number' ? userData.credits : 0,
      });
    } catch (error: any) {
      console.error(error);
      let errMsg = 'Login failed! Incorrect email or password.';
      if (error.code === 'auth/user-not-found') {
        errMsg = 'No account found with this email.';
      } else if (error.code === 'auth/wrong-password') {
        errMsg = 'Incorrect password! Please try again.';
      } else if (error.code === 'auth/invalid-email') {
        errMsg = 'Invalid email address!';
      } else if (error.code === 'auth/invalid-credential') {
        errMsg = 'Invalid email or password!';
      }
      triggerErrorReaction();
      showToast(errMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || !confirmPassword) {
      triggerErrorReaction();
      showToast('Please fill in all fields!', 'error');
      return;
    }

    if (password.length < 6) {
      triggerErrorReaction();
      showToast('Password must be at least 6 characters long!', 'error');
      return;
    }

    if (password !== confirmPassword) {
      triggerErrorReaction();
      showToast('Passwords do not match!', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const formattedEmail = email.trim().toLowerCase();
      const isAdmin = formattedEmail === 'mdmuinali2006@gmail.com';
      const initialStatus = isAdmin ? 'approved' : 'pending';
      const initialRole = isAdmin ? 'admin' : 'user';

      const userCredential = await createUserWithEmailAndPassword(auth, formattedEmail, password);
      const user = userCredential.user;

      const nowIso = new Date().toISOString();
      const userData: Record<string, any> = {
        uid: user.uid,
        name: name.trim(),
        email: formattedEmail,
        status: initialStatus,
        role: initialRole,
        createdAt: nowIso,
        credits: 0,
      };

      if (isAdmin) {
        userData.approvedAt = nowIso;
        userData.expiryDate = 'lifetime';
        userData.durationDays = 'lifetime';
      }

      await setDoc(doc(db, 'users', user.uid), userData);

      if (isAdmin) {
        showToast('Admin account created and logged in successfully!', 'success');
        onAuthSuccess({ ...user, ...userData });
      } else {
        await signOut(auth);
        showToast('Registration successful! Waiting for admin approval.', 'success');
        setStatusNotice({
          type: 'pending',
          title: 'Registration Successful',
          message:
            'Your account has been created successfully. Please wait for an administrator to approve your registration request.',
        });

        setName('');
        setPassword('');
        setConfirmPassword('');
        setTab('login');
      }
    } catch (error: any) {
      console.error('Registration Error:', error);
      let errMsg = 'Registration failed! Please try again.';

      if (error.code === 'auth/email-already-in-use') {
        errMsg = 'This email is already in use! Try logging in instead.';
      } else if (error.code === 'auth/invalid-email') {
        errMsg = 'Invalid email address format!';
      } else if (error.code === 'auth/weak-password') {
        errMsg = 'Password is too weak! Must be at least 6 characters.';
      } else if (
        error.code === 'permission-denied' ||
        (error.message && error.message.includes('insufficient permissions'))
      ) {
        errMsg =
          'Security Error: You do not have permission to create this account. Please contact @M_MuiN on Telegram.';
      }

      triggerErrorReaction();
      showToast(errMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      triggerErrorReaction();
      showToast('Please enter your email address.', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setAuthReaction('success');
      showToast('Password reset link sent! Check your email inbox.', 'success');
      setForgotPasswordMode(false);
    } catch (error: any) {
      console.error('Password Reset Error:', error);
      let errMsg = 'Failed to send reset email. Please check the address.';
      if (error.code === 'auth/user-not-found') {
        errMsg = 'No account found with this email address.';
      } else if (error.code === 'auth/invalid-email') {
        errMsg = 'Please enter a valid email address.';
      }
      triggerErrorReaction();
      showToast(errMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full flex items-center justify-center px-4 py-8 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[820px] rounded-[20px] bg-[#141a32]/90 backdrop-blur-2xl border border-white/[0.08] shadow-[0_24px_70px_rgba(0,0,0,0.6)] overflow-hidden grid grid-cols-1 md:grid-cols-12"
      >
        {/* Left Branding, Animated Mascot & Account Toggle Panel */}
        <div className="md:col-span-5 bg-[#10162b]/65 border-b md:border-b-0 md:border-r border-white/[0.07] px-8 pt-10 pb-9 md:pt-11 md:pb-11 flex flex-col items-center justify-between text-center">
          {/* Brand Logo — horizontally aligned with Welcome! heading on the right */}
          <button
            type="button"
            onClick={() => navigate('/')}
            className="group flex items-center gap-3 focus:outline-none cursor-pointer"
            title="Back to Home"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#22d3ee] via-[#3b82f6] to-[#8b5cf6] shadow-[0_0_15px_rgba(99,102,241,0.4)] flex items-center justify-center transition-all duration-300 group-hover:scale-105 active:scale-95">
              <Layers className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-widest leading-tight flex items-center gap-1.5 filter drop-shadow-[0_0_8px_rgba(34,211,238,0.65)] group-hover:drop-shadow-[0_0_16px_rgba(139,92,246,0.85)] transition-all duration-300 select-none">
              <span className="text-white">UA</span>
              <span className="bg-gradient-to-r from-[#22d3ee] to-[#a78bfa] bg-clip-text text-transparent">
                GEN
              </span>
            </h1>
          </button>

          {/* Interactive Animated Mascot */}
          <AuthMascot mood={mascotMood} emailLength={email.length} />

          {/* Bottom Switch Action */}
          <div className="text-sm">
            {tab === 'login' ? (
              <>
                <p className="text-[#9aa5c4]">Don&apos;t have an account?</p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusNotice(null);
                    setForgotPasswordMode(false);
                    setAuthReaction('none');
                    setTab('register');
                  }}
                  className="mt-1 font-bold text-[#06d6f2] hover:text-[#4cd7f6] transition-colors whitespace-nowrap"
                >
                  Create Account
                </button>
              </>
            ) : (
              <>
                <p className="text-[#9aa5c4]">Already have an account?</p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusNotice(null);
                    setForgotPasswordMode(false);
                    setAuthReaction('none');
                    setTab('login');
                  }}
                  className="mt-1 font-bold text-[#06d6f2] hover:text-[#4cd7f6] transition-colors whitespace-nowrap"
                >
                  Login Here
                </button>
              </>
            )}
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="md:col-span-7 px-7 pt-10 pb-9 sm:px-11 md:pt-11 md:pb-11 flex flex-col justify-start">
          {statusNotice ? (
            <div className="text-center py-2">
              <div
                className={`mx-auto flex items-center justify-center w-14 h-14 rounded-full mb-5 ${
                  statusNotice.type === 'expired' ||
                  statusNotice.type === 'rejected' ||
                  statusNotice.type === 'banned'
                    ? 'bg-red-500/15 border border-red-500/30 text-red-400'
                    : 'bg-[#22d3ee]/10 border border-[#22d3ee]/30 text-[#22d3ee]'
                }`}
              >
                {statusNotice.type === 'expired' ? (
                  <Clock className="w-7 h-7 text-red-400" />
                ) : statusNotice.type === 'rejected' || statusNotice.type === 'banned' ? (
                  <ShieldAlert className="w-7 h-7 text-red-400" />
                ) : (
                  <ShieldCheck className="w-7 h-7 text-[#22d3ee]" />
                )}
              </div>

              <h3 className="text-xl font-bold text-white mb-2">{statusNotice.title}</h3>

              <div
                className={`p-4 rounded-xl border mb-5 text-xs text-left leading-relaxed ${
                  statusNotice.type === 'expired' || statusNotice.type === 'banned'
                    ? 'bg-red-500/10 border-red-500/20 text-red-200'
                    : 'bg-white/5 border-white/10 text-[#c2c6d6]'
                }`}
              >
                {statusNotice.type === 'expired' ? (
                  <div className="space-y-1.5">
                    <p className="font-semibold text-white">Your account has expired.</p>
                    <p className="text-[#c2c6d6]">
                      To reactivate your account, please contact via Telegram:
                    </p>
                    <div className="font-bold text-[#22d3ee] font-mono text-sm">@M_MuiN</div>
                  </div>
                ) : (
                  <p>{statusNotice.message}</p>
                )}
              </div>

              <div className="bg-white/[0.04] border border-white/[0.08] rounded-xl p-3.5 mb-5 text-xs text-left">
                <p className="text-[#acedff] font-semibold mb-2">
                  {statusNotice.type === 'expired'
                    ? 'Direct Contact for Reactivation:'
                    : 'To request account activation, contact:'}
                </p>
                <a
                  href="https://t.me/M_MuiN"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-2.5 rounded-xl bg-gradient-to-r from-[#22d3ee]/15 to-[#4f46e5]/15 hover:from-[#22d3ee]/25 hover:to-[#4f46e5]/25 text-white border border-[#22d3ee]/30 transition-all group"
                >
                  <span className="font-bold text-[#22d3ee] group-hover:text-white transition-colors font-mono">
                    Telegram: @M_MuiN
                  </span>
                  <ExternalLink className="w-4 h-4 text-[#22d3ee]" />
                </a>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStatusNotice(null);
                  setTab('login');
                }}
                className="w-full h-11 rounded-xl bg-white/[0.06] text-[#dae2fd] border border-white/10 hover:bg-white/10 transition-colors font-semibold text-sm"
              >
                Back to Login
              </button>
            </div>
          ) : forgotPasswordMode ? (
            <div>
              <button
                type="button"
                onClick={() => setForgotPasswordMode(false)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9aa5c4] hover:text-[#22d3ee] transition-colors mb-4"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Login
              </button>

              <h2 className="text-2xl font-extrabold text-white tracking-tight mb-2">
                Reset Password
              </h2>
              <p className="text-xs text-[#9aa5c4] leading-relaxed mb-6">
                Enter your registered email address and we&apos;ll send you a password reset link.
              </p>

              <form onSubmit={handlePasswordReset} className="space-y-5">
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full h-11 pl-10 pr-4 bg-[#ebf1fc] text-[#0f172a] placeholder:text-slate-400 text-sm font-medium rounded-xl border border-transparent focus:outline-none focus:ring-2 focus:ring-[#4f46e5] transition-all"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#4f46e5] to-[#5b3df5] hover:from-[#4338ca] hover:to-[#4f46e5] text-white font-bold text-xs tracking-wider uppercase shadow-[0_8px_24px_rgba(79,70,229,0.45)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>Send Reset Link</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          ) : tab === 'login' ? (
            <div>
              <h2 className="text-2xl sm:text-[26px] font-extrabold text-white tracking-tight leading-10 mb-6">
                Welcome! <span aria-hidden="true">👋</span>
              </h2>

              <form onSubmit={handleLogin} className="space-y-4">
                {/* Email Input */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    value={email}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField('none')}
                    onChange={(e) => {
                      setAuthReaction('none');
                      setEmail(e.target.value);
                    }}
                    placeholder="example@gmail.com"
                    autoComplete="email"
                    className="w-full h-11 pl-10 pr-4 bg-[#ebf1fc] text-[#0f172a] placeholder:text-slate-400 text-sm font-medium rounded-xl border border-transparent focus:outline-none focus:ring-2 focus:ring-[#4f46e5] transition-all"
                    required
                  />
                </div>

                {/* Password Input */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField('none')}
                    onChange={(e) => {
                      setAuthReaction('none');
                      setPassword(e.target.value);
                    }}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    className="w-full h-11 pl-10 pr-11 bg-[#ebf1fc] text-[#0f172a] placeholder:text-slate-400 text-sm font-medium rounded-xl border border-transparent focus:outline-none focus:ring-2 focus:ring-[#4f46e5] transition-all"
                    required
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-800 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Remember Me & Forgot Password Row */}
                <div className="flex items-center justify-between pt-0.5 pb-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none group">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={rememberMe}
                      onClick={() => setRememberMe((prev) => !prev)}
                      className={`w-4 h-4 rounded flex items-center justify-center transition-colors border ${
                        rememberMe
                          ? 'bg-[#4f46e5] border-[#4f46e5] text-white'
                          : 'bg-white/5 border-white/25 text-transparent hover:border-white/40'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </button>
                    <span className="text-xs text-[#c2c6d6]/85 group-hover:text-white transition-colors">
                      Remember me
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={() => setForgotPasswordMode(true)}
                    className="text-xs text-[#9aa5c4] hover:text-[#22d3ee] transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 rounded-xl bg-gradient-to-r from-[#4f46e5] to-[#5b3df5] hover:from-[#4338ca] hover:to-[#4f46e5] text-white font-bold text-xs tracking-wider uppercase shadow-[0_8px_24px_rgba(79,70,229,0.45)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>LOGIN NOW</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/[0.08]" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                  <span className="bg-[#141a32] px-3 text-[#9aa5c4]/60 font-medium">
                    Or continue with
                  </span>
                </div>
              </div>

              {/* Google Sign-In */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full h-10 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-[#22d3ee]/35 text-white font-medium text-xs transition-all flex items-center justify-center gap-2.5 disabled:opacity-50"
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    fill="#EA4335"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>
          ) : (
            <div>
              <h2 className="text-2xl sm:text-[26px] font-extrabold text-white tracking-tight leading-10 mb-6">
                Create Account
              </h2>

              <form onSubmit={handleRegister} className="space-y-3.5">
                {/* Full Name */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    value={name}
                    onFocus={() => setFocusedField('name')}
                    onBlur={() => setFocusedField('none')}
                    onChange={(e) => {
                      setAuthReaction('none');
                      setName(e.target.value);
                    }}
                    placeholder="Full Name"
                    autoComplete="name"
                    className="w-full h-11 pl-10 pr-4 bg-[#ebf1fc] text-[#0f172a] placeholder:text-slate-400 text-sm font-medium rounded-xl border border-transparent focus:outline-none focus:ring-2 focus:ring-[#4f46e5] transition-all"
                    required
                  />
                </div>

                {/* Email */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    value={email}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField('none')}
                    onChange={(e) => {
                      setAuthReaction('none');
                      setEmail(e.target.value);
                    }}
                    placeholder="example@gmail.com"
                    autoComplete="email"
                    className="w-full h-11 pl-10 pr-4 bg-[#ebf1fc] text-[#0f172a] placeholder:text-slate-400 text-sm font-medium rounded-xl border border-transparent focus:outline-none focus:ring-2 focus:ring-[#4f46e5] transition-all"
                    required
                  />
                </div>

                {/* Password */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField('none')}
                    onChange={(e) => {
                      setAuthReaction('none');
                      setPassword(e.target.value);
                    }}
                    placeholder="Password (min. 6 characters)"
                    autoComplete="new-password"
                    className="w-full h-11 pl-10 pr-11 bg-[#ebf1fc] text-[#0f172a] placeholder:text-slate-400 text-sm font-medium rounded-xl border border-transparent focus:outline-none focus:ring-2 focus:ring-[#4f46e5] transition-all"
                    required
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-800 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Confirm Password */}
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onFocus={() => setFocusedField('confirmPassword')}
                    onBlur={() => setFocusedField('none')}
                    onChange={(e) => {
                      setAuthReaction('none');
                      setConfirmPassword(e.target.value);
                    }}
                    placeholder="Confirm Password"
                    autoComplete="new-password"
                    className="w-full h-11 pl-10 pr-11 bg-[#ebf1fc] text-[#0f172a] placeholder:text-slate-400 text-sm font-medium rounded-xl border border-transparent focus:outline-none focus:ring-2 focus:ring-[#4f46e5] transition-all"
                    required
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-slate-800 transition-colors"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-11 mt-1 rounded-xl bg-gradient-to-r from-[#4f46e5] to-[#5b3df5] hover:from-[#4338ca] hover:to-[#4f46e5] text-white font-bold text-xs tracking-wider uppercase shadow-[0_8px_24px_rgba(79,70,229,0.45)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>CREATE ACCOUNT</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-white/[0.08]" />
                </div>
                <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                  <span className="bg-[#141a32] px-3 text-[#9aa5c4]/60 font-medium">
                    Or continue with
                  </span>
                </div>
              </div>

              {/* Google Sign-In */}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full h-10 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-[#22d3ee]/35 text-white font-medium text-xs transition-all flex items-center justify-center gap-2.5 disabled:opacity-50"
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    fill="#EA4335"
                  />
                </svg>
                <span>Continue with Google</span>
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
