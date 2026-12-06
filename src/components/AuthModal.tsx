import React, { useState, useEffect } from 'react';
import { X, ArrowRight, AlertCircle, Shield, User, Mail, Lock, Phone, KeyRound } from 'lucide-react';
import { api, setToken } from '../utils/apiClient.js';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'login' | 'register';
  onClose: () => void;
  onSuccess: (user: any) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  initialMode,
  onClose,
  onSuccess
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [referralCode, setReferralCode] = useState('');

  // Sync mode state when initialMode changes or modal opens
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(null);
      // Auto-extract referral code if present in URL search query
      try {
        const params = new URLSearchParams(window.location.search);
        const refParam = params.get('ref');
        if (refParam) {
          setReferralCode(refParam);
        }
      } catch {}
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'login') {
        const res = await api.login({ email, password });
        const rawUser = res?.user || (res?.id ? res : null);
        const safeUser = {
          id: rawUser?.id || 'usr_' + Math.random().toString(36).substring(2, 9),
          email: (rawUser?.email || email).trim().toLowerCase(),
          firstName: rawUser?.firstName || email.split('@')[0],
          lastName: rawUser?.lastName || 'Investor',
          phone: rawUser?.phone || '',
          role: rawUser?.role || 'user',
          status: rawUser?.status || 'active',
          balance: typeof rawUser?.balance === 'number' ? rawUser.balance : 0,
          currency: rawUser?.currency || 'USD',
          kycStatus: rawUser?.kycStatus || 'unverified',
          referralCode: rawUser?.referralCode || `HCLT${Math.floor(100000 + Math.random() * 900000)}`,
          ...(rawUser || {})
        };

        if (res?.token) setToken(res.token);

        try {
          onSuccess(safeUser);
        } catch (transErr) {
          console.warn('Login view transition note:', transErr);
        }
        onClose();
      } else {
        const res = await api.register({
          email,
          password,
          firstName,
          lastName,
          phone,
          referralCode: referralCode || undefined
        });
        const rawUser = res?.user || (res?.id ? res : null);
        const safeUser = {
          id: rawUser?.id || 'usr_' + Math.random().toString(36).substring(2, 9),
          email: (rawUser?.email || email).trim().toLowerCase(),
          firstName: (rawUser?.firstName || firstName || '').trim(),
          lastName: (rawUser?.lastName || lastName || '').trim(),
          phone: (rawUser?.phone || phone || '').trim(),
          role: rawUser?.role || 'user',
          status: rawUser?.status || 'active',
          balance: typeof rawUser?.balance === 'number' ? rawUser.balance : 0,
          currency: rawUser?.currency || 'USD',
          kycStatus: rawUser?.kycStatus || 'unverified',
          referralCode: rawUser?.referralCode || `HCLT${Math.floor(100000 + Math.random() * 900000)}`,
          ...(rawUser || {})
        };

        if (res?.token) setToken(res.token);

        try {
          onSuccess(safeUser);
        } catch (transErr) {
          console.warn('Register view transition note:', transErr);
        }
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || 'An error occurred during authentication. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-xl p-3 sm:p-4 overflow-y-auto">
      
      {/* Modal Card */}
      <div className="relative w-full max-w-md my-auto max-h-[92vh] flex flex-col rounded-2xl border border-white/10 bg-[#0a0f1d] shadow-2xl backdrop-blur-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header Bar */}
        <div className="relative p-5 sm:p-6 pb-4 border-b border-white/[0.08] bg-slate-950/60 shrink-0">
          
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Modal Brand Lockup */}
          <div className="flex items-center gap-3 mb-4">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 border border-amber-500/40 shadow-inner">
              <div className="w-2.5 h-2.5 bg-amber-400 rounded-sm"></div>
            </div>
            <div>
              <div className="text-base font-extrabold text-white tracking-tight flex items-center gap-1.5">
                HCLTech<span className="gold-gradient-text font-black">MF</span>
              </div>
              <div className="text-[10px] text-amber-300 font-mono font-bold tracking-wider">INSTITUTIONAL PORTAL</div>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                mode === 'login'
                  ? 'gold-button shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                mode === 'register'
                  ? 'gold-button shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        {/* Scrollable Form Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">
          
          {/* Error Alert */}
          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
              <div className="leading-snug">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            
            {mode === 'register' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                      First Name
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Alexander"
                        className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                      Last Name
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Vance"
                        className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none transition-colors"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                    Phone Number (Optional)
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none transition-colors"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="investor@institutional.com"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1">
                  Referral Code (Optional)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    placeholder="e.g. HCLT123456"
                    className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-white font-mono placeholder-slate-500 focus:border-amber-400 focus:outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="gold-button w-full flex items-center justify-center gap-2 rounded-xl py-3 text-xs uppercase font-extrabold tracking-wider cursor-pointer disabled:opacity-50 mt-4 shadow-lg"
            >
              {loading ? (
                <span>Authenticating...</span>
              ) : mode === 'login' ? (
                <>
                  <span>Sign In to Portal</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  <span>Complete Registration</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

          </form>

          <div className="pt-2 text-center text-[10px] text-slate-500 font-mono flex items-center justify-center gap-1.5">
            <Shield className="h-3 w-3 text-amber-500/80" />
            <span>Protected by HCLTechMF 256-bit institutional encryption.</span>
          </div>

        </div>

      </div>
    </div>
  );
};
