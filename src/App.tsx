import React, { useState, useEffect, useRef } from 'react';
import { Navbar } from './components/Navbar.js';
import { LandingPage } from './components/LandingPage.js';
import { UserDashboard } from './components/UserDashboard.js';
import { AdminDashboard } from './components/AdminDashboard.js';
import { AuthModal } from './components/AuthModal.js';
import { api, getToken, setToken } from './utils/apiClient.js';
import { LanguageCode } from './utils/i18n.js';
import { RefreshCw } from 'lucide-react';

// Safe localStorage utility to prevent private-browsing / sandbox exceptions
const safeStorage = {
  get: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set: (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
  remove: (key: string): void => {
    try {
      localStorage.removeItem(key);
    } catch {}
  }
};

export default function App() {
  const [currentLang, setCurrentLang] = useState<LanguageCode>('en');
  const [currentUser, setCurrentUser] = useState<any | null>(null);
  const [publicInfo, setPublicInfo] = useState<any | null>(null);
  const [currentView, setCurrentView] = useState<'landing' | 'dashboard' | 'admin'>('landing');
  const [authModal, setAuthModal] = useState<{ isOpen: boolean; mode: 'login' | 'register' }>({
    isOpen: false,
    mode: 'login'
  });
  
  // Page Transition Loading Indicator ("every single page clicked should load before opening")
  const [isPageLoading, setIsPageLoading] = useState(false);
  const loadingTimerRef = useRef<any>(null);

  const startPageLoad = (onComplete: () => void, durationMs = 250) => {
    setIsPageLoading(true);
    if (loadingTimerRef.current) clearTimeout(loadingTimerRef.current);
    loadingTimerRef.current = setTimeout(() => {
      onComplete();
      setIsPageLoading(false);
    }, durationMs);
  };

  const setViewSafely = (view: 'landing' | 'dashboard' | 'admin', user: any = currentUser) => {
    let targetView: 'landing' | 'dashboard' | 'admin' = 'landing';
    if (view === 'admin') {
      targetView = user?.role === 'admin' ? 'admin' : (user ? 'dashboard' : 'landing');
    } else if (view === 'dashboard') {
      targetView = user ? 'dashboard' : 'landing';
    }

    startPageLoad(() => {
      setCurrentView(targetView);
      safeStorage.set('hcltechmf_view', targetView);

      const targetHash = targetView === 'dashboard' ? '#dashboard/overview' : `#${targetView}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState({ view: targetView }, '', targetHash);
      }
    });
  };

  const handleLogout = async () => {
    startPageLoad(async () => {
      try {
        await api.logout().catch(() => {});
      } finally {
        setToken(null);
        safeStorage.remove('hcltechmf_view');
        setCurrentUser(null);
        setCurrentView('landing');
      }
    });
  };

  // 10-Minute Activity Auto-Logout Timer for Logged-In Accounts
  useEffect(() => {
    if (!currentUser) return;

    let timeoutId: any;
    const TEN_MINUTES_MS = 10 * 60 * 1000;

    const resetTimer = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        handleLogout();
      }, TEN_MINUTES_MS);
    };

    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    activityEvents.forEach((event) => {
      window.addEventListener(event, resetTimer, { passive: true });
    });

    // Start initial timer
    resetTimer();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      activityEvents.forEach((event) => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [currentUser]);

  // Browser History Back/Forward Popstate Handling
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const state = event.state;
      if (state && state.view) {
        startPageLoad(() => setCurrentView(state.view));
      } else {
        const hash = window.location.hash;
        if (hash.startsWith('#dashboard')) {
          if (currentUser) {
            startPageLoad(() => setCurrentView('dashboard'));
          } else {
            setCurrentView('landing');
          }
        } else if (hash.startsWith('#admin')) {
          if (currentUser?.role === 'admin') {
            startPageLoad(() => setCurrentView('admin'));
          } else {
            setCurrentView('landing');
          }
        } else {
          startPageLoad(() => setCurrentView('landing'));
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentUser]);

  // Check URL parameters and stored language
  useEffect(() => {
    try {
      const savedLang = safeStorage.get('hcltechmf_lang') as LanguageCode;
      if (savedLang) {
        setCurrentLang(savedLang);
        document.documentElement.dir = savedLang === 'ar' ? 'rtl' : 'ltr';
      }

      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref');
      if (ref) {
        setAuthModal({ isOpen: true, mode: 'register' });
      }
    } catch (err) {
      console.warn('Params/Language init note:', err);
    }
  }, []);

  const refreshPublicInfo = async () => {
    try {
      const info = await api.getPublicInfo().catch(() => null);
      if (info) {
        setPublicInfo(info);
      }
    } catch {}
  };

  // Fetch Public Info and verify auth session seamlessly in background
  useEffect(() => {
    let isMounted = true;

    const initApp = async () => {
      try {
        const info = await api.getPublicInfo().catch(() => null);
        if (info && isMounted) {
          setPublicInfo(info);
        }

        const token = getToken();
        if (token) {
          const meRes = await api.getMe().catch(() => null);
          if (meRes?.user && isMounted) {
            setCurrentUser(meRes.user);
            const savedView = safeStorage.get('hcltechmf_view');
            if (savedView === 'admin' && meRes.user?.role === 'admin') {
              setCurrentView('admin');
            } else if (savedView === 'dashboard') {
              setCurrentView('dashboard');
            }
          } else if (isMounted) {
            setToken(null);
            safeStorage.remove('hcltechmf_view');
          }
        }
      } catch (err) {
        console.warn('Initialization note:', err);
      }
    };

    initApp();

    return () => {
      isMounted = false;
    };
  }, []);

  // Re-fetch public settings/video whenever returning to the landing page
  useEffect(() => {
    if (currentView === 'landing') {
      refreshPublicInfo();
    }
  }, [currentView]);

  // Gracefully load Tawk.to live chat widget asynchronously without blocking UI
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (document.getElementById('tawk-script')) return;

    try {
      (window as any).Tawk_API = (window as any).Tawk_API || {};
      (window as any).Tawk_LoadStart = new Date();
      (window as any).Tawk_API.onLoad = () => {
        try {
          const savedView = safeStorage.get('hcltechmf_view');
          if (savedView === 'dashboard' || savedView === 'admin') {
            (window as any).Tawk_API?.hideWidget?.();
          }
        } catch {}
      };

      const s1 = document.createElement('script');
      s1.id = 'tawk-script';
      s1.async = true;
      s1.src = 'https://embed.tawk.to/6ae3ff90aabf503471ba84cd/1k659sjsk';
      s1.charset = 'UTF-8';
      s1.setAttribute('crossorigin', '*');
      s1.onerror = () => {
        // Suppress any network or adblocker failure
      };
      document.body.appendChild(s1);
    } catch {}
  }, []);

  const handleLanguageChange = (lang: LanguageCode) => {
    setCurrentLang(lang);
    safeStorage.set('hcltechmf_lang', lang);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  };

  const handleAuthSuccess = (user: any) => {
    if (!user) return;
    setCurrentUser(user);
    if (user?.role === 'admin') {
      setViewSafely('admin', user);
    } else {
      setViewSafely('dashboard', user);
    }
  };

  const handleNavigateSection = (sectionId: string) => {
    startPageLoad(() => {
      if (currentView !== 'landing') {
        setCurrentView('landing');
        setTimeout(() => {
          const el = document.getElementById(sectionId);
          el?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      } else {
        const el = document.getElementById(sectionId);
        el?.scrollIntoView({ behavior: 'smooth' });
      }
    }, 180);
  };

  // Determine active view safely (never show a blank screen)
  const isDashboard = currentView === 'dashboard' && Boolean(currentUser);
  const isAdmin = currentView === 'admin' && currentUser?.role === 'admin';
  const showLanding = !isDashboard && !isAdmin;

  // Keep Tawk.to floating bubble only on public landing page so it doesn't float over User/Admin workspace buttons
  useEffect(() => {
    try {
      const apiWidget = (window as any).Tawk_API;
      if (!apiWidget) return;
      if (showLanding) {
        apiWidget.showWidget?.();
      } else {
        apiWidget.hideWidget?.();
      }
    } catch {}
  }, [showLanding]);

  return (
    <div className="min-h-screen bg-[#080C14] text-slate-100 flex flex-col font-sans relative overflow-x-clip">
      
      {/* Top Page Progress Loading Bar */}
      {isPageLoading && (
        <div className="fixed top-0 left-0 right-0 z-[100] h-1 bg-slate-900 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 animate-[loading-bar_1s_ease-in-out_infinite] w-full" />
        </div>
      )}

      {/* Page Switching Overlay */}
      {isPageLoading && (
        <div className="fixed inset-0 z-[90] bg-[#060a12]/80 backdrop-blur-[2px] flex flex-col items-center justify-center space-y-3 pointer-events-none transition-opacity duration-200">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-bold text-lg shadow-xl shadow-amber-500/20 animate-pulse">
            <RefreshCw className="h-5 w-5 animate-spin text-slate-950" />
          </div>
          <div className="text-xs font-mono font-medium text-amber-300 tracking-wider uppercase">
            Loading Sovereign Page...
          </div>
        </div>
      )}

      {/* Navbar is displayed on Landing Page */}
      {showLanding && (
        <Navbar
          currentLang={currentLang}
          onLanguageChange={handleLanguageChange}
          currentUser={currentUser}
          onOpenAuth={(mode) => setAuthModal({ isOpen: true, mode })}
          onOpenDashboard={() => setViewSafely('dashboard')}
          onOpenAdmin={() => setViewSafely('admin')}
          onLogout={handleLogout}
          onNavigateSection={handleNavigateSection}
        />
      )}

      {/* Main View Selection */}
      {showLanding && (
        <LandingPage
          currentLang={currentLang}
          onOpenAuth={(mode) => setAuthModal({ isOpen: true, mode })}
          onOpenDashboard={() => setViewSafely('dashboard')}
          currentUser={currentUser}
          publicInfo={publicInfo}
        />
      )}

      {isDashboard && (
        <UserDashboard
          currentLang={currentLang}
          currentUser={currentUser}
          onLogout={handleLogout}
          onBackToHome={() => setViewSafely('landing')}
          onOpenAdmin={currentUser?.role === 'admin' ? () => setViewSafely('admin') : undefined}
        />
      )}

      {isAdmin && (
        <AdminDashboard
          currentUser={currentUser}
          onLogout={handleLogout}
          onBackToPortal={() => setViewSafely('dashboard')}
        />
      )}

      {/* Authentication Modal */}
      <AuthModal
        isOpen={authModal.isOpen}
        initialMode={authModal.mode}
        onClose={() => setAuthModal({ isOpen: false, mode: 'login' })}
        onSuccess={handleAuthSuccess}
      />

    </div>
  );
}
