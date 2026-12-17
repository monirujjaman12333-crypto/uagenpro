/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { UserAgentItem, EngineSettings, ToastState, AppUser } from './types';
import { getInitialSettings, generateUserAgentsBulk } from './utils/generator';
import Header from './components/Header';
import DashboardLayout from './components/DashboardLayout';
import SettingsModal from './components/SettingsModal';
import Toast from './components/Toast';

// Firebase & Auth imports
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, onSnapshot, runTransaction } from 'firebase/firestore';
import { isUserExpired } from './utils/userStatus';
import { RESERVED_SLUGS, getLandingHostLabel } from './utils/shareLink';

import { Loader2 } from 'lucide-react';

// Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import ToolsPage from './pages/ToolsPage';
import UAGeneratorPage from './pages/UAGeneratorPage';
import PhoneNumberGeneratorPage from './pages/PhoneNumberGeneratorPage';
import PhotoResizePage from './pages/PhotoResizePage';
import AddressGeneratorPage from './pages/AddressGeneratorPage';
import AdminPage from './pages/AdminPage';
import PublicLPView from './pages/PublicLPView';
import NameGeneratorPage from './pages/NameGeneratorPage';

// Seed realistic default results matching the user's design screenshots
const SEED_TIMESTAMP = 1719878400000; // standard constant date
const INITIAL_SEEDED_RESULTS: UserAgentItem[] = [
  {
    id: 'seed-1',
    browser: 'chrome',
    browserVersion: 'Chrome 122.0',
    os: 'macos',
    osVersion: 'macOS Sonoma',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    timestamp: SEED_TIMESTAMP,
    starred: false,
  },
  {
    id: 'seed-2',
    browser: 'safari',
    browserVersion: 'Safari 17.4',
    os: 'ios',
    osVersion: 'iOS 17.4',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    device: 'iPhone15,2',
    timestamp: SEED_TIMESTAMP - 60000,
    starred: false,
  },
  {
    id: 'seed-3',
    browser: 'firefox',
    browserVersion: 'Firefox 123.0',
    os: 'windows',
    osVersion: 'Windows 11',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:123.0) Gecko/20100101 Firefox/123.0',
    timestamp: SEED_TIMESTAMP - 120000,
    starred: false,
  },
  {
    id: 'seed-4',
    browser: 'edge',
    browserVersion: 'Edge 121.0',
    os: 'linux',
    osVersion: 'Linux x86_64',
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36 Edg/121.0.0.0',
    timestamp: SEED_TIMESTAMP - 180000,
    starred: false,
  },
];

import AILandingPage from './pages/AILandingPage';

export default function App() {
  // <page>.uagenpro.cv : show only the public landing page, no app / login at all.
  if (getLandingHostLabel()) {
    return (
      <BrowserRouter>
        <PublicLPView />
      </BrowserRouter>
    );
  }
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

function AppContent() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Authentication State
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  // Core Data state
  const [results, setResults] = useState<UserAgentItem[]>(() => {
    try {
      const stored = localStorage.getItem('uagen_results');
      return stored ? JSON.parse(stored) : INITIAL_SEEDED_RESULTS;
    } catch {
      return INITIAL_SEEDED_RESULTS;
    }
  });

  const [settings, setSettings] = useState<EngineSettings>(() => {
    try {
      const stored = localStorage.getItem('uagen_settings');
      return stored ? JSON.parse(stored) : getInitialSettings();
    } catch {
      return getInitialSettings();
    }
  });

  // UI Toasts state
  const [toast, setToast] = useState<ToastState>({
    message: '',
    visible: false,
    type: 'success',
  });

  // Listen for Authentication state change
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocSnap = await getDoc(doc(db, 'users', firebaseUser.uid));
          if (userDocSnap.exists()) {
            const userData = userDocSnap.data();
            
            // If expired, sign out
            if (isUserExpired(userData)) {
              if (userData.status !== 'expired') {
                updateDoc(doc(db, 'users', firebaseUser.uid), { status: 'expired' }).catch(console.error);
              }
              await signOut(auth);
              setCurrentUser(null);
            } else if (userData.status === 'approved') {
              setCurrentUser({
                uid: firebaseUser.uid,
                name: userData.name || 'User',
                email: firebaseUser.email || '',
                role: userData.role || 'user',
                status: userData.status,
                approvedAt: userData.approvedAt,
                expiryDate: userData.expiryDate,
                durationDays: userData.durationDays,
                createdAt: userData.createdAt,
                lastRenewedAt: userData.lastRenewedAt,
                credits: typeof userData.credits === 'number' ? userData.credits : 0,
              });
            } else {
              // Account is pending or rejected
              setCurrentUser(null);
              // Only sign out if we're not just created to avoid race with Auth.tsx
              const creationTime = firebaseUser.metadata.creationTime;
              const isNewUser = creationTime ? (Date.now() - new Date(creationTime).getTime() < 15000) : false;
              if (!isNewUser) {
                await signOut(auth);
              }
            }
          } else {
            // Profile doc doesn't exist yet
            setCurrentUser(null);
            const creationTime = firebaseUser.metadata.creationTime;
            const isNewUser = creationTime ? (Date.now() - new Date(creationTime).getTime() < 30000) : false;
            
            if (!isNewUser) {
              await signOut(auth);
            }
          }
        } catch (error) {
          console.error("Auth check error:", error);
          await signOut(auth);
          setCurrentUser(null);
        }
      } else {
        setCurrentUser(null);
      }
      setAuthChecked(true);
    });

    return () => unsubscribe();
  }, []);

  // Real-time listener to sync user credits/role and kick out banned or expired users immediately
  useEffect(() => {
    if (!currentUser?.uid) return;
    const userRef = doc(db, 'users', currentUser.uid);
    const unsubscribe = onSnapshot(
      userRef,
      async (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        if (data.status === 'banned') {
          await signOut(auth);
          setCurrentUser(null);
          setToast({
            message: 'Your account has been banned by an administrator!',
            visible: true,
            type: 'error',
          });
          navigate('/login');
        } else if (isUserExpired(data)) {
          await signOut(auth);
          setCurrentUser(null);
          setToast({
            message: 'Your account access has expired.',
            visible: true,
            type: 'error',
          });
          navigate('/login');
        } else {
          setCurrentUser((prev) =>
            prev
              ? {
                  ...prev,
                  name: data.name || prev.name,
                  role: data.role || prev.role,
                  status: data.status || prev.status,
                  approvedAt: data.approvedAt ?? prev.approvedAt,
                  expiryDate: data.expiryDate ?? prev.expiryDate,
                  durationDays: data.durationDays ?? prev.durationDays,
                  lastRenewedAt: data.lastRenewedAt ?? prev.lastRenewedAt,
                  credits: typeof data.credits === 'number' ? data.credits : 0,
                }
              : null
          );
        }
      },
      (error) => {
        console.error('User snapshot listener error:', error);
      }
    );
    return () => unsubscribe();
  }, [currentUser?.uid]);

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('uagen_results', JSON.stringify(results));
  }, [results]);

  useEffect(() => {
    localStorage.setItem('uagen_settings', JSON.stringify(settings));
  }, [settings]);

  // Helpers
  const showToast = (message: string, type: ToastState['type'] = 'success') => {
    setToast({ message, visible: true, type });
  };

  const handleGenerate = async (
    browser: any,
    os: any,
    device: string,
    density: number,
    randomize: boolean,
    browserVersionOverride?: string,
    osVersionOverride?: string,
    deviceModelOverride?: string,
    socialMedia?: string,
    iosModelOverride?: string
  ) => {
    if (!currentUser) {
      showToast('Please login first to generate User Agents.', 'error');
      return;
    }

    const isAdmin = currentUser.role === 'admin';
    const currentCredits = typeof currentUser.credits === 'number' ? currentUser.credits : 0;

    if (!isAdmin && currentCredits < density) {
      showToast(
        `Insufficient credits! Need ${density} credits, you only have ${currentCredits} left. Contact Admin (@M_MuiN).`,
        'error'
      );
      return;
    }

    try {
      const newItems = generateUserAgentsBulk(
        browser,
        os,
        device,
        density,
        randomize,
        settings,
        browserVersionOverride,
        osVersionOverride,
        deviceModelOverride,
        socialMedia,
        iosModelOverride
      );

      const creditCost = newItems.length;
      let remainingCredits = currentCredits;

      if (!isAdmin && creditCost > 0) {
        const userRef = doc(db, 'users', currentUser.uid);
        remainingCredits = await runTransaction(db, async (transaction) => {
          const userSnap = await transaction.get(userRef);
          if (!userSnap.exists()) {
            throw new Error('User profile not found.');
          }
          const freshCredits =
            typeof userSnap.data()?.credits === 'number' ? userSnap.data()!.credits : 0;
          if (freshCredits < creditCost) {
            throw new Error(
              `Insufficient credits! Need ${creditCost} credits, you have ${freshCredits} left.`
            );
          }
          const updatedCredits = freshCredits - creditCost;
          transaction.update(userRef, { credits: updatedCredits });
          return updatedCredits;
        });

        setCurrentUser((prev) =>
          prev ? { ...prev, credits: remainingCredits } : null
        );
      }

      // Replace old results with new results
      setResults(newItems);
      if (isAdmin) {
        showToast(`Generated ${newItems.length} browser identities successfully!`, 'success');
      } else {
        showToast(
          `Generated ${newItems.length} UAs! (-${creditCost} credits · Remaining: ${remainingCredits})`,
          'success'
        );
      }
    } catch (err: any) {
      const errorMsg = err?.message || 'Compatible profile not available for this combination';
      showToast(errorMsg, 'error');
    }
  };

  const handleClearResults = () => {
    setResults([]);
    showToast('Session results completely purged', 'info');
  };

  const isLoginPage = location.pathname === '/login';
  // Public landing page links: /<page-name>/<unique-id> (also old /view/... and /p/... links)
  const pathParts = location.pathname.split('/').filter(Boolean);
  const isShortLink =
    (pathParts.length === 1 || pathParts.length === 2) &&
    !RESERVED_SLUGS.includes(pathParts[0]);
  const isPublicView =
    location.pathname.startsWith('/view/') ||
    location.pathname.startsWith('/p/') ||
    isShortLink;
  const isDashboardRoute =
    location.pathname === '/tools' ||
    location.pathname.startsWith('/tools/') ||
    location.pathname === '/admin' ||
    location.pathname.startsWith('/admin/');

  const handleLogout = async () => {
    await signOut(auth);
    setCurrentUser(null);
    showToast('Logged out successfully!', 'info');
    navigate('/login');
  };

  const routeElement = (
    <Routes>
      {/* Default root path handling */}
      <Route
        path="/"
        element={
          currentUser ? <Navigate to="/tools" replace /> : <HomePage />
        }
      />

      {/* Login Page Route */}
      <Route
        path="/login"
        element={
          <LoginPage
            currentUser={currentUser}
            onAuthSuccess={(user) => setCurrentUser(user)}
            showToast={showToast}
          />
        }
      />

      {/* Dashboard / Tools Page Route */}
      <Route path="/tools" element={<ToolsPage currentUser={currentUser} />} />

      {/* UA Generator Route */}
      <Route
        path="/tools/ua-generator"
        element={
          <UAGeneratorPage
            currentUser={currentUser}
            onGenerate={handleGenerate}
            settings={settings}
            onUpdateSettings={setSettings}
            onShowToast={showToast}
            results={results}
            onClearResults={handleClearResults}
          />
        }
      />

      {/* Number Generator Route */}
      <Route
        path="/tools/phone-generator"
        element={
          <PhoneNumberGeneratorPage
            currentUser={currentUser}
            onShowToast={showToast}
          />
        }
      />

      {/* Address Generator Route */}
      <Route
        path="/tools/address-generator"
        element={
          <AddressGeneratorPage
            currentUser={currentUser}
            onShowToast={showToast}
          />
        }
      />

      {/* Photo Resize Route */}
      <Route
        path="/tools/photo-resize"
        element={
          <PhotoResizePage
            currentUser={currentUser}
            onShowToast={showToast}
          />
        }
      />

      {/* Landing Page tool (Generate with AI / My Projects / Offer Directory) */}
      <Route
        path="/tools/offer-directory"
        element={
          <AILandingPage
            currentUser={currentUser}
            onShowToast={showToast}
          />
        }
      />

      {/* AI Landing Page Builder Route */}
      <Route
        path="/tools/ai-landing"
        element={
          <AILandingPage
            currentUser={currentUser}
            onShowToast={showToast}
          />
        }
      />

      {/* Name Generator Route */}
      <Route
        path="/tools/name-generator"
        element={
          <NameGeneratorPage
            currentUser={currentUser}
            onShowToast={showToast}
          />
        }
      />

      {/* Admin Page Route */}
      <Route
        path="/admin"
        element={
          <AdminPage currentUser={currentUser} showToast={showToast} />
        }
      />

      {/* Public Shareable Landing Page View */}
      <Route path="/view/:userId/:offerId" element={<PublicLPView />} />

      {/* Clean public link for CPA traffic: /<page-name>/<unique-id> (no login needed).
          Existing fixed routes above always win over this one. */}
      <Route path="/p/:slug/:shortId" element={<PublicLPView />} />
      <Route path="/:slug/:shortId" element={<PublicLPView />} />
      {/* Admin link: /<page-name> only (no id) */}
      <Route path="/:slug" element={<PublicLPView />} />

      {/* Fallback Catch All redirect */}
      <Route
        path="*"
        element={
          currentUser ? (
            <Navigate to="/tools" replace />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  );

  return (
    <div className="min-h-screen bg-[#0b1326] text-[#dae2fd] font-sans antialiased overflow-x-clip flex flex-col">
      {!authChecked && !isPublicView ? (
        <div className="flex-grow flex flex-col items-center justify-center min-h-screen">
          <Loader2 className="w-10 h-10 text-[#22d3ee] animate-spin mb-4 shadow-[0_0_15px_rgba(34,211,238,0.2)]" />
          <p className="text-xs text-[#c2c6d6]/60 font-mono tracking-widest uppercase">
            Initializing Secure Session...
          </p>
        </div>
      ) : isDashboardRoute ? (
        <DashboardLayout currentUser={currentUser} onLogout={handleLogout}>
          {routeElement}
        </DashboardLayout>
      ) : (
        <>
          {/* Dynamic Ambient Blur Backgrounds */}
          {!isPublicView && (
            isLoginPage ? (
              <>
                <div className="fixed inset-0 bg-[#0b1024] pointer-events-none z-0" />
                <div className="fixed top-[-15%] left-[-12%] w-[55%] h-[65%] rounded-full bg-[#3b28cc] filter blur-[140px] opacity-40 pointer-events-none z-0" />
                <div className="fixed bottom-[-18%] right-[-10%] w-[50%] h-[55%] rounded-full bg-[#06b6d4] filter blur-[150px] opacity-30 pointer-events-none z-0" />
              </>
            ) : (
              <>
                <div className="fixed top-[10%] left-[-10%] w-[45%] h-[45%] rounded-full bg-[#adc6ff] filter blur-[110px] opacity-[0.08] pointer-events-none z-0"></div>
                <div className="fixed bottom-[-10%] right-[-10%] w-[45%] h-[45%] rounded-full bg-[#571bc1] filter blur-[110px] opacity-10 pointer-events-none z-0"></div>
              </>
            )
          )}

          {/* Header */}
          {!isPublicView && !isLoginPage && (
            <Header currentUser={currentUser} onLogout={handleLogout} />
          )}

          {/* Main Container */}
          <main
            className={
              isPublicView
                ? 'w-full min-h-screen relative'
                : isLoginPage
                ? 'relative z-10 flex-grow flex flex-col w-full min-h-screen'
                : `relative z-10 pt-28 lg:pt-24 flex-grow flex flex-col w-full ${
                    location.pathname === '/'
                      ? ''
                      : 'px-4 md:px-8 max-w-7xl mx-auto pb-4'
                  }`
            }
          >
            <div className="flex-grow flex flex-col justify-between">
              <div className="flex-grow flex flex-col">{routeElement}</div>

              {/* Consistent Footer (not on login page, home page, or public view) */}
              {!isLoginPage && location.pathname !== '/' && !isPublicView && (
                <footer className="mt-20 md:mt-40 py-6 border-t border-white/[0.06] flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] uppercase tracking-widest">
                  <div className="text-slate-500">
                    &copy; {new Date().getFullYear()} UA GEN. All rights reserved.
                  </div>
                  <div className="flex items-center gap-4">
                    {!currentUser && (
                      <div className="flex items-center gap-4 mr-4">
                        <button
                          onClick={() => navigate('/login')}
                          className="text-slate-400 hover:text-[#22d3ee] transition-colors"
                        >
                          Login
                        </button>
                        <button
                          onClick={() => navigate('/login')}
                          className="text-slate-400 hover:text-[#a78bfa] transition-colors"
                        >
                          Sign Up
                        </button>
                      </div>
                    )}
                    <span className="text-slate-500">
                      Made by{' '}
                      <a
                        href="https://t.me/M_MuiN"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#22d3ee] font-bold hover:text-[#4cd7f6] transition-colors cursor-pointer"
                      >
                        @M_MuiN
                      </a>
                    </span>
                  </div>
                </footer>
              )}
            </div>
          </main>
        </>
      )}

      {/* Settings Panel slide-over */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={setSettings}
      />

      {/* Animated Action Toasts */}
      <Toast toast={toast} onClose={() => setToast((prev) => ({ ...prev, visible: false }))} />
    </div>
  );
}
