import React, { useState } from 'react';
import {
  ShieldCheck,
  TrendingUp,
  Lock,
  Landmark,
  ArrowRight,
  Play,
  X,
  ChevronRight,
  CheckCircle2,
  BarChart3,
  Clock,
  Compass,
  Building2,
  FileText
} from 'lucide-react';
import { LanguageCode, getTranslation } from '../utils/i18n.js';

interface LandingPageProps {
  currentLang: LanguageCode;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenDashboard: () => void;
  currentUser: any | null;
  publicInfo: any | null;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  currentLang,
  onOpenAuth,
  onOpenDashboard,
  currentUser,
  publicInfo
}) => {
  const t = (key: string) => getTranslation(currentLang, key);

  // Video modal state
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);

  // Calculator state
  const plans = publicInfo?.plansSummary || [];
  const [selectedPlanId, setSelectedPlanId] = useState<string>(plans[0]?.id || 'plan_prime_yield');
  const [calcAmount, setCalcAmount] = useState<number>(2500);

  const selectedPlan = plans.find((p: any) => p.id === selectedPlanId) || plans[0] || {
    id: 'default',
    name: 'HCL Prime Capital Growth',
    dailyRoiPercent: 1.25,
    durationDays: 14,
    minAmount: 500,
    maxAmount: 4999
  };

  const calculatedDailyProfit = Number(((calcAmount * (selectedPlan.dailyRoiPercent || 1.25)) / 100).toFixed(2));
  const calculatedTotalProfit = Number((calculatedDailyProfit * (selectedPlan.durationDays || 14)).toFixed(2));
  const calculatedTotalReturn = Number((calcAmount + calculatedTotalProfit).toFixed(2));

  const settings = publicInfo?.settings || {
    videoTitle: 'HCLTechMF Institutional Annual Asset Outlook & Strategic Performance',
    videoSubtitle: 'Watch our Chief Investment Officer review sovereign yield architecture, risk modeling framework, and audited mutual funds execution.',
    videoEmbedUrl: '',
    videoUrl: '',
    announcementText: 'Q4 Capital Allocation Strategy active: All mutual fund portfolios audited by Tier-1 independent custodians.',
    announcementActive: true,
    companyEmail: 'advisory@hcltechmf.com',
    companyPhone: '+1 (800) 555-HCLT',
    companyAddress: 'Level 42, One Canada Square, Financial District, London E14 5AA'
  };

  const activeVideoUrl = (settings.videoEmbedUrl || settings.videoUrl || '').trim();
  const isDirectVideoPreview = /\.(mp4|webm|m4v|mov)(\?.*)?$/i.test(activeVideoUrl);

  return (
    <div className="relative min-h-screen bg-[#060a12] text-slate-100 overflow-x-clip selection:bg-amber-500/20 selection:text-amber-200">
      
      {/* 1. Global Announcement Banner */}
      {settings.announcementActive && settings.announcementText && (
        <div className="bg-gradient-to-r from-slate-950 via-[#101728] to-slate-950 border-b border-amber-500/15 py-2 px-4 text-center">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2.5 text-xs font-medium text-amber-200/90 tracking-wide">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-amber-400 shrink-0"></span>
            <span>{settings.announcementText}</span>
          </div>
        </div>
      )}

      {/* 2. Hero Section — Immersive Cinematic Asset Management Vignette */}
      <section id="hero" className="relative pt-6 pb-16 sm:pt-8 sm:pb-20 md:pt-12 md:pb-24 overflow-hidden border-b border-white/[0.08]">
        {/* Soft atmospheric depth lights */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[450px] bg-gradient-to-tr from-amber-500/8 via-blue-900/10 to-transparent blur-3xl pointer-events-none rounded-full" />
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-amber-500/5 blur-3xl pointer-events-none rounded-full" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Column: Core Proposition */}
            <div className="lg:col-span-7 space-y-7">
              
              {/* Institutional Badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3.5 py-1 text-xs font-semibold text-amber-300 tracking-wide uppercase font-mono">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                <span>{t('hero_badge')}</span>
              </div>

              {/* Headline */}
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.08] text-balance">
                Next-Generation <span className="gold-gradient-text">Mutual Funds</span> &amp; Sovereign Capital Yield
              </h1>

              {/* Subtext */}
              <p className="text-sm sm:text-base md:text-lg text-slate-300 leading-relaxed max-w-2xl">
                {t('hero_subtext')}
              </p>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center gap-4">
                {currentUser ? (
                  <button
                    onClick={onOpenDashboard}
                    className="gold-button flex items-center gap-2 rounded-xl px-7 py-3.5 text-xs uppercase font-bold tracking-wider cursor-pointer"
                  >
                    <span>{t('nav_dashboard')}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <>
                    <button
                      onClick={() => onOpenAuth('register')}
                      className="gold-button flex items-center gap-2 rounded-xl px-7 py-3.5 text-xs uppercase font-bold tracking-wider cursor-pointer"
                    >
                      <span>{t('hero_cta_open')}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        const el = document.getElementById('how');
                        el?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="gold-button-outline flex items-center gap-2 rounded-xl px-6 py-3.5 text-xs uppercase font-semibold tracking-wider cursor-pointer"
                    >
                      <span>{t('hero_cta_explore')}</span>
                    </button>
                  </>
                )}
              </div>

              {/* Trust Subtext */}
              <div className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400 border-t border-slate-800/80">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Tier-1 Segregated Custody</span>
                </div>
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>Audited Capital Solvency</span>
                </div>
              </div>

            </div>

            {/* Right Column: Sovereign Capital Monitor Glass Card */}
            <div className="lg:col-span-5 relative">
              <div className="glass-panel-gold rounded-2xl p-6 space-y-6">
                
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Institutional Yield Engine
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-amber-300/80">AUDITED 2026</span>
                </div>

                {/* Performance Highlights */}
                <div className="space-y-5">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <div className="text-xs text-slate-400 uppercase tracking-wider">Historical Capital Growth</div>
                      <div className="text-3xl font-bold font-mono gold-gradient-text pt-1 tabular-nums">+192.4%</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-400 uppercase tracking-wider">Daily Dividend Rate</div>
                      <div className="text-sm font-bold font-mono text-emerald-400 pt-1 tabular-nums">1.25% - 3.20% / day</div>
                    </div>
                  </div>

                  {/* Progress Meter */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-slate-300 font-mono">
                      <span>Capital Protection Ratio</span>
                      <span className="text-emerald-400 font-bold">100% Guaranteed</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-400 w-full" />
                    </div>
                  </div>

                  {/* 3 Fund Tiers Summary */}
                  <div className="grid grid-cols-3 gap-2.5 pt-2">
                    <div className="rounded-xl border border-white/10 bg-slate-950/70 p-3 text-center">
                      <div className="text-[10px] uppercase text-slate-400 font-semibold">Prime Fund</div>
                      <div className="text-xs font-bold text-amber-300 font-mono pt-1">1.25% / day</div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-slate-950/70 p-3 text-center">
                      <div className="text-[10px] uppercase text-slate-400 font-semibold">Quantum</div>
                      <div className="text-xs font-bold text-amber-300 font-mono pt-1">2.10% / day</div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-slate-950/70 p-3 text-center">
                      <div className="text-[10px] uppercase text-slate-400 font-semibold">Sovereign</div>
                      <div className="text-xs font-bold text-amber-300 font-mono pt-1">3.20% / day</div>
                    </div>
                  </div>
                </div>

                {/* Footer Call to Action */}
                <div className="pt-2 space-y-4">
                  <button
                    onClick={() => onOpenAuth('register')}
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900/90 border border-amber-500/30 hover:border-amber-400 py-3 text-xs font-bold text-amber-300 uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <span>Subscribe via Client Portal</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>

                  {/* Moved Executive Market Outlook Video Card */}
                  <div className="pt-2 border-t border-white/10">
                    <div
                      onClick={() => setIsVideoModalOpen(true)}
                      className="rounded-2xl border border-white/10 bg-slate-950 overflow-hidden shadow-2xl relative aspect-video group cursor-pointer hover:border-amber-500/40 transition-all"
                    >
                      {isDirectVideoPreview && (
                        <video
                          key={activeVideoUrl}
                          src={`${activeVideoUrl}#t=0.001`}
                          muted
                          playsInline
                          preload="metadata"
                          className="absolute inset-0 w-full h-full object-cover opacity-45 pointer-events-none"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-br from-[#0c1424]/80 via-[#080d1a]/75 to-[#04060c]/85 flex flex-col items-center justify-center p-4 text-center">
                        <div className="relative z-10 space-y-2.5 max-w-xs">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsVideoModalOpen(true);
                            }}
                            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 to-amber-600 text-slate-950 shadow-2xl shadow-amber-500/40 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                            aria-label="Play executive briefing video"
                          >
                            <Play className="h-5 w-5 fill-slate-950 ml-0.5" />
                          </button>

                          <div className="space-y-0.5">
                            <div className="text-xs sm:text-sm font-bold text-white">
                              {settings.videoTitle || 'HCLTechMF Executive Market Outlook'}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Click to launch the institutional briefing broadcast
                            </div>
                          </div>
                        </div>

                        {/* Video Badge */}
                        <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 text-[10px] font-mono text-slate-400 bg-slate-950/90 px-2.5 py-0.5 rounded-md border border-slate-800">
                          <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                          <span>OFFICIAL BROADCAST // CIO BRIEFING</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* 3-Column Quantitative Proof Strip */}
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-white/[0.08] pt-10">
            <div className="glass-card rounded-2xl p-5 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                <Landmark className="h-6 w-6" />
              </div>
              <div>
                <div className="text-2xl font-bold font-mono text-white tabular-nums">{t('hero_stat_aum')}</div>
                <div className="text-xs text-slate-400 uppercase tracking-wider">{t('hero_stat_aum_label')}</div>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                <TrendingUp className="h-6 w-6" />
              </div>
              <div>
                <div className="text-2xl font-bold font-mono text-white tabular-nums">{t('hero_stat_roi')}</div>
                <div className="text-xs text-slate-400 uppercase tracking-wider">{t('hero_stat_roi_label')}</div>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <div className="text-2xl font-bold font-mono text-white tabular-nums">{t('hero_stat_days')}</div>
                <div className="text-xs text-slate-400 uppercase tracking-wider">{t('hero_stat_days_label')}</div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3. About & Institutional Value Pillars */}
      <section id="about" className="py-20 md:py-28 border-b border-white/[0.08] bg-[#080d1a]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          <div className="max-w-3xl space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest gold-gradient-text font-mono">
              About HCLTechMF
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-tight text-balance">
              Engineered at the Intersection of Sovereign Capital and Quantitative Precision
            </h2>
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
              Founded to democratize access to elite institutional mutual fund structures, HCLTechMF blends high-frequency liquidity management, commercial debt syndicates, and audited algorithmic yield models. Every client balance is ring-fenced and backed by audited asset reserves.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Compass className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">Quantitative Asset Allocation</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Portfolios dynamically distribute risk across non-correlated equities, government debt instruments, and high-yield synthetic liquidity markets.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <BarChart3 className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">Daily Dividend Distribution</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Accrued earnings are calculated and credited automatically every 24 hours. Investors can monitor, compound, or liquidate returns freely.
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <Building2 className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">Custodial Governance</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Operating with transparent capital solvency reserves, client funds are strictly insulated from operational liabilities.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* 4. Custody & Trust Bento Grid */}
      <section id="trust" className="py-20 md:py-28 border-b border-white/[0.08]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
            <span className="text-xs font-bold uppercase tracking-widest gold-gradient-text font-mono">
              Custody &amp; Governance
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-tight text-balance">
              {t('trust_title')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              {t('trust_sub')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                <Lock className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-white">{t('trust_card1_title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t('trust_card1_desc')}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <TrendingUp className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-white">{t('trust_card2_title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t('trust_card2_desc')}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-white">{t('trust_card3_title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t('trust_card3_desc')}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-white">{t('trust_card4_title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t('trust_card4_desc')}
              </p>
            </div>

          </div>

        </div>
      </section>

      {/* 5. How It Works (4-Step Lifecycle) */}
      <section id="how" className="py-20 md:py-28 border-b border-white/[0.08] bg-[#080d1a]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          <div className="max-w-2xl space-y-3 mb-16">
            <span className="text-xs font-bold uppercase tracking-widest gold-gradient-text font-mono">
              Client Lifecycle
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-tight">
              {t('how_title')}
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm">
              {t('how_sub')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            
            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="text-xs font-mono font-bold text-amber-300 tracking-wider">STEP 01</div>
              <h3 className="text-sm font-bold text-white">{t('how_step1_title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t('how_step1_desc')}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="text-xs font-mono font-bold text-amber-300 tracking-wider">STEP 02</div>
              <h3 className="text-sm font-bold text-white">{t('how_step2_title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t('how_step2_desc')}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="text-xs font-mono font-bold text-amber-300 tracking-wider">STEP 03</div>
              <h3 className="text-sm font-bold text-white">{t('how_step3_title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t('how_step3_desc')}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="text-xs font-mono font-bold text-amber-300 tracking-wider">STEP 04</div>
              <h3 className="text-sm font-bold text-white">{t('how_step4_title')}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                {t('how_step4_desc')}
              </p>
            </div>

          </div>

          {/* Prompt banner to visit dashboard for MUTUAL FUNDS PLANS */}
          <div className="mt-12 glass-panel-gold rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center md:text-left">
              <div className="text-base font-bold text-white">
                Looking for Active Mutual Fund Plans?
              </div>
              <div className="text-xs text-slate-300">
                Explore our full suite of fixed-income and high-yield plans with custom duration inside your authenticated dashboard.
              </div>
            </div>
            <button
              onClick={currentUser ? onOpenDashboard : () => onOpenAuth('register')}
              className="gold-button flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer uppercase tracking-wider"
            >
              <span>{currentUser ? 'Access Client Portal' : 'Open Account to View Plans'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

        </div>
      </section>



      {/* Video Modal Player */}
      {isVideoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xl p-4">
          <div className="relative w-full max-w-4xl rounded-2xl border border-slate-700 bg-slate-950 overflow-hidden shadow-2xl">
            
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900">
              <span className="text-xs font-semibold text-slate-300">
                {settings.videoTitle || 'HCLTechMF Market Outlook'}
              </span>
              <button
                onClick={() => setIsVideoModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="aspect-video w-full bg-black">
              {(() => {
                const rawUrl = activeVideoUrl;
                if (!rawUrl) {
                  return (
                    <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 font-mono p-6 text-center">
                      {!publicInfo ? 'Loading institutional briefing video...' : 'No briefing video configured yet.'}
                    </div>
                  );
                }

                // 1. YouTube link conversion
                const ytMatch = rawUrl.match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/i);
                if (ytMatch && ytMatch[1]) {
                  const embedUrl = `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=1&rel=0`;
                  return (
                    <iframe
                      src={embedUrl}
                      title="HCLTechMF Executive Briefing"
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  );
                }

                // 2. Vimeo link conversion
                const vimeoMatch = rawUrl.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
                if (vimeoMatch && vimeoMatch[1]) {
                  const vimeoUrl = `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;
                  return (
                    <iframe
                      src={vimeoUrl}
                      title="HCLTechMF Executive Briefing"
                      className="w-full h-full border-0"
                      allow="autoplay; fullscreen; picture-in-picture"
                      allowFullScreen
                    />
                  );
                }

                // 3. Direct Video file (.mp4, .webm, .m4v, .mov)
                const isDirectVideo = /\.(mp4|webm|m4v|mov)(\?.*)?$/i.test(rawUrl);
                if (isDirectVideo) {
                  return (
                    <video
                      key={rawUrl}
                      src={rawUrl}
                      controls
                      autoPlay
                      playsInline
                      preload="auto"
                      className="w-full h-full object-contain bg-black"
                    />
                  );
                }

                // 4. Fallback: Standard Embed iframe
                return (
                  <iframe
                    src={rawUrl}
                    title="HCLTechMF Executive Briefing"
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                );
              })()}
            </div>

          </div>
        </div>
      )}

      {/* 7. Interactive Yield Estimator */}
      <section id="calculator" className="py-20 md:py-28 border-b border-white/[0.08] bg-[#080d1a]/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-16">
            <span className="text-xs font-bold uppercase tracking-widest gold-gradient-text font-mono">
              Portfolio Modeling
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white tracking-tight">
              {t('calc_title')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              {t('calc_sub')}
            </p>
          </div>

          <div className="max-w-4xl mx-auto glass-panel rounded-2xl p-6 sm:p-8">
            <div className="grid md:grid-cols-2 gap-8">
              
              {/* Left Side: Inputs */}
              <div className="space-y-6">
                
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    {t('calc_plan')}
                  </label>
                  <select
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-xs text-white focus:border-amber-400 focus:outline-none transition-colors"
                  >
                    {plans.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.dailyRoiPercent}% / day · {p.durationDays} Days)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      {t('calc_amount')}
                    </label>
                    <span className="text-sm font-mono font-bold text-amber-300 tabular-nums">
                      ${calcAmount.toLocaleString()}
                    </span>
                  </div>

                  <input
                    type="range"
                    min={selectedPlan.minAmount || 500}
                    max={selectedPlan.maxAmount || 50000}
                    step={100}
                    value={calcAmount}
                    onChange={(e) => setCalcAmount(Number(e.target.value))}
                    className="w-full h-2 rounded-lg bg-slate-800 appearance-none cursor-pointer accent-amber-400"
                  />

                  <div className="flex justify-between text-xs text-slate-400 mt-2 font-mono">
                    <span>Min: ${selectedPlan.minAmount?.toLocaleString() || '500'}</span>
                    <span>Max: ${selectedPlan.maxAmount?.toLocaleString() || '50,000'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-white/10 bg-slate-950/80 p-3 space-y-1">
                    <div className="text-slate-400">{t('calc_duration')}</div>
                    <div className="text-sm font-bold text-white font-mono">
                      {selectedPlan.durationDays || 14} Days
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-slate-950/80 p-3 space-y-1">
                    <div className="text-slate-400">{t('calc_daily_rate')}</div>
                    <div className="text-sm font-bold text-emerald-400 font-mono">
                      {selectedPlan.dailyRoiPercent || 1.25}% / Day
                    </div>
                  </div>
                </div>

              </div>

              {/* Right Side: Projected Outcome Card */}
              <div className="rounded-2xl border border-amber-500/20 bg-gradient-to-b from-[#111A2E] to-[#0A101C] p-6 flex flex-col justify-between space-y-6">
                
                <div className="space-y-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-300 font-mono">
                    Estimated Net Yield Projection
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex justify-between items-center text-xs text-slate-300 border-b border-white/10 pb-2">
                      <span>Daily Dividend Credited</span>
                      <span className="font-mono text-emerald-400 font-bold tabular-nums">
                        +${calculatedDailyProfit.toLocaleString()} / day
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs text-slate-300 border-b border-white/10 pb-2">
                      <span>{t('calc_total_roi')}</span>
                      <span className="font-mono text-amber-300 font-bold tabular-nums">
                        +${calculatedTotalProfit.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-xs text-slate-300 border-b border-white/10 pb-2">
                      <span>Principal Capital Returned</span>
                      <span className="font-mono text-white font-bold tabular-nums">
                        ${calcAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2">
                    <div className="text-xs text-slate-400">{t('calc_total_return')}</div>
                    <div className="text-3xl font-bold font-mono text-white tabular-nums pt-1">
                      ${calculatedTotalReturn.toLocaleString()}
                    </div>
                  </div>
                </div>

                <button
                  onClick={currentUser ? onOpenDashboard : () => onOpenAuth('register')}
                  className="gold-button w-full rounded-xl py-3 text-xs font-bold text-center cursor-pointer uppercase tracking-wider"
                >
                  {currentUser ? 'Commit Capital in Dashboard' : t('calc_cta')}
                </button>

              </div>

            </div>
          </div>

        </div>
      </section>

      {/* 8. Quiet Institutional Footer */}
      <footer className="border-t border-white/[0.08] bg-[#04070d] py-16 text-xs text-slate-400">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            
            <div className="space-y-3 md:col-span-1">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 border border-amber-500/30">
                  <div className="w-2 h-2 bg-amber-400 rounded-sm"></div>
                </div>
                <span className="text-lg font-bold tracking-tight text-white">HCLTechMF</span>
              </div>
              <p className="text-slate-400 text-xs leading-relaxed">
                Next-generation institutional mutual funds and asset management platform engineered for sovereign returns and automated capital distribution.
              </p>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-200 uppercase tracking-wider">Governance &amp; Custody</div>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li>Tier-1 Commercial Reserves</li>
                <li>Quarterly Solvency Audits</li>
                <li>Algorithmic Risk Management</li>
                <li>Multi-Signature Cold Storage</li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-200 uppercase tracking-wider">Institutional Access</div>
              <ul className="space-y-1.5 text-xs text-slate-400">
                <li>Mutual Funds Plans (Client Portal)</li>
                <li>Daily Compounding Accruals</li>
                <li>Advisory Support Live Desk</li>
                <li>Institutional Partner Program</li>
              </ul>
            </div>

            <div className="space-y-2">
              <div className="font-bold text-slate-200 uppercase tracking-wider">Registered Office</div>
              <p className="text-xs text-slate-400 leading-relaxed">
                {settings.companyAddress}<br />
                Email: {settings.companyEmail}<br />
                Advisory Desk: {settings.companyPhone}
              </p>
            </div>

          </div>

          <div className="border-t border-slate-800/80 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
            <div>
              © 2026 HCLTechMF. {t('footer_rights')}
            </div>
            <div className="text-center md:text-right max-w-xl">
              {t('footer_disclaimer')}
            </div>
          </div>

        </div>
      </footer>

    </div>
  );
};
