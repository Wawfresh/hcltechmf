import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Users,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  FileCheck,
  Video,
  CreditCard,
  MessageSquare,
  RefreshCw,
  Search,
  Plus,
  TrendingUp,
  Send,
  X,
  LogOut,
  ArrowLeft,
  Menu,
  Upload,
  CheckCircle2,
  Film
} from 'lucide-react';
import { api } from '../utils/apiClient.js';

interface AdminDashboardProps {
  currentUser: any;
  onLogout: () => void;
  onBackToPortal: () => void;
}

type AdminTab =
  | 'overview'
  | 'users'
  | 'deposits'
  | 'withdrawals'
  | 'plans'
  | 'payment_methods'
  | 'kyc'
  | 'chat'
  | 'settings';

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentUser,
  onLogout,
  onBackToPortal
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  // State
  const [metrics, setMetrics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [kycList, setKycList] = useState<any[]>([]);
  const [chatThreads, setChatThreads] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [actionAlert, setActionAlert] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modals & Active Edit states
  // Balance modal
  const [adjustBalanceUserId, setAdjustBalanceUserId] = useState<string | null>(null);
  const [adjustAmount, setAdjustAmount] = useState<number | ''>('');
  const [adjustAction, setAdjustAction] = useState<'credit' | 'debit'>('credit');
  const [adjustReason, setAdjustReason] = useState('');

  // Plan modal
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any | null>(null);
  const [planForm, setPlanForm] = useState({
    name: '',
    tagLine: '',
    minAmount: 500,
    maxAmount: 10000,
    durationDays: 14,
    dailyRoiPercent: 1.5,
    riskLevel: 'Moderate',
    description: '',
    featuresText: 'Daily dividend accrual\nCapital guaranteed hedge\n24/7 dedicated support'
  });

  // Payment Method modal
  const [isPmModalOpen, setIsPmModalOpen] = useState(false);
  const [editingPm, setEditingPm] = useState<any | null>(null);
  const [pmForm, setPmForm] = useState({
    name: '',
    network: 'TRC20',
    address: '',
    instructions: '',
    minDeposit: 100,
    maxDeposit: 500000,
    isEnabled: true
  });

  // Selected chat thread
  const [selectedChatUserId, setSelectedChatUserId] = useState<string | null>(null);
  const [activeChatMessages, setActiveChatMessages] = useState<any[]>([]);
  const [adminReplyText, setAdminReplyText] = useState('');

  // Direct MP4 Video Upload state
  const videoFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);
  const [videoUploadStatus, setVideoUploadStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const isFetchingAdminRef = React.useRef(false);

  const fetchAdminData = async () => {
    if (isFetchingAdminRef.current) return;
    isFetchingAdminRef.current = true;
    try {
      const [ov, uList, dList, wList, pList, pmList, kList, cList, sData] = await Promise.all([
        api.admin.getOverview().catch(() => null),
        api.admin.getUsers().catch(() => ({ users: [] })),
        api.admin.getDeposits().catch(() => ({ deposits: [] })),
        api.admin.getWithdrawals().catch(() => ({ withdrawals: [] })),
        api.admin.getPlans().catch(() => ({ plans: [] })),
        api.admin.getPaymentMethods().catch(() => ({ paymentMethods: [] })),
        api.admin.getKyc().catch(() => ({ kycList: [] })),
        api.admin.getChatThreads().catch(() => ({ threads: [] })),
        api.admin.getSettings().catch(() => ({ settings: null }))
      ]);

      if (ov?.metrics) setMetrics(ov.metrics);
      if (uList?.users) setUsers(uList.users);
      if (dList?.deposits) setDeposits(dList.deposits);
      if (wList?.withdrawals) setWithdrawals(wList.withdrawals);
      if (pList?.plans) setPlans(pList.plans);
      if (pmList?.paymentMethods) setPaymentMethods(pmList.paymentMethods);
      if (kList?.kycList) setKycList(kList.kycList);
      if (cList?.threads) setChatThreads(cList.threads);
      if (sData?.settings) setSettings(sData.settings);
    } catch (err) {
      console.error('[Admin] Error fetching data:', err);
    } finally {
      isFetchingAdminRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        fetchAdminData();
      }
    }, 20000);
    return () => clearInterval(interval);
  }, []);

  // Chat thread loader
  useEffect(() => {
    if (selectedChatUserId) {
      api.admin.getUserChat(selectedChatUserId).then((res) => {
        if (res?.messages) setActiveChatMessages(res.messages);
      });
    }
  }, [selectedChatUserId]);

  const handleApproveDeposit = async (id: string) => {
    try {
      await api.admin.approveDeposit(id, 'Verified on blockchain/ledger');
      setActionAlert({ type: 'success', text: 'Deposit approved! Mutual fund plan activated and referral bonus credited if applicable.' });
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Approval failed.' });
    }
  };

  const handleRejectDeposit = async (id: string) => {
    const reason = prompt('Please enter reason for rejection:', 'Unrecognized transaction hash');
    if (!reason) return;

    try {
      await api.admin.rejectDeposit(id, reason);
      setActionAlert({ type: 'success', text: 'Deposit marked as rejected.' });
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Rejection failed.' });
    }
  };

  const handleApproveWithdrawal = async (id: string) => {
    try {
      await api.admin.approveWithdrawal(id, 'Dispatched via institutional custody');
      setActionAlert({ type: 'success', text: 'Withdrawal payout approved and marked as dispatched.' });
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Approval failed.' });
    }
  };

  const handleRejectWithdrawal = async (id: string) => {
    const reason = prompt('Please enter reason for withdrawal rejection (funds will be refunded to user):', 'Compliance verification required');
    if (!reason) return;

    try {
      await api.admin.rejectWithdrawal(id, reason);
      setActionAlert({ type: 'success', text: 'Withdrawal rejected and capital refunded to user balance.' });
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Rejection failed.' });
    }
  };

  const handleBalanceAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustBalanceUserId || !adjustAmount) return;

    try {
      await api.admin.updateBalance(adjustBalanceUserId, {
        amount: Number(adjustAmount),
        action: adjustAction,
        reason: adjustReason
      });
      setActionAlert({ type: 'success', text: 'User balance adjusted successfully.' });
      setAdjustBalanceUserId(null);
      setAdjustAmount('');
      setAdjustReason('');
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Balance update failed.' });
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: string) => {
    const targetStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await api.admin.updateStatus(userId, targetStatus);
      setActionAlert({ type: 'success', text: `User account set to ${targetStatus}.` });
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Status update failed.' });
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: planForm.name,
        tagLine: planForm.tagLine,
        minAmount: Number(planForm.minAmount),
        maxAmount: Number(planForm.maxAmount),
        durationDays: Number(planForm.durationDays),
        dailyRoiPercent: Number(planForm.dailyRoiPercent),
        riskLevel: planForm.riskLevel,
        description: planForm.description,
        features: planForm.featuresText.split('\n').map(s => s.trim()).filter(Boolean)
      };

      if (editingPlan) {
        await api.admin.updatePlan(editingPlan.id, payload);
        setActionAlert({ type: 'success', text: 'Plan updated successfully.' });
      } else {
        await api.admin.createPlan(payload);
        setActionAlert({ type: 'success', text: 'New mutual fund plan created.' });
      }

      setIsPlanModalOpen(false);
      setEditingPlan(null);
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Save plan failed.' });
    }
  };

  const handleSavePaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPm) {
        await api.admin.updatePaymentMethod(editingPm.id, pmForm);
        setActionAlert({ type: 'success', text: 'Payment method updated.' });
      } else {
        await api.admin.createPaymentMethod(pmForm);
        setActionAlert({ type: 'success', text: 'Payment method configured.' });
      }

      setIsPmModalOpen(false);
      setEditingPm(null);
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Save payment method failed.' });
    }
  };

  const handleTogglePaymentMethodStatus = async (id: string, currentStatus: boolean) => {
    try {
      const newStatus = !currentStatus;
      await api.admin.togglePaymentMethodStatus(id, newStatus);
      setActionAlert({
        type: 'success',
        text: `Payment channel status changed to ${newStatus ? 'ENABLED [ ON ]' : 'DISABLED [ OFF ]'} persistently.`
      });
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Failed to toggle payment method state.' });
    }
  };

  const handleReviewKyc = async (userId: string, status: 'verified' | 'rejected') => {
    let rejectionReason: string | undefined;
    if (status === 'rejected') {
      const input = prompt('Enter rejection feedback:', 'Document number unreadable');
      if (!input) return;
      rejectionReason = input;
    }

    try {
      await api.admin.reviewKyc(userId, { status, rejectionReason });
      setActionAlert({ type: 'success', text: `KYC marked as ${status}.` });
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Review failed.' });
    }
  };

  const handleSendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChatUserId || !adminReplyText.trim()) return;

    try {
      const res = await api.admin.sendAdminChat(selectedChatUserId, adminReplyText.trim());
      setActiveChatMessages(prev => [...prev, res.message]);
      setAdminReplyText('');
      fetchAdminData();
    } catch (err: any) {
      console.error('Reply failed:', err);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.admin.updateSettings(settings);
      setActionAlert({ type: 'success', text: 'System settings & homepage video updated successfully!' });
      fetchAdminData();
    } catch (err: any) {
      setActionAlert({ type: 'error', text: err.message || 'Settings update failed.' });
    }
  };

  const handleUploadVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const maxBytes = 150 * 1024 * 1024;
    const validExt = /\.(mp4|m4v|mov|webm)$/i.test(file.name);
    if (!validExt) {
      const msg = 'Please select a valid .mp4, .m4v, .mov, or .webm video file.';
      setVideoUploadStatus({ type: 'error', text: msg });
      setActionAlert({ type: 'error', text: msg });
      e.target.value = '';
      return;
    }

    if (file.size > maxBytes) {
      const msg = 'Video file exceeds the 150 MB maximum upload limit.';
      setVideoUploadStatus({ type: 'error', text: msg });
      setActionAlert({ type: 'error', text: msg });
      e.target.value = '';
      return;
    }

    setVideoUploading(true);
    setVideoUploadProgress(0);
    setVideoUploadStatus(null);

    try {
      const res = await api.admin.uploadVideo(file, (pct) => setVideoUploadProgress(pct));
      if (res?.settings) {
        setSettings(res.settings);
      } else if (res?.url) {
        setSettings((prev: any) => ({
          ...(prev || {}),
          videoEmbedUrl: res.url,
          videoUrl: res.url
        }));
      }
      const successText = `Uploaded "${file.name}" and published to the homepage video player.`;
      setVideoUploadStatus({ type: 'success', text: successText });
      setActionAlert({ type: 'success', text: successText });
    } catch (err: any) {
      const errMsg = err?.message || 'Video upload failed.';
      setVideoUploadStatus({ type: 'error', text: errMsg });
      setActionAlert({ type: 'error', text: errMsg });
    } finally {
      setVideoUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="min-h-screen bg-[#060a12] text-slate-100 flex flex-col md:flex-row font-sans w-full max-w-full overflow-x-clip">
      
      {/* Mobile Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] md:static md:w-64 md:max-w-none md:sticky md:top-0 md:h-screen md:overflow-y-auto border-r border-white/[0.08] bg-[#070b14] shrink-0 flex flex-col justify-between transition-transform duration-200 overflow-y-auto ${
        mobileNavOpen ? 'translate-x-0 flex' : '-translate-x-full hidden md:flex md:translate-x-0'
      }`}>
        <div>
          {/* Header */}
          <div className="h-16 flex items-center justify-between px-6 border-b border-white/[0.08] shrink-0">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 border border-amber-500/30 text-amber-300 font-bold">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-white tracking-tight">HCLTechMF</div>
                <div className="text-[10px] text-amber-300 font-mono">ADMINISTRATION</div>
              </div>
            </div>
            <button
              onClick={() => setMobileNavOpen(false)}
              className="md:hidden text-slate-400 hover:text-white p-1"
              aria-label="Close admin menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1 text-xs font-medium">
            <button
              onClick={() => selectTab('overview')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'overview'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <TrendingUp className="h-4 w-4" />
              <span>Metrics Overview</span>
            </button>

            <button
              onClick={() => selectTab('users')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'users'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className="h-4 w-4" />
                <span>User Management</span>
              </div>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900 text-slate-300">
                {users.length}
              </span>
            </button>

            <button
              onClick={() => selectTab('deposits')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'deposits'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <ArrowDownLeft className="h-4 w-4" />
                <span>Deposit Approvals</span>
              </div>
              {metrics?.pendingDepositsCount > 0 && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  {metrics.pendingDepositsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => selectTab('withdrawals')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'withdrawals'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <ArrowUpRight className="h-4 w-4" />
                <span>Withdrawal Dispatch</span>
              </div>
              {metrics?.pendingWithdrawalsCount > 0 && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40">
                  {metrics.pendingWithdrawalsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => selectTab('plans')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'plans'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Mutual Funds Plans</span>
            </button>

            <button
              onClick={() => selectTab('payment_methods')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'payment_methods'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <CreditCard className="h-4 w-4" />
              <span>Payment Methods</span>
            </button>

            <button
              onClick={() => selectTab('kyc')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'kyc'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <FileCheck className="h-4 w-4" />
                <span>KYC Verifications</span>
              </div>
              {metrics?.pendingKycCount > 0 && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  {metrics.pendingKycCount}
                </span>
              )}
            </button>

            <button
              onClick={() => selectTab('chat')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'chat'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <MessageSquare className="h-4 w-4" />
                <span>Advisory Live Desk</span>
              </div>
              {metrics?.unreadMessagesCount > 0 && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  {metrics.unreadMessagesCount}
                </span>
              )}
            </button>

            <button
              onClick={() => selectTab('settings')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors cursor-pointer ${
                activeTab === 'settings'
                  ? 'gold-button font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Video className="h-4 w-4" />
              <span>Content &amp; Video Setup</span>
            </button>
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-white/[0.08] space-y-2">
          <button
            onClick={onBackToPortal}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900 py-2 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Client Portal</span>
          </button>
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 text-xs text-rose-400 hover:text-rose-300 py-1 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Admin Viewport */}
      <main className="flex-1 flex flex-col min-w-0 w-full bg-[#060a12] overflow-x-clip">
        
        {/* Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-white/[0.08] bg-[#070b14]/95 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 backdrop-blur-md">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="md:hidden flex items-center justify-center p-2 rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white shrink-0"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5 text-amber-400" />
            </button>

            <h1 className="text-xs font-bold text-white uppercase tracking-wider font-mono truncate">
              {activeTab.replace('_', ' ')}
            </h1>
            <span className="text-slate-700 hidden sm:inline">|</span>
            <span className="text-xs text-amber-300 font-mono hidden sm:inline whitespace-nowrap">
              ADMIN CONSOLE
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              onClick={fetchAdminData}
              className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 sm:px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer font-mono whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Refresh Records</span>
              <span className="sm:hidden">Refresh</span>
            </button>
          </div>
        </header>

        {/* Alert Notification */}
        {actionAlert && (
          <div className="px-6 pt-4">
            <div className={`p-4 rounded-xl border flex items-center justify-between text-xs ${
              actionAlert.type === 'success'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}>
              <span>{actionAlert.text}</span>
              <button
                onClick={() => setActionAlert(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="p-4 sm:p-6 lg:p-8 flex-1 overflow-y-auto space-y-6">

          {/* ==================================================== */}
          {/* 1. OVERVIEW METRICS */}
          {/* ==================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-card rounded-2xl p-5 space-y-2">
                  <div className="text-xs text-slate-400 uppercase tracking-wider">Total Registered Clients</div>
                  <div className="text-2xl font-bold font-mono text-white tabular-nums">
                    {metrics?.totalUsers || users.length}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">Independent investor accounts</div>
                </div>

                <div className="glass-card rounded-2xl p-5 space-y-2">
                  <div className="text-xs text-slate-400 uppercase tracking-wider">Total Approved Deposits</div>
                  <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">
                    ${(metrics?.totalApprovedDeposits || 0).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">Capital committed into funds</div>
                </div>

                <div className="glass-card rounded-2xl p-5 space-y-2">
                  <div className="text-xs text-slate-400 uppercase tracking-wider">Active Investment Volume</div>
                  <div className="text-2xl font-bold font-mono text-amber-300 tabular-nums">
                    ${(metrics?.totalActiveInvestments || 0).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">Accruing daily returns</div>
                </div>

                <div className="glass-card rounded-2xl p-5 space-y-2">
                  <div className="text-xs text-slate-400 uppercase tracking-wider">Total Payouts Dispatched</div>
                  <div className="text-2xl font-bold font-mono text-blue-400 tabular-nums">
                    ${(metrics?.totalPaidWithdrawals || 0).toLocaleString()}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono">Treasury withdrawals completed</div>
                </div>
              </div>

              {/* Action Alert Queues */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div
                  onClick={() => setActiveTab('deposits')}
                  className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-2 cursor-pointer hover:border-amber-400 transition-colors"
                >
                  <div className="text-xs font-bold text-amber-300 uppercase tracking-wider font-mono">
                    Pending Deposits Awaiting Approval
                  </div>
                  <div className="text-3xl font-bold font-mono text-white">
                    {metrics?.pendingDepositsCount || 0}
                  </div>
                  <div className="text-xs text-amber-200/80">Review blockchain/wire transaction references →</div>
                </div>

                <div
                  onClick={() => setActiveTab('withdrawals')}
                  className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-5 space-y-2 cursor-pointer hover:border-blue-400 transition-colors"
                >
                  <div className="text-xs font-bold text-blue-300 uppercase tracking-wider font-mono">
                    Pending Withdrawal Requests
                  </div>
                  <div className="text-3xl font-bold font-mono text-white">
                    {metrics?.pendingWithdrawalsCount || 0}
                  </div>
                  <div className="text-xs text-blue-200/80">Review and dispatch liquid payouts →</div>
                </div>

                <div
                  onClick={() => setActiveTab('kyc')}
                  className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-5 space-y-2 cursor-pointer hover:border-indigo-400 transition-colors"
                >
                  <div className="text-xs font-bold text-indigo-300 uppercase tracking-wider font-mono">
                    Pending KYC Verifications
                  </div>
                  <div className="text-3xl font-bold font-mono text-white">
                    {metrics?.pendingKycCount || 0}
                  </div>
                  <div className="text-xs text-indigo-200/80">Inspect client identity credentials →</div>
                </div>
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* 2. USER MANAGEMENT */}
          {/* ==================================================== */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative max-w-sm w-full">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by client name or email..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 pl-9 pr-4 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div className="text-xs text-slate-400 font-mono">
                  Total Users: {users.length}
                </div>
              </div>

              <div className="glass-card rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider border-b border-white/10">
                      <tr>
                        <th className="px-4 py-3">Client</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Balance</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">KYC</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {users
                        .filter(u =>
                          u.firstName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.lastName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.email.toLowerCase().includes(searchQuery.toLowerCase())
                        )
                        .map((u) => (
                          <tr key={u.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="px-4 py-3 font-semibold text-white">
                              {u.firstName} {u.lastName}
                              {u?.role === 'admin' && (
                                <span className="ml-2 text-[10px] font-mono bg-amber-400/20 text-amber-300 px-1.5 py-0.5 rounded">
                                  ADMIN
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-slate-400 font-mono">{u.email}</td>
                            <td className="px-4 py-3 font-mono font-bold text-emerald-400 tabular-nums">
                              ${u.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                                u.status === 'active'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : 'bg-rose-500/20 text-rose-400'
                              }`}>
                                {u.status}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                                u.kycStatus === 'verified'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : u.kycStatus === 'pending'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}>
                                {u.kycStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                                <button
                                  onClick={() => {
                                    setAdjustBalanceUserId(u.id);
                                    setAdjustAmount('');
                                    setAdjustReason('');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                                >
                                  Adjust Balance
                                </button>
                                {u?.role !== 'admin' && (
                                  <button
                                    onClick={() => handleToggleUserStatus(u.id, u.status)}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                                      u.status === 'active'
                                        ? 'bg-rose-500/20 text-rose-400 hover:bg-rose-500/30'
                                        : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
                                    }`}
                                  >
                                    {u.status === 'active' ? 'Suspend' : 'Activate'}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* 3. DEPOSITS APPROVALS */}
          {/* ==================================================== */}
          {activeTab === 'deposits' && (
            <div className="space-y-4">
              
              <div className="flex items-center justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((filter) => (
                    <button
                      key={filter}
                      onClick={() => setStatusFilter(filter)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-colors cursor-pointer ${
                        statusFilter === filter
                          ? 'gold-button'
                          : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="glass-card rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider border-b border-white/10">
                      <tr>
                        <th className="px-4 py-3">Client</th>
                        <th className="px-4 py-3">Mutual Fund Plan</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Channel</th>
                        <th className="px-4 py-3">TX Hash / Wire Ref</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Approval Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {deposits
                        .filter(d => statusFilter === 'all' || d.status === statusFilter)
                        .map((d) => (
                          <tr key={d.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="px-4 py-3 font-semibold text-white">
                              <div>{d.userName}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{d.userEmail}</div>
                            </td>
                            <td className="px-4 py-3 text-slate-200">{d.planName}</td>
                            <td className="px-4 py-3 font-mono font-bold text-amber-300 tabular-nums">
                              ${d.amount.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-slate-300">{d.paymentMethodName}</td>
                            <td className="px-4 py-3 font-mono text-slate-400 max-w-xs break-all select-all">
                              {d.transactionHash}
                            </td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                                d.status === 'approved'
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : d.status === 'rejected'
                                  ? 'bg-rose-500/20 text-rose-400'
                                  : 'bg-amber-500/20 text-amber-300'
                              }`}>
                                {d.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {d.status === 'pending' ? (
                                <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                                  <button
                                    onClick={() => handleApproveDeposit(d.id)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                                  >
                                    Approve &amp; Activate Plan
                                  </button>
                                  <button
                                    onClick={() => handleRejectDeposit(d.id)}
                                    className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-500 font-mono">Processed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* 4. WITHDRAWALS DISPATCH */}
          {/* ==================================================== */}
          {activeTab === 'withdrawals' && (
            <div className="space-y-4">
              <div className="glass-card rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider border-b border-white/10">
                      <tr>
                        <th className="px-4 py-3">Client</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Method</th>
                        <th className="px-4 py-3">Destination Address / Wire</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {withdrawals.map((w) => (
                        <tr key={w.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-semibold text-white">
                            <div>{w.userName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{w.userEmail}</div>
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-slate-200 tabular-nums">
                            ${w.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-4 py-3 text-slate-300">{w.method}</td>
                          <td className="px-4 py-3 font-mono text-slate-400 max-w-xs break-all select-all">
                            {w.destinationAddress}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                              w.status === 'approved'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : w.status === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}>
                              {w.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {w.status === 'pending' ? (
                              <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                                <button
                                  onClick={() => handleApproveWithdrawal(w.id)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                                >
                                  Dispatched
                                </button>
                                <button
                                  onClick={() => handleRejectWithdrawal(w.id)}
                                  className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 text-xs font-semibold cursor-pointer"
                                >
                                  Reject &amp; Refund
                                </button>
                              </div>
                            ) : (
                              <span className="text-[11px] text-slate-500 font-mono">Dispatched</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 5. MUTUAL FUNDS PLANS MANAGEMENT */}
          {/* ==================================================== */}
          {activeTab === 'plans' && (
            <div className="space-y-4">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-white">Configured Mutual Funds Plans</h2>
                  <p className="text-xs text-slate-400">Create, edit ROI rates, durations, and minimum amounts.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingPlan(null);
                    setPlanForm({
                      name: '',
                      tagLine: '',
                      minAmount: 500,
                      maxAmount: 10000,
                      durationDays: 14,
                      dailyRoiPercent: 1.5,
                      riskLevel: 'Moderate',
                      description: '',
                      featuresText: 'Daily dividend accrual\nPrincipal returned at maturity\n24/7 dedicated support'
                    });
                    setIsPlanModalOpen(true);
                  }}
                  className="gold-button self-start sm:self-auto flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer uppercase tracking-wider shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>New Mutual Fund Plan</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {plans.map((p) => (
                  <div key={p.id} className="glass-panel rounded-2xl p-5 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="text-base font-bold text-white">{p.name}</div>
                        <div className="text-xs text-amber-300">{p.tagLine}</div>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                        p.status === 'active' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                      }`}>
                        {p.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs border-y border-white/10 py-2">
                      <div>
                        <div className="text-slate-400">Daily Return</div>
                        <div className="font-bold font-mono text-emerald-400">{p.dailyRoiPercent}% / day</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Duration</div>
                        <div className="font-bold font-mono text-white">{p.durationDays} Days</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Min Capital</div>
                        <div className="font-bold font-mono text-slate-300">${p.minAmount.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-slate-400">Max Limit</div>
                        <div className="font-bold font-mono text-slate-300">${p.maxAmount?.toLocaleString() || 'Unlimited'}</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        onClick={() => {
                          setEditingPlan(p);
                          setPlanForm({
                            name: p.name,
                            tagLine: p.tagLine || '',
                            minAmount: p.minAmount,
                            maxAmount: p.maxAmount || 0,
                            durationDays: p.durationDays,
                            dailyRoiPercent: p.dailyRoiPercent,
                            riskLevel: p.riskLevel || 'Moderate',
                            description: p.description || '',
                            featuresText: (p.features || []).join('\n')
                          });
                          setIsPlanModalOpen(true);
                        }}
                        className="gold-button-outline px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        Edit Plan
                      </button>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* 6. PAYMENT METHODS MANAGEMENT */}
          {/* ==================================================== */}
          {activeTab === 'payment_methods' && (
            <div className="space-y-4">
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-white">Deposit Channels &amp; Wallets</h2>
                  <p className="text-xs text-slate-400">Configure institutional receiving addresses for client deposits.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingPm(null);
                    setPmForm({
                      name: '',
                      network: 'TRC20',
                      address: '',
                      instructions: '',
                      minDeposit: 100,
                      maxDeposit: 500000,
                      isEnabled: true
                    });
                    setIsPmModalOpen(true);
                  }}
                  className="gold-button self-start sm:self-auto flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer uppercase tracking-wider shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Payment Method</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paymentMethods.map((pm) => (
                  <div key={pm.id} className={`glass-panel rounded-2xl p-5 space-y-3.5 border transition-all ${
                    pm.isEnabled ? 'border-amber-500/25 bg-[#0a0f1d]/90' : 'border-slate-800/90 bg-slate-950/90 opacity-75'
                  }`}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-white flex items-center gap-2">
                          <span>{pm.name}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                            {pm.network}
                          </span>
                        </div>
                      </div>

                      {/* Independent ON / OFF Toggle Button */}
                      <button
                        type="button"
                        onClick={() => handleTogglePaymentMethodStatus(pm.id, pm.isEnabled)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black font-mono tracking-wider cursor-pointer transition-all shadow-md flex items-center gap-1.5 shrink-0 ${
                          pm.isEnabled
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 hover:bg-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-400 border border-rose-500/50 hover:bg-rose-500/30'
                        }`}
                        title={`Click to turn ${pm.name} ${pm.isEnabled ? 'OFF' : 'ON'}`}
                      >
                        <span className={`h-2 w-2 rounded-full ${pm.isEnabled ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
                        <span>[ {pm.isEnabled ? 'ON' : 'OFF'} ]</span>
                      </button>
                    </div>

                    <div className="rounded-lg bg-slate-950 p-3 border border-slate-800 font-mono text-xs text-slate-300 break-all select-all">
                      {pm.address}
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">
                      {pm.instructions}
                    </p>

                    <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                      <span className="text-slate-400 font-mono">
                        Min: ${pm.minDeposit} · Max: ${pm.maxDeposit?.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPm(pm);
                          setPmForm({
                            name: pm.name,
                            network: pm.network,
                            address: pm.address,
                            instructions: pm.instructions,
                            minDeposit: pm.minDeposit,
                            maxDeposit: pm.maxDeposit,
                            isEnabled: pm.isEnabled
                          });
                          setIsPmModalOpen(true);
                        }}
                        className="gold-button-outline px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        Edit Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* 7. KYC VERIFICATIONS */}
          {/* ==================================================== */}
          {activeTab === 'kyc' && (
            <div className="space-y-4">
              <div className="glass-card rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-950/80 text-slate-400 uppercase tracking-wider border-b border-white/10">
                      <tr>
                        <th className="px-4 py-3">Client</th>
                        <th className="px-4 py-3">Document Type</th>
                        <th className="px-4 py-3">ID Number</th>
                        <th className="px-4 py-3">Submitted</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Review Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {kycList.map((k) => (
                        <tr key={k.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-semibold text-white">
                            <div>{k.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono">{k.email}</div>
                          </td>
                          <td className="px-4 py-3 text-slate-300 whitespace-nowrap">{k.kycDetails?.idType || 'Passport'}</td>
                          <td className="px-4 py-3 font-mono text-slate-200 whitespace-nowrap">{k.kycDetails?.idNumber}</td>
                          <td className="px-4 py-3 text-slate-400 font-mono whitespace-nowrap">
                            {k.kycDetails?.submittedAt ? new Date(k.kycDetails.submittedAt).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                              k.kycStatus === 'verified'
                                ? 'bg-emerald-500/20 text-emerald-400'
                                : k.kycStatus === 'rejected'
                                ? 'bg-rose-500/20 text-rose-400'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}>
                              {k.kycStatus}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-2 whitespace-nowrap">
                              <button
                                onClick={() => handleReviewKyc(k.id, 'verified')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold hover:bg-emerald-400 cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleReviewKyc(k.id, 'rejected')}
                                className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-400 text-xs font-semibold hover:bg-rose-500/30 cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ==================================================== */}
          {/* 8. ADVISORY LIVE DESK (User/Admin Chat) */}
          {/* ==================================================== */}
          {activeTab === 'chat' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 md:h-[calc(100dvh-10rem)] md:min-h-[500px]">
              
              {/* Threads list */}
              <div className="glass-card rounded-2xl overflow-y-auto max-h-[260px] md:max-h-none">
                <div className="p-3 border-b border-white/10 text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                  Client Threads ({chatThreads.length})
                </div>
                <div className="divide-y divide-white/5">
                  {chatThreads.map((t) => (
                    <button
                      key={t.userId}
                      onClick={() => setSelectedChatUserId(t.userId)}
                      className={`w-full p-3.5 text-left transition-colors flex items-start justify-between cursor-pointer ${
                        selectedChatUserId === t.userId ? 'bg-amber-500/10 border-l-2 border-amber-400' : 'hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-white truncate">{t.userName}</div>
                        <div className="text-[11px] text-slate-400 truncate max-w-[180px] pt-0.5">{t.lastMessage}</div>
                      </div>
                      {t.unreadCount > 0 && (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-[10px] font-bold text-slate-950 shrink-0">
                          {t.unreadCount}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chat View */}
              <div className="md:col-span-2 glass-card rounded-2xl flex flex-col justify-between overflow-hidden min-h-[380px] md:min-h-0">
                {selectedChatUserId ? (
                  <>
                    <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
                      <div className="text-xs font-bold text-white font-mono truncate">
                        Direct Advisory Thread with Client ({selectedChatUserId})
                      </div>
                    </div>

                    <div className="flex-1 min-h-0 p-4 overflow-y-auto space-y-3">
                      {activeChatMessages.map((m) => (
                        <div
                          key={m.id}
                          className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${
                            m.senderRole === 'admin' ? 'ml-auto items-end' : 'mr-auto items-start'
                          }`}
                        >
                          <div className="text-[10px] text-slate-400 mb-0.5 font-mono">
                            {m.senderRole === 'admin' ? 'Admin Desk' : m.userName}
                          </div>
                          <div
                            className={`rounded-2xl px-4 py-2 text-xs leading-relaxed break-words max-w-full ${
                              m.senderRole === 'admin'
                                ? 'gold-button text-slate-950 font-bold'
                                : 'bg-slate-800 text-slate-200 border border-slate-700'
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleSendAdminReply} className="p-3 border-t border-white/10 flex items-center gap-2">
                      <input
                        type="text"
                        value={adminReplyText}
                        onChange={(e) => setAdminReplyText(e.target.value)}
                        placeholder="Reply to client as HCLTechMF Advisory Officer..."
                        className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-4 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="gold-button flex items-center justify-center h-10 w-10 rounded-xl cursor-pointer"
                      >
                        <Send className="h-4 w-4 text-slate-950" />
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="m-auto text-xs text-slate-500">
                    Select a client conversation thread from the list to view and reply.
                  </div>
                )}
              </div>

            </div>
          )}

          {/* ==================================================== */}
          {/* 9. CONTENT & HOMEPAGE VIDEO SETTINGS */}
          {/* ==================================================== */}
          {activeTab === 'settings' && settings && (
            <form onSubmit={handleSaveSettings} className="max-w-3xl space-y-6">
              
              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 font-mono">
                  Homepage Video Section Configuration (No Code Edits Required)
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Video Title
                  </label>
                  <input
                    type="text"
                    value={settings.videoTitle || ''}
                    onChange={(e) => setSettings({ ...settings, videoTitle: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Video Subtitle / Description
                  </label>
                  <textarea
                    rows={2}
                    value={settings.videoSubtitle || ''}
                    onChange={(e) => setSettings({ ...settings, videoSubtitle: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Video Embed URL (YouTube, Vimeo, or Direct MP4)
                  </label>
                  <input
                    type="text"
                    value={settings.videoEmbedUrl || ''}
                    onChange={(e) => setSettings({ ...settings, videoEmbedUrl: e.target.value })}
                    placeholder="https://www.youtube-nocookie.com/embed/... or /videos/briefing.mp4"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Paste a YouTube/Vimeo link, enter a direct MP4 URL, or upload an MP4 video file below.
                  </p>
                </div>

                <div className="rounded-xl border border-dashed border-slate-700 bg-slate-950/70 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold text-white">
                        <Film className="h-4 w-4 text-amber-400 shrink-0" />
                        <span>Upload Direct MP4 Video</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Accepts MP4, M4V, MOV, or WebM up to 150 MB. Automatically publishes to your homepage.
                      </p>
                    </div>

                    <input
                      ref={videoFileInputRef}
                      type="file"
                      accept="video/mp4,.mp4,.m4v,.mov,.webm"
                      onChange={handleUploadVideoFile}
                      disabled={videoUploading}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => videoFileInputRef.current?.click()}
                      disabled={videoUploading}
                      className="gold-button inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-slate-950 min-h-[42px] shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <Upload className="h-4 w-4" />
                      <span>{videoUploading ? `Uploading ${videoUploadProgress}%` : 'Upload MP4 File'}</span>
                    </button>
                  </div>

                  {videoUploading && (
                    <div className="space-y-1.5">
                      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all duration-200"
                          style={{ width: `${videoUploadProgress}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-mono text-amber-300">
                        <span>Streaming video to server...</span>
                        <span>{videoUploadProgress}%</span>
                      </div>
                    </div>
                  )}

                  {videoUploadStatus && (
                    <div
                      className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                        videoUploadStatus.type === 'success'
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                      }`}
                    >
                      {videoUploadStatus.type === 'success' && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
                      )}
                      <span>{videoUploadStatus.text}</span>
                    </div>
                  )}

                  {/\.(mp4|webm|m4v|mov)(\?.*)?$/i.test(settings.videoEmbedUrl || '') && (
                    <div className="pt-1 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span className="font-semibold text-slate-300">Active Direct Video Preview</span>
                        <span className="font-mono text-amber-300 truncate max-w-[240px] sm:max-w-sm">
                          {settings.videoEmbedUrl}
                        </span>
                      </div>
                      <video
                        key={settings.videoEmbedUrl}
                        src={settings.videoEmbedUrl}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full aspect-video rounded-xl bg-black border border-slate-800"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="glass-panel rounded-2xl p-6 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 font-mono">
                  Global System Parameters &amp; Announcement
                </h3>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Global Announcement Banner
                  </label>
                  <input
                    type="text"
                    value={settings.announcementText}
                    onChange={(e) => setSettings({ ...settings, announcementText: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="ann_active"
                    checked={settings.announcementActive}
                    onChange={(e) => setSettings({ ...settings, announcementActive: e.target.checked })}
                    className="rounded border-slate-700 text-amber-400 focus:ring-amber-400"
                  />
                  <label htmlFor="ann_active" className="text-xs text-slate-300">
                    Display Announcement on Homepage Top Banner
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Referral Commission Rate (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={settings.referralCommissionPercent}
                      onChange={(e) => setSettings({ ...settings, referralCommissionPercent: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Minimum Withdrawal Limit ($)
                    </label>
                    <input
                      type="number"
                      value={settings.minWithdrawalAmount}
                      onChange={(e) => setSettings({ ...settings, minWithdrawalAmount: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Corporate Office Address
                  </label>
                  <input
                    type="text"
                    value={settings.companyAddress}
                    onChange={(e) => setSettings({ ...settings, companyAddress: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="gold-button rounded-xl px-6 py-3 text-xs font-bold cursor-pointer uppercase tracking-wider"
              >
                Save All Content &amp; System Settings
              </button>

            </form>
          )}

        </div>

      </main>

      {/* Adjust Balance Modal */}
      {adjustBalanceUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xl p-4 overflow-y-auto">
          <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto glass-panel rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-sm font-bold text-white">Adjust Client Balance</span>
              <button onClick={() => setAdjustBalanceUserId(null)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleBalanceAdjust} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Action Type</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustAction('credit')}
                    className={`py-2 rounded-xl text-xs font-bold ${
                      adjustAction === 'credit' ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 border border-slate-800 text-slate-300'
                    }`}
                  >
                    Credit (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustAction('debit')}
                    className={`py-2 rounded-xl text-xs font-bold ${
                      adjustAction === 'debit' ? 'bg-rose-500 text-white font-bold' : 'bg-slate-900 border border-slate-800 text-slate-300'
                    }`}
                  >
                    Debit (-)
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Amount ($ USD)</label>
                <input
                  type="number"
                  step="any"
                  required
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  placeholder="e.g. 500"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Administrative Reason</label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Wire transfer deposit credit / Correction"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="gold-button w-full rounded-xl py-2.5 text-xs font-bold cursor-pointer uppercase tracking-wider"
              >
                Apply Balance Adjustment
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Plan Create/Edit Modal */}
      {isPlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xl p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg glass-panel rounded-2xl p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-sm font-bold text-white">
                {editingPlan ? 'Edit Mutual Fund Plan' : 'Create New Mutual Fund Plan'}
              </span>
              <button onClick={() => setIsPlanModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Plan Name</label>
                <input
                  type="text"
                  required
                  value={planForm.name}
                  onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                  placeholder="e.g. HCL Sovereign Growth"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Subtitle / Focus</label>
                <input
                  type="text"
                  value={planForm.tagLine}
                  onChange={(e) => setPlanForm({ ...planForm, tagLine: e.target.value })}
                  placeholder="e.g. Fixed Income & Blue-Chip Equities"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Min Capital ($)</label>
                  <input
                    type="number"
                    required
                    value={planForm.minAmount}
                    onChange={(e) => setPlanForm({ ...planForm, minAmount: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Max Capital ($)</label>
                  <input
                    type="number"
                    value={planForm.maxAmount}
                    onChange={(e) => setPlanForm({ ...planForm, maxAmount: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Daily ROI (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={planForm.dailyRoiPercent}
                    onChange={(e) => setPlanForm({ ...planForm, dailyRoiPercent: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Duration (Days)</label>
                  <input
                    type="number"
                    required
                    value={planForm.durationDays}
                    onChange={(e) => setPlanForm({ ...planForm, durationDays: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Risk Profile</label>
                  <select
                    value={planForm.riskLevel}
                    onChange={(e) => setPlanForm({ ...planForm, riskLevel: e.target.value })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="Conservative">Conservative</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Aggressive">Aggressive</option>
                    <option value="Institutional">Institutional</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={planForm.description}
                  onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Features (One per line)</label>
                <textarea
                  rows={3}
                  value={planForm.featuresText}
                  onChange={(e) => setPlanForm({ ...planForm, featuresText: e.target.value })}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="gold-button w-full rounded-xl py-2.5 text-xs font-bold cursor-pointer uppercase tracking-wider"
              >
                Save Mutual Fund Plan
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Payment Method Modal */}
      {isPmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xl p-4 overflow-y-auto">
          <div className="relative w-full max-w-md max-h-[90vh] overflow-y-auto glass-panel rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-sm font-bold text-white">
                {editingPm ? 'Edit Payment Method' : 'Add New Payment Method'}
              </span>
              <button onClick={() => setIsPmModalOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSavePaymentMethod} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Method Name</label>
                <input
                  type="text"
                  required
                  value={pmForm.name}
                  onChange={(e) => setPmForm({ ...pmForm, name: e.target.value })}
                  placeholder="e.g. USDT (TRC20)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Network / Format</label>
                <input
                  type="text"
                  required
                  value={pmForm.network}
                  onChange={(e) => setPmForm({ ...pmForm, network: e.target.value })}
                  placeholder="e.g. TRON TRC20 or SWIFT"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Address / Account String</label>
                <textarea
                  rows={2}
                  required
                  value={pmForm.address}
                  onChange={(e) => setPmForm({ ...pmForm, address: e.target.value })}
                  placeholder="Enter recipient address or IBAN wire details"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Transfer Instructions</label>
                <textarea
                  rows={2}
                  value={pmForm.instructions}
                  onChange={(e) => setPmForm({ ...pmForm, instructions: e.target.value })}
                  placeholder="Instructions shown to user when depositing"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Min Deposit ($)</label>
                  <input
                    type="number"
                    value={pmForm.minDeposit}
                    onChange={(e) => setPmForm({ ...pmForm, minDeposit: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Max Deposit ($)</label>
                  <input
                    type="number"
                    value={pmForm.maxDeposit}
                    onChange={(e) => setPmForm({ ...pmForm, maxDeposit: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white font-mono focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="gold-button w-full rounded-xl py-2.5 text-xs font-bold cursor-pointer uppercase tracking-wider"
              >
                Save Payment Method
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
