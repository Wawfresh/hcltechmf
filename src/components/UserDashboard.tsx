import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRight,
  Clock,
  History,
  ShieldCheck,
  Users,
  MessageSquare,
  Settings,
  LogOut,
  RefreshCw,
  Copy,
  Check,
  AlertCircle,
  Wallet,
  TrendingUp,
  DollarSign,
  Send,
  CheckCircle2,
  X
} from 'lucide-react';
import { api } from '../utils/apiClient.js';
import { LanguageCode, getTranslation } from '../utils/i18n.js';

interface UserDashboardProps {
  currentLang: LanguageCode;
  currentUser: any;
  onLogout: () => void;
  onBackToHome: () => void;
  onOpenAdmin?: () => void;
}

type TabType =
  | 'overview'
  | 'plans'
  | 'deposit'
  | 'withdraw'
  | 'investments'
  | 'history'
  | 'kyc'
  | 'referrals'
  | 'chat'
  | 'settings';

export const UserDashboard: React.FC<UserDashboardProps> = ({
  currentLang,
  currentUser,
  onLogout,
  onBackToHome,
  onOpenAdmin
}) => {
  const t = (key: string) => getTranslation(currentLang, key);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [tabLoading, setTabLoading] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const switchTab = (tab: TabType) => {
    if (tab === activeTab) return;
    setTabLoading(true);
    setActiveTab(tab);
    setMobileNavOpen(false);
    const targetHash = `#dashboard/${tab}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState({ view: 'dashboard', tab }, '', targetHash);
    }
    setTimeout(() => {
      setTabLoading(false);
    }, 250);
  };

  // Sync activeTab with URL hash and browser history Back/Forward button
  useEffect(() => {
    const hash = window.location.hash;
    const match = hash.match(/#dashboard\/([a-z_]+)/i);
    if (match && match[1]) {
      setActiveTab(match[1] as TabType);
    } else if (window.location.hash !== '#dashboard/overview') {
      window.history.replaceState({ view: 'dashboard', tab: 'overview' }, '', '#dashboard/overview');
    }

    const handleTabPopState = (e: PopStateEvent) => {
      const state = e.state;
      if (state && state.tab) {
        setActiveTab(state.tab as TabType);
      } else {
        const currentHash = window.location.hash;
        const hashMatch = currentHash.match(/#dashboard\/([a-z_]+)/i);
        if (hashMatch && hashMatch[1]) {
          setActiveTab(hashMatch[1] as TabType);
        } else {
          setActiveTab('overview');
        }
      }
    };

    window.addEventListener('popstate', handleTabPopState);
    return () => window.removeEventListener('popstate', handleTabPopState);
  }, []);

  // Dashboard Data State
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [investments, setInvestments] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [referralData, setReferralData] = useState<any>(null);
  const [kycData, setKycData] = useState<any>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Form States
  // 1. Deposit
  const [depositPlanId, setDepositPlanId] = useState('');
  const [depositAmount, setDepositAmount] = useState<number | ''>('');
  const [depositPaymentMethodId, setDepositPaymentMethodId] = useState('');
  const [depositTxHash, setDepositTxHash] = useState('');
  const [depositNotes, setDepositNotes] = useState('');
  const [depositStatusMsg, setDepositStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submittingDeposit, setSubmittingDeposit] = useState(false);

  // 2. Withdrawal
  const [withdrawAmount, setWithdrawAmount] = useState<number | ''>('');
  const [withdrawMethod, setWithdrawMethod] = useState('USDT (TRC20)');
  const [withdrawAddress, setWithdrawAddress] = useState('');
  const [withdrawStatusMsg, setWithdrawStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submittingWithdrawal, setSubmittingWithdrawal] = useState(false);

  // 3. KYC
  const [kycIdType, setKycIdType] = useState('Passport');
  const [kycIdNumber, setKycIdNumber] = useState('');
  const [kycStatusMsg, setKycStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submittingKyc, setSubmittingKyc] = useState(false);

  // 4. Chat
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  // 5. Settings / Profile
  const [profileFirstName, setProfileFirstName] = useState(currentUser?.firstName || '');
  const [profileLastName, setProfileLastName] = useState(currentUser?.lastName || '');
  const [profilePhone, setProfilePhone] = useState(currentUser?.phone || '');
  const [profileCurrency, setProfileCurrency] = useState(currentUser?.currency || 'USD');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileStatusMsg, setProfileStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isFetchingRef = React.useRef(false);

  const fetchAllData = async () => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    try {
      const [dash, pList, pmList, deps, invs, wths, txns, refs, kyc, chat] = await Promise.all([
        api.getDashboard().catch(() => null),
        api.getPlans().catch(() => ({ plans: [] })),
        api.getPaymentMethods().catch(() => ({ paymentMethods: [] })),
        api.getDeposits().catch(() => ({ deposits: [] })),
        api.getInvestments().catch(() => ({ investments: [] })),
        api.getWithdrawals().catch(() => ({ withdrawals: [] })),
        api.getTransactions().catch(() => ({ transactions: [] })),
        api.getReferrals().catch(() => null),
        api.getKycStatus().catch(() => null),
        api.getChat().catch(() => ({ messages: [] }))
      ]);

      if (dash) setDashboardData(dash);

      const plansArr = Array.isArray(pList) ? pList : (pList?.plans || pList?.plansSummary || pList?.data || []);
      if (plansArr.length > 0) {
        setPlans(plansArr);
        if (!depositPlanId) {
          setDepositPlanId(plansArr[0].id);
        }
      }

      const pmArr = Array.isArray(pmList) ? pmList : (pmList?.paymentMethods || pmList?.acceptedMethods || pmList?.data || []);
      if (pmArr.length > 0) {
        setPaymentMethods(pmArr);
        if (!depositPaymentMethodId) {
          setDepositPaymentMethodId(pmArr[0].id);
        }
      }

      const depsArr = Array.isArray(deps) ? deps : (deps?.deposits || deps?.data || []);
      setDeposits(depsArr);

      const invsArr = Array.isArray(invs) ? invs : (invs?.investments || invs?.data || []);
      setInvestments(invsArr);

      const wthsArr = Array.isArray(wths) ? wths : (wths?.withdrawals || wths?.data || []);
      setWithdrawals(wthsArr);

      const txnsArr = Array.isArray(txns) ? txns : (txns?.transactions || txns?.data || []);
      setTransactions(txnsArr);

      if (refs) setReferralData(refs);
      if (kyc) setKycData(kyc);
      if (chat?.messages) setChatMessages(chat.messages);
    } catch (err) {
      console.error('[Dashboard] Error loading data:', err);
    } finally {
      isFetchingRef.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchAllData();
      }
    }, 20000);
    return () => clearInterval(interval);
  }, []);

  const handleSyncAccruals = async () => {
    setRefreshing(true);
    try {
      await api.syncAccruals();
      await fetchAllData();
    } catch (err) {
      console.error('Accrual sync error:', err);
    } finally {
      setRefreshing(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleDepositSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDepositStatusMsg(null);
    setSubmittingDeposit(true);

    try {
      const res = await api.submitDeposit({
        planId: depositPlanId,
        paymentMethodId: depositPaymentMethodId,
        amount: Number(depositAmount),
        transactionHash: depositTxHash,
        proofNotes: depositNotes
      });

      setDepositStatusMsg({ type: 'success', text: res.message });
      setDepositTxHash('');
      setDepositNotes('');
      fetchAllData();
    } catch (err: any) {
      setDepositStatusMsg({ type: 'error', text: err.message || 'Deposit submission failed.' });
    } finally {
      setSubmittingDeposit(false);
    }
  };

  const handleWithdrawalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setWithdrawStatusMsg(null);
    setSubmittingWithdrawal(true);

    try {
      const res = await api.submitWithdrawal({
        amount: Number(withdrawAmount),
        method: withdrawMethod,
        destinationAddress: withdrawAddress
      });

      setWithdrawStatusMsg({ type: 'success', text: res.message });
      setWithdrawAmount('');
      setWithdrawAddress('');
      fetchAllData();
    } catch (err: any) {
      setWithdrawStatusMsg({ type: 'error', text: err.message || 'Withdrawal request failed.' });
    } finally {
      setSubmittingWithdrawal(false);
    }
  };

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setKycStatusMsg(null);
    setSubmittingKyc(true);

    try {
      const res = await api.submitKyc({
        idType: kycIdType,
        idNumber: kycIdNumber
      });

      setKycStatusMsg({ type: 'success', text: res.message });
      fetchAllData();
    } catch (err: any) {
      setKycStatusMsg({ type: 'error', text: err.message || 'KYC submission failed.' });
    } finally {
      setSubmittingKyc(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || sendingChat) return;

    setSendingChat(true);
    try {
      const res = await api.sendChatMessage(chatInput.trim());
      setChatMessages((prev) => [...prev, res.message]);
      setChatInput('');
    } catch (err) {
      console.error('Chat send error:', err);
    } finally {
      setSendingChat(false);
    }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileStatusMsg(null);

    try {
      await api.updateProfile({
        firstName: profileFirstName,
        lastName: profileLastName,
        phone: profilePhone,
        currency: profileCurrency
      });
      setProfileStatusMsg({ type: 'success', text: 'Profile updated successfully.' });
      fetchAllData();
    } catch (err: any) {
      setProfileStatusMsg({ type: 'error', text: err.message || 'Update failed.' });
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileStatusMsg(null);

    try {
      await api.changePassword({ currentPassword, newPassword });
      setProfileStatusMsg({ type: 'success', text: 'Password successfully updated.' });
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setProfileStatusMsg({ type: 'error', text: err.message || 'Password change failed.' });
    }
  };

  const currentPaymentMethod = paymentMethods.find((pm) => pm.id === depositPaymentMethodId) || paymentMethods[0];
  const userBalance = dashboardData?.balance || 0;
  const totalInvested = dashboardData?.totalInvested || 0;
  const totalProfit = dashboardData?.totalProfit || 0;
  const activeCount = dashboardData?.activeInvestmentsCount || 0;

  return (
    <div className="min-h-screen bg-[#060a12] text-slate-100 flex flex-col md:flex-row font-sans w-full max-w-full overflow-x-clip">
      
      {/* Mobile Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] md:static md:w-64 md:max-w-none md:sticky md:top-0 md:h-screen md:overflow-y-auto border-r border-white/[0.08] bg-[#070b14] shrink-0 flex flex-col justify-between transition-transform duration-200 overflow-y-auto ${
        mobileNavOpen ? 'translate-x-0 flex' : '-translate-x-full hidden md:flex md:translate-x-0'
      }`}>
        <div>
          {/* Brand header */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-white/[0.08] shrink-0">
            <button
              onClick={onBackToHome}
              className="flex items-center gap-2.5 text-left focus:outline-none cursor-pointer"
            >
              <div className="relative flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 border border-amber-500/30">
                <div className="w-2 h-2 bg-amber-400 rounded-sm"></div>
              </div>
              <span className="text-lg font-bold tracking-tight text-white">
                HCLTech<span className="gold-gradient-text font-extrabold">MF</span>
              </span>
            </button>

            {/* Mobile close menu button */}
            <button
              onClick={() => setMobileNavOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Client Profile Snippet */}
          <div className="p-4 border-b border-white/[0.08] bg-slate-900/30">
            <div className="text-[10px] uppercase font-bold tracking-wider text-amber-300 font-mono">Institutional Client</div>
            <div className="text-sm font-bold text-white truncate pt-0.5">
              {currentUser?.firstName} {currentUser?.lastName}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-400 pt-2 font-mono">
              <span>Balance:</span>
              <span className="text-emerald-400 font-bold tabular-nums">
                ${userBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-1 text-xs font-medium">
            <button
              onClick={() => switchTab('overview')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Overview</span>
            </button>

            <button
              onClick={() => switchTab('plans')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'plans'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Layers className="h-4 w-4" />
                <span>MUTUAL FUNDS PLANS</span>
              </div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${activeTab === 'plans' ? 'bg-slate-950 text-amber-300 font-bold' : 'bg-amber-500/10 text-amber-300'}`}>
                {plans.length}
              </span>
            </button>

            <button
              onClick={() => switchTab('deposit')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'deposit'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" />
              <span>Deposit Funds</span>
            </button>

            <button
              onClick={() => switchTab('investments')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'investments'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Clock className="h-4 w-4" />
                <span>Active Investments</span>
              </div>
              {activeCount > 0 && (
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${activeTab === 'investments' ? 'bg-slate-950 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
                  {activeCount}
                </span>
              )}
            </button>

            <button
              onClick={() => switchTab('withdraw')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'withdraw'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              <span>Withdraw Capital</span>
            </button>

            <button
              onClick={() => switchTab('history')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'history'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <History className="h-4 w-4" />
              <span>Transaction Ledger</span>
            </button>

            <button
              onClick={() => switchTab('kyc')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'kyc'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-4 w-4" />
                <span>Identity Verification</span>
              </div>
              <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase font-mono ${
                kycData?.kycStatus === 'verified'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : kycData?.kycStatus === 'pending'
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'bg-slate-800 text-slate-400'
              }`}>
                {kycData?.kycStatus || 'unverified'}
              </span>
            </button>

            <button
              onClick={() => switchTab('referrals')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'referrals'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Partner Referrals</span>
            </button>

            <button
              onClick={() => switchTab('chat')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'chat'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <MessageSquare className="h-4 w-4" />
              <span>Advisory Live Chat</span>
            </button>

            <button
              onClick={() => switchTab('settings')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Settings className="h-4 w-4" />
              <span>Profile &amp; Security</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-white/[0.08] space-y-2">
          {currentUser?.role === 'admin' && onOpenAdmin && (
            <button
              onClick={onOpenAdmin}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 py-2 text-xs font-semibold text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
            >
              <span>Administration Desk</span>
            </button>
          )}

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              onClick={onBackToHome}
              className="text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Public Site
            </button>
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 text-rose-400 hover:text-rose-300 transition-colors font-medium cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 w-full bg-[#060a12] overflow-x-clip">
        
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-white/[0.08] bg-[#070b14]/95 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 backdrop-blur-md">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Mobile Hamburger Menu Toggle Button */}
            <button
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden flex items-center justify-center p-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white shrink-0"
              aria-label="Open navigation menu"
            >
              <LayoutDashboard className="h-5 w-5 text-amber-400" />
            </button>

            <h1 className="text-xs sm:text-sm font-bold text-white uppercase tracking-wider truncate">
              {activeTab === 'plans' ? 'MUTUAL FUNDS PLANS' : activeTab.replace('_', ' ')}
            </h1>
            <span className="text-slate-700 hidden sm:inline">|</span>
            <span className="text-xs text-slate-400 hidden lg:inline font-mono">
              HCLTechMF Sovereign Portal
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={handleSyncAccruals}
              disabled={refreshing}
              className="hidden sm:flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Sync & Calculate Daily ROI Accruals Authoritatively"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin text-amber-400' : ''}`} />
              <span className="font-mono">Sync Yield</span>
            </button>

            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase font-mono">Available</div>
              <div className="text-xs sm:text-sm font-bold font-mono text-emerald-400 tabular-nums">
                ${userBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="h-6 w-px bg-white/10 mx-1 hidden sm:block"></div>

            {/* Profile Avatar & Direct Sign Out Button in Header */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => switchTab('settings')}
                className="flex items-center gap-2 p-1.5 rounded-xl border border-slate-800 bg-slate-900/90 hover:border-amber-500/40 transition-colors cursor-pointer"
                title="View Profile & Security Settings"
              >
                <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-bold text-xs flex items-center justify-center shrink-0">
                  {currentUser?.firstName?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="text-left hidden md:block">
                  <div className="text-xs font-bold text-white leading-tight truncate max-w-[100px]">
                    {currentUser?.firstName}
                  </div>
                  <div className="text-[9px] text-amber-300/80 font-mono">Investor Account</div>
                </div>
              </button>

              <button
                onClick={onLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-bold transition-colors cursor-pointer shrink-0"
                title="Sign Out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Viewport Content */}
        <div className="p-4 sm:p-6 lg:p-8 flex-1 overflow-y-auto space-y-8 relative min-h-[400px]">

          {/* Tab Switching Loader Overlay */}
          {tabLoading && (
            <div className="absolute inset-0 z-20 bg-[#060a12]/90 backdrop-blur-sm flex flex-col items-center justify-center space-y-3 transition-all duration-200">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-bold text-lg animate-pulse shadow-xl shadow-amber-500/20">
                <RefreshCw className="h-5 w-5 animate-spin text-slate-950" />
              </div>
              <div className="text-xs font-mono font-semibold text-amber-300 tracking-wider uppercase">
                Loading Section Data...
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 1: OVERVIEW */}
          {/* ==================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              
              {/* 4 Quantitative Metric Glass Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                
                <div className="glass-card rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider">
                    <span>Available Balance</span>
                    <Wallet className="h-4 w-4 text-emerald-400" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-white tabular-nums">
                    ${userBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">Liquid sovereign funds</div>
                </div>

                <div className="glass-card rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider">
                    <span>Capital Invested</span>
                    <TrendingUp className="h-4 w-4 text-amber-400" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-white tabular-nums">
                    ${totalInvested.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">{activeCount} active fund portfolios</div>
                </div>

                <div className="glass-card rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider">
                    <span>Accrued Earnings</span>
                    <DollarSign className="h-4 w-4 text-blue-400" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                    +${totalProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">Total dividend payouts credited</div>
                </div>

                <div className="glass-card rounded-2xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-slate-400 text-xs uppercase tracking-wider">
                    <span>Pending Requests</span>
                    <Clock className="h-4 w-4 text-indigo-400" />
                  </div>
                  <div className="text-2xl font-bold font-mono text-white tabular-nums">
                    ${(dashboardData?.pendingDeposits || 0).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">Deposits awaiting review</div>
                </div>

              </div>

              {/* Action Strip */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setActiveTab('plans')}
                  className="gold-button flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition-all cursor-pointer uppercase tracking-wider"
                >
                  <Layers className="h-4 w-4" />
                  <span>Explore Mutual Funds Plans</span>
                </button>

                <button
                  onClick={() => setActiveTab('deposit')}
                  className="gold-button-outline flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer uppercase tracking-wider"
                >
                  <ArrowDownLeft className="h-4 w-4 text-emerald-400" />
                  <span>Submit Deposit</span>
                </button>

                <button
                  onClick={() => setActiveTab('withdraw')}
                  className="gold-button-outline flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer uppercase tracking-wider"
                >
                  <ArrowUpRight className="h-4 w-4 text-blue-400" />
                  <span>Withdraw Earnings</span>
                </button>
              </div>

              {/* Active Investments Grid */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                    Current Active Portfolios
                  </h2>
                  <button
                    onClick={() => setActiveTab('investments')}
                    className="text-xs text-amber-300 hover:underline"
                  >
                    View All Investments ({investments.length})
                  </button>
                </div>

                {investments.filter(i => i.status === 'active').length === 0 ? (
                  <div className="glass-card rounded-2xl p-8 text-center space-y-3">
                    <Layers className="h-8 w-8 text-slate-500 mx-auto" />
                    <div className="text-sm font-semibold text-slate-300">No Active Mutual Funds Yet</div>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Choose an institutional plan to begin earning automated daily dividend accruals.
                    </p>
                    <button
                      onClick={() => setActiveTab('plans')}
                      className="inline-flex items-center gap-1.5 rounded-xl gold-button px-4 py-2 text-xs font-bold cursor-pointer"
                    >
                      <span>Browse Plans</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {investments.filter(i => i.status === 'active').map((inv) => (
                      <div key={inv.id} className="glass-card rounded-2xl p-5 space-y-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="text-sm font-bold text-white">{inv.planName}</div>
                            <div className="text-xs text-slate-400 font-mono">
                              Principal: ${inv.principalAmount.toLocaleString()}
                            </div>
                          </div>
                          <span className="text-[10px] font-mono uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                            Active
                          </span>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-xs text-slate-400">
                            <span>Duration Progress</span>
                            <span className="font-mono text-slate-300">
                              {inv.daysElapsed.toFixed(1)} / {inv.totalDurationDays} Days
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                            <div
                              className="h-full bg-amber-400 rounded-full"
                              style={{ width: `${Math.min(100, (inv.daysElapsed / inv.totalDurationDays) * 100)}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                          <div>
                            <div className="text-[10px] text-slate-400">Total Profit Earned</div>
                            <div className="font-bold font-mono text-emerald-400 tabular-nums">
                              +${inv.totalProfitEarned.toFixed(2)}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] text-slate-400">Daily ROI</div>
                            <div className="font-bold font-mono text-amber-300">
                              {inv.dailyRoiPercent}% / day
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Transactions Table */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                    Recent Ledger Activity
                  </h2>
                  <button
                    onClick={() => setActiveTab('history')}
                    className="text-xs text-amber-300 hover:underline"
                  >
                    Complete Ledger
                  </button>
                </div>

                {transactions.length === 0 ? (
                  <div className="glass-card rounded-2xl p-6 text-center text-xs text-slate-400">
                    No transactions recorded yet.
                  </div>
                ) : (
                  <div className="glass-card rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider border-b border-white/10">
                          <tr>
                            <th className="px-4 py-3">Type</th>
                            <th className="px-4 py-3">Description</th>
                            <th className="px-4 py-3">Amount</th>
                            <th className="px-4 py-3">Balance After</th>
                            <th className="px-4 py-3">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {transactions.slice(0, 5).map((t) => (
                            <tr key={t.id} className="hover:bg-slate-800/40 transition-colors">
                              <td className="px-4 py-3 capitalize font-semibold text-slate-300">
                                {t.type.replace('_', ' ')}
                              </td>
                              <td className="px-4 py-3 text-slate-300 max-w-xs truncate">
                                {t.description}
                              </td>
                              <td className={`px-4 py-3 font-mono font-bold tabular-nums ${t.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {t.amount >= 0 ? `+$${t.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : `-$${Math.abs(t.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                              </td>
                              <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                                ${t.balanceAfter.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                              <td className="px-4 py-3 text-slate-400 font-mono">
                                {new Date(t.createdAt).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 2: MUTUAL FUNDS PLANS (Dedicated Section) */}
          {/* ==================================================== */}
          {activeTab === 'plans' && (
            <div className="space-y-6">
              
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  MUTUAL FUNDS PLANS
                </h2>
                <p className="text-xs text-slate-400 max-w-2xl">
                  {t('mf_sub')}
                </p>
              </div>

              {/* Plans Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {plans.map((p) => (
                  <div
                    key={p.id}
                    className="glass-panel-gold rounded-2xl p-6 flex flex-col justify-between space-y-6 shadow-xl"
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="text-lg font-bold text-white">{p.name}</div>
                          <div className="text-xs text-amber-300 pt-0.5">{p.tagLine}</div>
                        </div>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-white/10 bg-slate-900 text-slate-300">
                          {p.riskLevel}
                        </span>
                      </div>

                      <p className="text-xs text-slate-300 leading-relaxed">
                        {p.description}
                      </p>

                      <div className="grid grid-cols-2 gap-3 py-3 border-y border-white/10">
                        <div>
                          <div className="text-[11px] text-slate-400">{t('mf_daily_roi')}</div>
                          <div className="text-base font-bold font-mono text-emerald-400 tabular-nums">
                            {p.dailyRoiPercent}% / day
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">{t('mf_duration')}</div>
                          <div className="text-base font-bold font-mono text-white tabular-nums">
                            {p.durationDays} Days
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">{t('mf_min')}</div>
                          <div className="text-sm font-bold font-mono text-slate-200 tabular-nums">
                            ${p.minAmount.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">{t('mf_total_roi')}</div>
                          <div className="text-sm font-bold font-mono text-amber-300 tabular-nums">
                            +{p.totalRoiPercent}%
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <div className="text-[11px] font-bold text-slate-300 uppercase tracking-wider font-mono">
                          Portfolio Features
                        </div>
                        {p.features?.map((f: string, idx: number) => (
                          <div key={idx} className="flex items-center gap-2 text-xs text-slate-300">
                            <CheckCircle2 className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                            <span>{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setDepositPlanId(p.id);
                        setDepositAmount(p.minAmount);
                        setActiveTab('deposit');
                      }}
                      className="gold-button w-full flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold cursor-pointer uppercase tracking-wider"
                    >
                      <span>Commit Capital &amp; Subscribe</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 3: DEPOSIT SYSTEM */}
          {/* ==================================================== */}
          {activeTab === 'deposit' && (
            <div className="max-w-3xl mx-auto space-y-6">
              
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Deposit Funds for Mutual Fund Commitment
                </h2>
                <p className="text-xs text-slate-400">
                  Select your mutual fund plan, choose an institutional transfer method, transmit funds, and submit transaction hash for compliance verification.
                </p>
              </div>

              {depositStatusMsg && (
                <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                  depositStatusMsg.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}>
                  {depositStatusMsg.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  )}
                  <div>{depositStatusMsg.text}</div>
                </div>
              )}

              <form onSubmit={handleDepositSubmit} className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
                
                {/* Step 1: Select Plan */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    1. Target Mutual Fund Plan
                  </label>
                  <select
                    value={depositPlanId}
                    onChange={(e) => setDepositPlanId(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-xs text-white focus:border-amber-400 focus:outline-none"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Min: ${p.minAmount.toLocaleString()} · {p.dailyRoiPercent}% / day · {p.durationDays} Days)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Step 2: Amount */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    2. Investment Capital Amount ($ USD)
                  </label>
                  <input
                    type="number"
                    min={plans.find(p => p.id === depositPlanId)?.minAmount || 100}
                    max={plans.find(p => p.id === depositPlanId)?.maxAmount || 1000000}
                    step="any"
                    required
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Enter deposit amount"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {/* Step 3: Payment Method Selection */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    3. Select Transfer Channel
                  </label>
                  {paymentMethods.filter(pm => pm.isEnabled).length === 0 ? (
                    <div className="p-5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-center space-y-1.5">
                      <AlertCircle className="h-6 w-6 text-amber-400 mx-auto" />
                      <div className="text-xs font-bold uppercase tracking-wider">No Deposit Channels Currently Available</div>
                      <p className="text-xs text-slate-300">
                        All institutional deposit channels are currently offline or undergoing routine treasury maintenance. Please contact advisory support for manual deposit processing.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {paymentMethods.filter(pm => pm.isEnabled).map((pm) => (
                        <button
                          type="button"
                          key={pm.id}
                          onClick={() => setDepositPaymentMethodId(pm.id)}
                          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                            (depositPaymentMethodId === pm.id || (!paymentMethods.filter(p => p.isEnabled).some(p => p.id === depositPaymentMethodId) && paymentMethods.filter(p => p.isEnabled)[0]?.id === pm.id))
                              ? 'border-amber-400 bg-amber-500/10 text-white'
                              : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <div className="text-xs font-bold text-white">{pm.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono pt-1">{pm.network}</div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Step 4: Transfer Destination Details */}
                {(() => {
                  const enabledMethods = paymentMethods.filter(pm => pm.isEnabled);
                  const currentPaymentMethod = enabledMethods.find(pm => pm.id === depositPaymentMethodId) || enabledMethods[0];
                  if (!currentPaymentMethod) return null;

                  return (
                    <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-3">
                      <div className="text-xs font-bold text-amber-300 uppercase tracking-wider font-mono">
                        Treasury Remittance Destination:
                      </div>

                      <div className="space-y-1">
                        <div className="text-[11px] text-slate-400">Institutional Address / Bank Wire:</div>
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950 p-3 border border-slate-800">
                          <span className="font-mono text-xs text-white break-all select-all">
                            {currentPaymentMethod.address}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(currentPaymentMethod.address, 'pm_addr')}
                            className="shrink-0 p-1.5 rounded-md bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                            title="Copy Address"
                          >
                            {copiedKey === 'pm_addr' ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                          </button>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {currentPaymentMethod.instructions}
                      </p>
                    </div>
                  );
                })()}

                {/* Step 5: Transaction Proof Submission */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                      4. Transaction Hash (TXID) or Bank Reference ID
                    </label>
                    <input
                      type="text"
                      required
                      value={depositTxHash}
                      onChange={(e) => setDepositTxHash(e.target.value)}
                      placeholder="e.g. 0x7f9a... or Bank Wire Reference Number"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                      Additional Notes / Sender Name (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={depositNotes}
                      onChange={(e) => setDepositNotes(e.target.value)}
                      placeholder="e.g. Sent via Binance TRC20 from John Doe"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingDeposit}
                  className="gold-button w-full flex items-center justify-center gap-2 rounded-xl py-3 text-xs uppercase font-bold tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {submittingDeposit ? (
                    <span>Submitting Deposit for Verification...</span>
                  ) : (
                    <>
                      <span>Submit Deposit for Institutional Approval</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>

              </form>

              {/* Deposit History */}
              <div className="space-y-4 pt-4">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Deposit Submissions History
                </h3>

                {deposits.length === 0 ? (
                  <div className="p-6 glass-card rounded-2xl text-center text-xs text-slate-400">
                    No deposit records found.
                  </div>
                ) : (
                  <div className="glass-card rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider border-b border-white/10">
                          <tr>
                            <th className="px-4 py-3">Plan</th>
                            <th className="px-4 py-3">Amount</th>
                            <th className="px-4 py-3">Method</th>
                            <th className="px-4 py-3">TX Hash / Ref</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {deposits.map((d) => (
                            <tr key={d.id} className="hover:bg-slate-800/40 transition-colors">
                              <td className="px-4 py-3 font-semibold text-white">
                                {d.planName}
                              </td>
                              <td className="px-4 py-3 font-mono font-bold text-slate-200 tabular-nums">
                                ${d.amount.toLocaleString()}
                              </td>
                              <td className="px-4 py-3 text-slate-400">
                                {d.paymentMethodName}
                              </td>
                              <td className="px-4 py-3 font-mono text-slate-400 max-w-xs truncate" title={d.transactionHash}>
                                {d.transactionHash.substring(0, 16)}...
                              </td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                                  d.status === 'approved'
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                    : d.status === 'rejected'
                                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                }`}>
                                  {d.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-400 font-mono">
                                {new Date(d.createdAt).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 4: ACTIVE INVESTMENTS */}
          {/* ==================================================== */}
          {activeTab === 'investments' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white tracking-tight">
                    Active Mutual Fund Portfolios
                  </h2>
                  <p className="text-xs text-slate-400">
                    Authoritative real-time dividend calculation and capital accrual monitoring.
                  </p>
                </div>
                <button
                  onClick={handleSyncAccruals}
                  disabled={refreshing}
                  className="gold-button self-start sm:self-auto flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Sync Accrued Yield</span>
                </button>
              </div>

              {investments.length === 0 ? (
                <div className="glass-card rounded-2xl p-12 text-center space-y-3">
                  <Clock className="h-8 w-8 text-slate-500 mx-auto" />
                  <div className="text-sm font-semibold text-slate-300">No Investment Contracts Found</div>
                  <p className="text-xs text-slate-400 max-w-md mx-auto">
                    When you subscribe to a mutual fund plan and your deposit is verified by treasury, your investment starts compounding here.
                  </p>
                  <button
                    onClick={() => setActiveTab('plans')}
                    className="inline-flex items-center gap-1.5 rounded-xl gold-button px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    <span>Browse Mutual Funds Plans</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {investments.map((inv) => (
                    <div
                      key={inv.id}
                      className="glass-card rounded-2xl p-6 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/10">
                        <div>
                          <div className="text-base font-bold text-white">{inv.planName}</div>
                          <div className="text-xs text-slate-400 font-mono">
                            Contract ID: {inv.id} · Activated {new Date(inv.startDate).toLocaleDateString()}
                          </div>
                        </div>
                        <span className={`self-start sm:self-auto px-2.5 py-1 rounded-full text-xs font-mono uppercase ${
                          inv.status === 'active'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {inv.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                        <div>
                          <div className="text-slate-400">Principal Invested</div>
                          <div className="text-base font-bold font-mono text-white pt-1">
                            ${inv.principalAmount.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Daily ROI Rate</div>
                          <div className="text-base font-bold font-mono text-amber-300 pt-1">
                            {inv.dailyRoiPercent}% / day
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Profit Accrued</div>
                          <div className="text-base font-bold font-mono text-emerald-400 pt-1">
                            +${inv.totalProfitEarned.toFixed(2)}
                          </div>
                        </div>
                        <div>
                          <div className="text-slate-400">Maturity Date</div>
                          <div className="text-sm font-bold font-mono text-slate-300 pt-1">
                            {new Date(inv.endDate).toLocaleDateString()}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 pt-2">
                        <div className="flex justify-between text-xs text-slate-400 font-mono">
                          <span>Contract Horizon</span>
                          <span className="text-slate-300">
                            {inv.daysElapsed.toFixed(1)} / {inv.totalDurationDays} Days ({Math.min(100, ((inv.daysElapsed / inv.totalDurationDays) * 100)).toFixed(0)}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 rounded-full"
                            style={{ width: `${Math.min(100, (inv.daysElapsed / inv.totalDurationDays) * 100)}%` }}
                          />
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 5: WITHDRAWAL SYSTEM */}
          {/* ==================================================== */}
          {activeTab === 'withdraw' && (
            <div className="max-w-3xl mx-auto space-y-6">
              
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Withdraw Capital &amp; Matured Dividends
                </h2>
                <p className="text-xs text-slate-400">
                  Request institutional payout from your liquid balance to any external destination wallet or banking account.
                </p>
              </div>

              {withdrawStatusMsg && (
                <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                  withdrawStatusMsg.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}>
                  {withdrawStatusMsg.type === 'success' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  )}
                  <div>{withdrawStatusMsg.text}</div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="glass-card rounded-2xl p-5 space-y-1">
                  <div className="text-xs text-slate-400 uppercase tracking-wider">Available Liquid Balance</div>
                  <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                    ${userBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5 space-y-1">
                  <div className="text-xs text-slate-400 uppercase tracking-wider">Minimum Withdrawal Limit</div>
                  <div className="text-2xl font-bold font-mono text-slate-200 tabular-nums">
                    $50.00
                  </div>
                </div>
              </div>

              <form onSubmit={handleWithdrawalSubmit} className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
                
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Withdrawal Amount ($ USD)
                  </label>
                  <input
                    type="number"
                    min="50"
                    max={userBalance}
                    step="any"
                    required
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="Enter amount to withdraw"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1.5 font-mono">
                    <span>Available: ${userBalance.toFixed(2)}</span>
                    <button
                      type="button"
                      onClick={() => setWithdrawAmount(userBalance)}
                      className="text-amber-300 hover:underline cursor-pointer"
                    >
                      Max Available
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Payout Destination Method
                  </label>
                  <select
                    value={withdrawMethod}
                    onChange={(e) => setWithdrawMethod(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-xs text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="USDT (TRC20)">USDT (TRON TRC20)</option>
                    <option value="USDT (ERC20)">USDT (Ethereum ERC20)</option>
                    <option value="Bitcoin (BTC)">Bitcoin (BTC Core)</option>
                    <option value="Bank Wire">International Bank Wire (SWIFT / Fedwire)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Destination Address or Bank Account Details
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={withdrawAddress}
                    onChange={(e) => setWithdrawAddress(e.target.value)}
                    placeholder="Enter recipient wallet address or full bank account IBAN/SWIFT instructions"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingWithdrawal || userBalance < 50}
                  className="gold-button w-full flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                >
                  {submittingWithdrawal ? (
                    <span>Processing Treasury Dispatch...</span>
                  ) : (
                    <>
                      <span>Submit Withdrawal Request</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>

              </form>

              {/* Withdrawal History */}
              <div className="space-y-4 pt-4">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Withdrawal History
                </h3>

                {withdrawals.length === 0 ? (
                  <div className="p-6 glass-card rounded-2xl text-center text-xs text-slate-400">
                    No withdrawal requests recorded.
                  </div>
                ) : (
                  <div className="glass-card rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider border-b border-white/10">
                          <tr>
                            <th className="px-4 py-3">Amount</th>
                            <th className="px-4 py-3">Method</th>
                            <th className="px-4 py-3">Destination</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {withdrawals.map((w) => (
                            <tr key={w.id} className="hover:bg-slate-800/40 transition-colors">
                              <td className="px-4 py-3 font-mono font-bold text-slate-200 tabular-nums">
                                ${w.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                              </td>
                              <td className="px-4 py-3 text-slate-300">{w.method}</td>
                              <td className="px-4 py-3 font-mono text-slate-400 max-w-xs truncate" title={w.destinationAddress}>
                                {w.destinationAddress.substring(0, 16)}...
                              </td>
                              <td className="px-4 py-3">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                                  w.status === 'approved'
                                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                    : w.status === 'rejected'
                                    ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                }`}>
                                  {w.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-slate-400 font-mono">
                                {new Date(w.createdAt).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 6: TRANSACTION HISTORY / LEDGER */}
          {/* ==================================================== */}
          {activeTab === 'history' && (
            <div className="space-y-6">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Cryptographic Transaction Ledger
                </h2>
                <p className="text-xs text-slate-400">
                  Authoritative double-entry audit trail of every capital commitment, dividend accrual, withdrawal, and balance adjustment.
                </p>
              </div>

              {transactions.length === 0 ? (
                <div className="glass-card rounded-2xl p-12 text-center text-xs text-slate-400">
                  No ledger records found for this account.
                </div>
              ) : (
                <div className="glass-card rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider border-b border-white/10">
                        <tr>
                          <th className="px-4 py-3">Tx ID</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3">Description</th>
                          <th className="px-4 py-3">Delta</th>
                          <th className="px-4 py-3">Balance After</th>
                          <th className="px-4 py-3">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {transactions.map((tx) => (
                          <tr key={tx.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                              {tx.id.substring(0, 12)}
                            </td>
                            <td className="px-4 py-3 capitalize font-semibold text-slate-300">
                              {tx.type.replace('_', ' ')}
                            </td>
                            <td className="px-4 py-3 text-slate-300 max-w-sm truncate">
                              {tx.description}
                            </td>
                            <td className={`px-4 py-3 font-mono font-bold tabular-nums ${tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {tx.amount >= 0 ? `+$${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : `-$${Math.abs(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
                            </td>
                            <td className="px-4 py-3 font-mono text-slate-200 tabular-nums">
                              ${tx.balanceAfter.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </td>
                            <td className="px-4 py-3 text-slate-400 font-mono">
                              {new Date(tx.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 7: IDENTITY VERIFICATION (KYC) */}
          {/* ==================================================== */}
          {activeTab === 'kyc' && (
            <div className="max-w-2xl mx-auto space-y-6">
              
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Regulatory Identity Verification (KYC)
                </h2>
                <p className="text-xs text-slate-400">
                  Institutional compliance requires verified client credentials to enable unlimited high-frequency withdrawals and sovereign fund allocations.
                </p>
              </div>

              {/* Status Banner */}
              <div className={`p-5 glass-panel rounded-2xl flex items-center justify-between ${
                kycData?.kycStatus === 'verified'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : kycData?.kycStatus === 'pending'
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  : 'text-slate-300'
              }`}>
                <div>
                  <div className="text-xs uppercase tracking-wider font-semibold font-mono">Verification Status</div>
                  <div className="text-lg font-bold capitalize pt-1">
                    {kycData?.kycStatus || 'Unverified'}
                  </div>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 border border-slate-800">
                  {kycData?.kycStatus === 'verified' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <ShieldCheck className="h-5 w-5 text-amber-400" />
                  )}
                </div>
              </div>

              {kycStatusMsg && (
                <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                  kycStatusMsg.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}>
                  <div>{kycStatusMsg.text}</div>
                </div>
              )}

              {kycData?.kycStatus !== 'verified' && (
                <form onSubmit={handleKycSubmit} className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
                  
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                      Document Type
                    </label>
                    <select
                      value={kycIdType}
                      onChange={(e) => setKycIdType(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-xs text-white focus:border-amber-400 focus:outline-none"
                    >
                      <option value="Passport">International Passport</option>
                      <option value="National ID">National Identity Card</option>
                      <option value="Driver License">Driver's License</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                      Official Identification Number
                    </label>
                    <input
                      type="text"
                      required
                      value={kycIdNumber}
                      onChange={(e) => setKycIdNumber(e.target.value)}
                      placeholder="e.g. P12345678 or ID Number"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingKyc}
                    className="gold-button w-full flex items-center justify-center gap-2 rounded-xl py-3 text-xs uppercase font-bold tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    {submittingKyc ? (
                      <span>Transmitting Compliance Dossier...</span>
                    ) : (
                      <>
                        <span>Submit for Verification</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>

                </form>
              )}

            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 8: PARTNER REFERRALS */}
          {/* ==================================================== */}
          {activeTab === 'referrals' && (
            <div className="max-w-3xl mx-auto space-y-6">
              
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Institutional Partner Referral Program
                </h2>
                <p className="text-xs text-slate-400">
                  Earn a 5.0% direct capital commission on every approved mutual fund deposit completed by your referred institutional partners.
                </p>
              </div>

              {/* Referral Code & Share Link */}
              <div className="glass-panel rounded-2xl p-6 space-y-5">
                <div className="space-y-1">
                  <div className="text-xs text-slate-400 uppercase tracking-wider font-mono">Your Exclusive Referral Code</div>
                  <div className="flex items-center gap-2">
                    <div className="font-mono text-xl font-bold text-amber-300 bg-slate-950 px-4 py-2 rounded-xl border border-slate-800">
                      {referralData?.referralCode || currentUser?.referralCode}
                    </div>
                    <button
                      onClick={() => copyToClipboard(referralData?.referralCode || currentUser?.referralCode, 'ref_code')}
                      className="p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                      title="Copy code"
                    >
                      {copiedKey === 'ref_code' ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-xs text-slate-400 uppercase tracking-wider font-mono">Direct Partner Invitation Link</div>
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={`${window.location.origin}?ref=${referralData?.referralCode || currentUser?.referralCode}`}
                      className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-xs text-slate-300 font-mono select-all"
                    />
                    <button
                      onClick={() => copyToClipboard(`${window.location.origin}?ref=${referralData?.referralCode || currentUser?.referralCode}`, 'ref_url')}
                      className="gold-button px-4 py-2.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                      title="Copy Link"
                    >
                      {copiedKey === 'ref_url' ? <Check className="h-4 w-4 text-slate-950" /> : <Copy className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="glass-card rounded-2xl p-5 space-y-1">
                  <div className="text-xs text-slate-400 uppercase tracking-wider">Total Partners Introduced</div>
                  <div className="text-2xl font-bold font-mono text-white tabular-nums">
                    {referralData?.totalReferrals || 0}
                  </div>
                </div>

                <div className="glass-card rounded-2xl p-5 space-y-1">
                  <div className="text-xs text-slate-400 uppercase tracking-wider">Total Commission Credited</div>
                  <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                    +${(referralData?.totalCommission || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </div>

              {/* Referred Partners List */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
                  Referred Client Network
                </h3>

                {(!referralData?.referrals || referralData.referrals.length === 0) ? (
                  <div className="p-6 glass-card rounded-2xl text-center text-xs text-slate-400">
                    No partners have registered through your link yet. Share your code above to begin earning dividends.
                  </div>
                ) : (
                  <div className="glass-card rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider border-b border-white/10">
                          <tr>
                            <th className="px-4 py-3">Partner Name</th>
                            <th className="px-4 py-3">Email</th>
                            <th className="px-4 py-3">Commission Earned</th>
                            <th className="px-4 py-3">Date Joined</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {referralData.referrals.map((r: any) => (
                            <tr key={r.id}>
                              <td className="px-4 py-3 font-semibold text-white whitespace-nowrap">{r.refereeName}</td>
                              <td className="px-4 py-3 text-slate-400 font-mono whitespace-nowrap">{r.refereeEmail}</td>
                              <td className="px-4 py-3 font-mono font-bold text-emerald-400 whitespace-nowrap">
                                +${r.commissionEarned.toFixed(2)}
                              </td>
                              <td className="px-4 py-3 text-slate-400 font-mono whitespace-nowrap">
                                {new Date(r.createdAt).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 9: ADVISORY LIVE CHAT */}
          {/* ==================================================== */}
          {activeTab === 'chat' && (
            <div className="max-w-3xl mx-auto space-y-4 h-[calc(100dvh-9rem)] min-h-[420px] max-h-[760px] flex flex-col">
              
              <div className="space-y-1 shrink-0">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Private Wealth Advisory Live Desk
                </h2>
                <p className="text-xs text-slate-400">
                  Direct encrypted channel connecting you to our senior mutual funds administrators and liquidity dispatchers.
                </p>
              </div>

              {/* Chat Thread Box */}
              <div className="flex-1 min-h-0 glass-card rounded-2xl p-4 sm:p-6 overflow-y-auto flex flex-col space-y-4">
                {chatMessages.length === 0 ? (
                  <div className="m-auto text-center space-y-2 text-xs text-slate-400">
                    <MessageSquare className="h-8 w-8 mx-auto text-slate-600" />
                    <div>Direct support thread is open. Send a message to speak with your fund manager.</div>
                  </div>
                ) : (
                  chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${
                        msg.senderRole === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                      }`}
                    >
                      <div className="text-[10px] text-slate-400 mb-1 font-mono">
                        {msg.senderRole === 'admin' ? 'HCLTechMF Advisory Officer' : 'You'} ·{' '}
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div
                        className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed break-words max-w-full ${
                          msg.senderRole === 'user'
                            ? 'gold-button text-slate-950 rounded-tr-none font-bold'
                            : 'bg-slate-800/90 text-slate-200 border border-white/10 rounded-tl-none'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Chat Input */}
              <form onSubmit={handleSendMessage} className="flex items-center gap-2 shrink-0">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type your message to the advisory desk..."
                  className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingChat || !chatInput.trim()}
                  className="gold-button flex items-center justify-center h-11 w-11 rounded-xl disabled:opacity-50 shrink-0 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>

            </div>
          )}

          {/* ==================================================== */}
          {/* TAB 10: PROFILE & SECURITY SETTINGS */}
          {/* ==================================================== */}
          {activeTab === 'settings' && (
            <div className="max-w-2xl mx-auto space-y-6">
              
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-white tracking-tight">
                  Account Profile &amp; Security Settings
                </h2>
                <p className="text-xs text-slate-400">
                  Manage personal identification credentials and update your portal authentication password.
                </p>
              </div>

              {profileStatusMsg && (
                <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
                  profileStatusMsg.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}>
                  <div>{profileStatusMsg.text}</div>
                </div>
              )}

              {/* Profile details */}
              <form onSubmit={handleProfileUpdate} className="glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
                  Personal Information
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">First Name</label>
                    <input
                      type="text"
                      value={profileFirstName}
                      onChange={(e) => setProfileFirstName(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Last Name</label>
                    <input
                      type="text"
                      value={profileLastName}
                      onChange={(e) => setProfileLastName(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Email (Immutable)</label>
                  <input
                    type="text"
                    disabled
                    value={currentUser?.email}
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/50 px-3 py-2 text-xs text-slate-500 cursor-not-allowed font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={profilePhone}
                    onChange={(e) => setProfilePhone(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="gold-button rounded-xl px-5 py-2 text-xs font-bold cursor-pointer"
                >
                  Save Profile Changes
                </button>
              </form>

              {/* Password Change */}
              <form onSubmit={handlePasswordChange} className="glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">
                  Security &amp; Password Update
                </h3>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">New Institutional Password</label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="gold-button-outline rounded-xl px-5 py-2 text-xs font-semibold cursor-pointer"
                >
                  Change Password
                </button>
              </form>

            </div>
          )}

        </div>

      </main>
    </div>
  );
};
