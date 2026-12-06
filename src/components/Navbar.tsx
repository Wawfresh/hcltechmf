import React, { useState } from 'react';
import { ChevronDown, Menu, X, ArrowUpRight, LogOut, User as UserIcon, Globe } from 'lucide-react';
import { LanguageCode, SUPPORTED_LANGUAGES, getTranslation } from '../utils/i18n.js';

interface NavbarProps {
  currentLang: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  currentUser: any | null;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenDashboard: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentLang,
  onLanguageChange,
  currentUser,
  onOpenAuth,
  onOpenDashboard,
  onOpenAdmin,
  onLogout,
  onNavigateSection
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);

  const t = (key: string) => getTranslation(currentLang, key);
  const currentLangObj = SUPPORTED_LANGUAGES.find(l => l.code === currentLang) || SUPPORTED_LANGUAGES[0];

  const handleNavClick = (sectionId: string) => {
    onNavigateSection(sectionId);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/[0.08] bg-[#060a12]/90 backdrop-blur-xl transition-all">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 sm:gap-6 px-3 sm:px-6 lg:px-8">
        
        {/* Zone 1: Established Brand Wordmark & Sovereign Geometric Emblem */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={() => handleNavClick('hero')}
            className="group flex items-center gap-2 text-left focus:outline-none cursor-pointer"
          >
            {/* Geometric Financial Emblem */}
            <div className="relative flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 border border-amber-500/40 shadow-md shadow-amber-500/10 shrink-0">
              <div className="absolute w-3 h-3 border-t-2 border-l-2 border-amber-400 rotate-45 -translate-y-0.5"></div>
              <div className="absolute w-2 h-2 bg-amber-400 rounded-sm"></div>
            </div>

            <div className="flex flex-col">
              <span className="text-base sm:text-lg font-bold tracking-tight text-white group-hover:text-amber-200 transition-colors whitespace-nowrap">
                HCLTech<span className="gold-gradient-text font-extrabold">MF</span>
              </span>
            </div>
          </button>
        </div>

        {/* Zone 2: Desktop Navigation Links (Visible on Large Tablet/Desktop lg: 1024px+) */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-7 text-xs font-medium tracking-wide text-slate-300 uppercase shrink">
          <button
            onClick={() => handleNavClick('about')}
            className="hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer py-1"
          >
            {t('nav_about')}
          </button>
          <button
            onClick={() => handleNavClick('trust')}
            className="hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer py-1"
          >
            {t('nav_trust')}
          </button>
          <button
            onClick={() => handleNavClick('how')}
            className="hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer py-1"
          >
            {t('nav_how_it_works')}
          </button>
          <button
            onClick={() => handleNavClick('video')}
            className="hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer py-1"
          >
            {t('nav_video')}
          </button>
          <button
            onClick={() => handleNavClick('calculator')}
            className="hover:text-amber-300 transition-colors whitespace-nowrap cursor-pointer py-1"
          >
            {t('nav_calculator')}
          </button>
        </nav>

        {/* Zone 3: Language Selector & User/Auth Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          
          {/* Refined Glass Language Selector */}
          <div className="relative">
            <button
              onClick={() => setLangDropdownOpen(!langDropdownOpen)}
              className="flex items-center gap-1 sm:gap-1.5 rounded-lg border border-slate-800/80 bg-slate-900/80 px-2 sm:px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white transition-colors cursor-pointer"
              aria-label="Change language"
            >
              <Globe className="h-3.5 w-3.5 text-amber-400/90" />
              <span className="text-xs uppercase font-mono">{currentLangObj.code}</span>
              <ChevronDown className="h-3 w-3 text-slate-500" />
            </button>

            {langDropdownOpen && (
              <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-800 bg-[#0a0f1d]/98 p-1.5 shadow-2xl backdrop-blur-2xl z-50">
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      onLanguageChange(lang.code);
                      setLangDropdownOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs text-left transition-colors cursor-pointer ${
                      currentLang === lang.code
                        ? 'bg-amber-500/10 text-amber-300 font-semibold border border-amber-500/20'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                    }`}
                  >
                    <span>{lang.flag}</span>
                    <span>{lang.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {currentUser ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              {currentUser?.role === 'admin' && (
                <button
                  onClick={onOpenAdmin}
                  className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
                >
                  {t('nav_admin')}
                </button>
              )}
              <button
                onClick={onOpenDashboard}
                className="gold-button flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">{t('nav_dashboard')}</span>
              </button>
              <button
                onClick={onLogout}
                title={t('nav_logout')}
                className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-400 hover:text-rose-400 hover:border-rose-900/40 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => onOpenAuth('login')}
                className="hidden sm:block text-xs font-semibold text-slate-300 hover:text-white px-2 py-1.5 transition-colors whitespace-nowrap cursor-pointer uppercase tracking-wider"
              >
                {t('nav_login')}
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                className="gold-button flex items-center gap-1 rounded-lg px-3 sm:px-3.5 py-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{t('nav_register')}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Mobile/Tablet Menu Hamburger Button (Visible on screens < lg: 1024px) */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white cursor-pointer shrink-0"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Dropdown Navigation Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-amber-500/20 bg-[#0a0f1d]/98 px-4 py-5 space-y-4 backdrop-blur-2xl max-h-[calc(100vh-4rem)] overflow-y-auto shadow-2xl animate-in slide-in-from-top-2 duration-200">
          
          <nav className="flex flex-col space-y-1 text-xs font-semibold text-slate-300 uppercase tracking-wider">
            <button
              onClick={() => handleNavClick('about')}
              className="text-left py-2.5 px-3 rounded-lg hover:bg-slate-800/60 hover:text-amber-300 transition-colors cursor-pointer"
            >
              {t('nav_about')}
            </button>
            <button
              onClick={() => handleNavClick('trust')}
              className="text-left py-2.5 px-3 rounded-lg hover:bg-slate-800/60 hover:text-amber-300 transition-colors cursor-pointer"
            >
              {t('nav_trust')}
            </button>
            <button
              onClick={() => handleNavClick('how')}
              className="text-left py-2.5 px-3 rounded-lg hover:bg-slate-800/60 hover:text-amber-300 transition-colors cursor-pointer"
            >
              {t('nav_how_it_works')}
            </button>
            <button
              onClick={() => handleNavClick('video')}
              className="text-left py-2.5 px-3 rounded-lg hover:bg-slate-800/60 hover:text-amber-300 transition-colors cursor-pointer"
            >
              {t('nav_video')}
            </button>
            <button
              onClick={() => handleNavClick('calculator')}
              className="text-left py-2.5 px-3 rounded-lg hover:bg-slate-800/60 hover:text-amber-300 transition-colors cursor-pointer"
            >
              {t('nav_calculator')}
            </button>
          </nav>

          <div className="pt-3 border-t border-slate-800/80 flex flex-col gap-2.5">
            {currentUser ? (
              <>
                <button
                  onClick={() => {
                    onOpenDashboard();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-center py-3 rounded-xl gold-button text-xs font-extrabold uppercase tracking-wider shadow-md"
                >
                  {t('nav_dashboard')}
                </button>
                {currentUser?.role === 'admin' && (
                  <button
                    onClick={() => {
                      onOpenAdmin();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full text-center py-2.5 rounded-xl border border-amber-500/30 text-amber-300 bg-amber-500/10 text-xs font-bold uppercase tracking-wider"
                  >
                    {t('nav_admin')}
                  </button>
                )}
                <button
                  onClick={() => {
                    onLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-center py-2 text-rose-400 hover:text-rose-300 text-xs font-semibold uppercase tracking-wider"
                >
                  {t('nav_logout')}
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  onClick={() => {
                    onOpenAuth('login');
                    setMobileMenuOpen(false);
                  }}
                  className="py-3 rounded-xl border border-slate-700 bg-slate-900 text-slate-200 text-center text-xs font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors"
                >
                  {t('nav_login')}
                </button>
                <button
                  onClick={() => {
                    onOpenAuth('register');
                    setMobileMenuOpen(false);
                  }}
                  className="py-3 rounded-xl gold-button text-center text-xs font-extrabold uppercase tracking-wider shadow-md"
                >
                  {t('nav_register')}
                </button>
              </div>
            )}
          </div>

        </div>
      )}
    </header>
  );
};
