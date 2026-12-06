import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db, generateId, User, Plan, PaymentMethod, Deposit, Investment, Withdrawal, Transaction } from './db.js';
import { createSessionToken, requireAuth, requireAdmin, AuthenticatedRequest, runInvestmentAccrualEngine } from './auth.js';

const __apiFilename = fileURLToPath(import.meta.url);
const __apiDirname = path.dirname(__apiFilename);
const PROJECT_ROOT = __apiDirname.endsWith(path.join('src', 'server'))
  ? path.resolve(__apiDirname, '..', '..')
  : __apiDirname;
const VIDEOS_UPLOAD_DIR = path.resolve(PROJECT_ROOT, 'public', 'videos');
const MAX_VIDEO_BYTES = 150 * 1024 * 1024; // 150 MB

function isSafeVideoUrl(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (/^\/videos\/[a-zA-Z0-9._-]+$/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function hasValidVideoMagicBytes(buf: Buffer, ext: string): boolean {
  if (buf.length < 12) return false;
  if (ext === '.webm') {
    return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  }
  // ISO BMFF (MP4 / M4V / MOV): bytes 4..7 == "ftyp" (or "moov"/"mdat"/"free"/"wide")
  const boxType = buf.subarray(4, 8).toString('ascii');
  return boxType === 'ftyp' || boxType === 'moov' || boxType === 'mdat' || boxType === 'free' || boxType === 'wide';
}

export const apiRouter = Router();

// Run investment calculation engine periodically
setInterval(() => {
  try {
    runInvestmentAccrualEngine();
  } catch (err) {
    console.error('[Engine] Accrual error:', err);
  }
}, 60 * 1000); // Check every minute for testing / smooth experience

// ==========================================
// 1. PUBLIC ENDPOINTS
// ==========================================

apiRouter.get('/public/info', (_req: Request, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const settings = db.get('settings');
  const plans = db.get('plans').filter(p => p.status === 'active');
  const paymentMethods = db.get('payment_methods').filter(pm => pm.isEnabled);

  res.json({
    companyName: 'HCLTechMF',
    settings,
    plansSummary: plans.map(p => ({
      id: p.id,
      name: p.name,
      tagLine: p.tagLine,
      minAmount: p.minAmount,
      maxAmount: p.maxAmount,
      durationDays: p.durationDays,
      dailyRoiPercent: p.dailyRoiPercent,
      totalRoiPercent: p.totalRoiPercent,
      riskLevel: p.riskLevel,
      description: p.description,
      features: p.features
    })),
    acceptedMethods: paymentMethods.map(pm => ({
      id: pm.id,
      name: pm.name,
      type: pm.type,
      network: pm.network
    }))
  });
});

// ==========================================
// 2. AUTHENTICATION ENDPOINTS
// ==========================================

apiRouter.post('/auth/register', (req: Request, res: Response) => {
  const { email, password, firstName, lastName, phone, referralCode } = req.body;

  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ error: 'Please provide all required fields (First name, Last name, Email, Password).' });
  }

  const cleanEmail = email.trim().toLowerCase();
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const users = db.get('users');
  const existing = users.find(u => u.email === cleanEmail);
  if (existing) {
    return res.status(400).json({ error: 'An account with this email address already exists. Please sign in.' });
  }

  // Check referral code
  let referredByUserId: string | undefined;
  if (referralCode) {
    const referrer = users.find(u => u.referralCode.toUpperCase() === referralCode.trim().toUpperCase());
    if (referrer) {
      referredByUserId = referrer.id;
    }
  }

  const salt = db.makeSalt();
  const passwordHash = db.hashUserPassword(password, salt);
  const newReferralCode = `HCLT${Math.floor(100000 + Math.random() * 900000)}`;

  const newUser: User = {
    id: generateId('usr'),
    email: cleanEmail,
    passwordHash,
    salt,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    phone: (phone || '').trim(),
    role: 'user',
    status: 'active',
    balance: 0,
    referralCode: newReferralCode,
    referredBy: referredByUserId,
    currency: 'USD',
    kycStatus: 'unverified',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.update((data) => {
    data.users.push(newUser);
    if (referredByUserId) {
      data.referrals.push({
        id: generateId('ref'),
        referrerId: referredByUserId,
        refereeId: newUser.id,
        refereeName: `${newUser.firstName} ${newUser.lastName}`,
        refereeEmail: newUser.email,
        commissionEarned: 0,
        createdAt: new Date().toISOString()
      });
    }
  });

  const token = createSessionToken(newUser.id);

  res.status(201).json({
    message: 'Account successfully registered.',
    token,
    user: {
      id: newUser.id,
      email: newUser.email,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      phone: newUser.phone,
      role: newUser.role,
      balance: newUser.balance,
      currency: newUser.currency,
      referralCode: newUser.referralCode,
      kycStatus: newUser.kycStatus
    }
  });
});

apiRouter.post('/auth/login', (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Please enter your email and password.' });
  }

  const cleanEmail = email.trim().toLowerCase();
  const users = db.get('users');
  const user = users.find(u => u.email === cleanEmail);

  if (!user) {
    return res.status(401).json({ error: 'Invalid institutional credentials.' });
  }

  if (user.status === 'suspended') {
    return res.status(403).json({ error: 'This account has been suspended by compliance. Please contact advisory support.' });
  }

  const computedHash = db.hashUserPassword(password, user.salt);
  if (computedHash !== user.passwordHash) {
    return res.status(401).json({ error: 'Invalid institutional credentials.' });
  }

  const token = createSessionToken(user.id);

  res.json({
    message: 'Authentication successful.',
    token,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      role: user.role,
      balance: user.balance,
      currency: user.currency,
      referralCode: user.referralCode,
      kycStatus: user.kycStatus
    }
  });
});

apiRouter.post('/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : '';

  if (token) {
    db.update((data) => {
      data.sessions = data.sessions.filter(s => s.token !== token);
    });
  }

  res.json({ message: 'Signed out successfully.' });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  res.json({
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      role: user.role,
      balance: user.balance,
      currency: user.currency,
      referralCode: user.referralCode,
      kycStatus: user.kycStatus,
      kycDetails: user.kycDetails
    }
  });
});

// ==========================================
// 3. USER DASHBOARD & FINANCIAL WORKFLOWS
// ==========================================

apiRouter.get('/user/dashboard', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  runInvestmentAccrualEngine(); // Fresh calculation
  const user = db.get('users').find(u => u.id === req.user!.id)!;

  const userInvestments = db.get('investments').filter(i => i.userId === user.id);
  const userDeposits = db.get('deposits').filter(d => d.userId === user.id);
  const userWithdrawals = db.get('withdrawals').filter(w => w.userId === user.id);
  const userTransactions = db.get('transactions').filter(t => t.userId === user.id).slice(0, 10);
  const activeInvestments = userInvestments.filter(i => i.status === 'active');

  const totalInvested = activeInvestments.reduce((sum, i) => sum + i.principalAmount, 0);
  const totalProfit = userInvestments.reduce((sum, i) => sum + i.totalProfitEarned, 0);
  const pendingDeposits = userDeposits.filter(d => d.status === 'pending').reduce((sum, d) => sum + d.amount, 0);
  const pendingWithdrawals = userWithdrawals.filter(w => w.status === 'pending').reduce((sum, w) => sum + w.amount, 0);

  res.json({
    balance: user.balance,
    currency: user.currency,
    totalInvested,
    totalProfit,
    pendingDeposits,
    pendingWithdrawals,
    activeInvestmentsCount: activeInvestments.length,
    activeInvestments,
    recentTransactions: userTransactions,
    kycStatus: user.kycStatus
  });
});

apiRouter.put('/user/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { firstName, lastName, phone, currency } = req.body;
  const user = req.user!;

  db.update((data) => {
    const target = data.users.find(u => u.id === user.id);
    if (target) {
      if (firstName) target.firstName = firstName.trim();
      if (lastName) target.lastName = lastName.trim();
      if (phone !== undefined) target.phone = phone.trim();
      if (currency) target.currency = currency.toUpperCase();
      target.updatedAt = new Date().toISOString();
    }
  });

  const updated = db.get('users').find(u => u.id === user.id)!;
  res.json({
    message: 'Profile updated successfully.',
    user: {
      id: updated.id,
      email: updated.email,
      firstName: updated.firstName,
      lastName: updated.lastName,
      phone: updated.phone,
      role: updated.role,
      balance: updated.balance,
      currency: updated.currency,
      referralCode: updated.referralCode,
      kycStatus: updated.kycStatus
    }
  });
});

apiRouter.post('/user/password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const user = req.user!;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Please provide current and new passwords.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }

  const currentComputed = db.hashUserPassword(currentPassword, user.salt);
  if (currentComputed !== user.passwordHash) {
    return res.status(400).json({ error: 'Current password does not match our records.' });
  }

  const newSalt = db.makeSalt();
  const newHash = db.hashUserPassword(newPassword, newSalt);

  db.update((data) => {
    const target = data.users.find(u => u.id === user.id);
    if (target) {
      target.passwordHash = newHash;
      target.salt = newSalt;
      target.updatedAt = new Date().toISOString();
    }
  });

  res.json({ message: 'Password changed successfully.' });
});

// Mutual Funds Plans
apiRouter.get('/plans', (_req: Request, res: Response) => {
  const plans = db.get('plans').filter(p => p.status === 'active');
  res.json({ plans });
});

// Payment Methods
apiRouter.get('/payment-methods', (_req: Request, res: Response) => {
  const methods = db.get('payment_methods').filter(pm => pm.isEnabled);
  res.json({ paymentMethods: methods });
});

// Submit Deposit for a Plan
apiRouter.post('/deposits', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { planId, paymentMethodId, amount, transactionHash, proofNotes } = req.body;
  const user = req.user!;

  if (!planId || !paymentMethodId || !amount || !transactionHash) {
    return res.status(400).json({ error: 'Please provide mutual fund plan, payment method, amount, and transaction ID/reference.' });
  }

  const depositAmount = Number(amount);
  if (isNaN(depositAmount) || depositAmount <= 0) {
    return res.status(400).json({ error: 'Please enter a valid investment amount.' });
  }

  const plan = db.get('plans').find(p => p.id === planId && p.status === 'active');
  if (!plan) {
    return res.status(400).json({ error: 'Selected Mutual Funds Plan is currently unavailable.' });
  }

  if (depositAmount < plan.minAmount) {
    return res.status(400).json({ error: `Minimum capital requirement for ${plan.name} is $${plan.minAmount.toLocaleString()}.` });
  }

  if (plan.maxAmount && depositAmount > plan.maxAmount) {
    return res.status(400).json({ error: `Maximum capital threshold for ${plan.name} is $${plan.maxAmount.toLocaleString()}.` });
  }

  const paymentMethod = db.get('payment_methods').find(pm => pm.id === paymentMethodId && pm.isEnabled);
  if (!paymentMethod) {
    return res.status(400).json({ error: 'Selected payment method is currently unavailable.' });
  }

  const newDeposit: Deposit = {
    id: generateId('dep'),
    userId: user.id,
    userEmail: user.email,
    userName: `${user.firstName} ${user.lastName}`,
    planId: plan.id,
    planName: plan.name,
    amount: depositAmount,
    paymentMethodId: paymentMethod.id,
    paymentMethodName: paymentMethod.name,
    transactionHash: transactionHash.trim(),
    proofNotes: (proofNotes || '').trim(),
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  db.update((data) => {
    data.deposits.unshift(newDeposit);
  });

  res.status(201).json({
    message: 'Deposit submitted successfully! Our institutional custody desk is verifying your transaction. Once approved, your mutual fund plan will activate automatically.',
    deposit: newDeposit
  });
});

apiRouter.get('/deposits', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const deposits = db.get('deposits').filter(d => d.userId === req.user!.id);
  res.json({ deposits });
});

// Investments
apiRouter.get('/investments', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  runInvestmentAccrualEngine();
  const investments = db.get('investments').filter(i => i.userId === req.user!.id);
  res.json({ investments });
});

apiRouter.post('/investments/accrue', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
  const updatedCount = runInvestmentAccrualEngine();
  res.json({
    message: 'Financial accruals calculated and synced to current timestamp.',
    updatedCount
  });
});

// Withdrawals
apiRouter.post('/withdrawals', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { amount, method, destinationAddress } = req.body;
  const user = db.get('users').find(u => u.id === req.user!.id)!;
  const settings = db.get('settings');

  const withdrawalAmount = Number(amount);
  if (isNaN(withdrawalAmount) || withdrawalAmount <= 0) {
    return res.status(400).json({ error: 'Please enter a valid withdrawal amount.' });
  }

  if (withdrawalAmount < settings.minWithdrawalAmount) {
    return res.status(400).json({ error: `Minimum withdrawal amount is $${settings.minWithdrawalAmount}.` });
  }

  if (user.balance < withdrawalAmount) {
    return res.status(400).json({ error: `Insufficient available balance. Your balance is $${user.balance.toFixed(2)}.` });
  }

  if (!method || !destinationAddress) {
    return res.status(400).json({ error: 'Please provide withdrawal payout method and destination wallet address/account details.' });
  }

  const newWithdrawal: Withdrawal = {
    id: generateId('wth'),
    userId: user.id,
    userEmail: user.email,
    userName: `${user.firstName} ${user.lastName}`,
    amount: withdrawalAmount,
    method: method.trim(),
    destinationAddress: destinationAddress.trim(),
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  db.update((data) => {
    // Deduct from balance immediately to prevent double spending
    const target = data.users.find(u => u.id === user.id)!;
    target.balance = Number((target.balance - withdrawalAmount).toFixed(2));

    data.withdrawals.unshift(newWithdrawal);
    data.transactions.unshift({
      id: generateId('txn'),
      userId: user.id,
      type: 'withdrawal',
      amount: -withdrawalAmount,
      balanceAfter: target.balance,
      description: `Withdrawal Request: ${newWithdrawal.method || 'Payout'} to ${(newWithdrawal.destinationAddress || '').substring(0, 12)}...`,
      referenceId: newWithdrawal.id,
      createdAt: new Date().toISOString()
    });
  });

  res.status(201).json({
    message: 'Withdrawal request submitted successfully. Institutional treasury will disburse funds upon security compliance review.',
    withdrawal: newWithdrawal
  });
});

apiRouter.get('/withdrawals', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const withdrawals = db.get('withdrawals').filter(w => w.userId === req.user!.id);
  res.json({ withdrawals });
});

// Transactions Ledger
apiRouter.get('/transactions', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const transactions = db.get('transactions').filter(t => t.userId === req.user!.id);
  res.json({ transactions });
});

// Referrals
apiRouter.get('/referrals', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const referrals = db.get('referrals').filter(r => r.referrerId === user.id);
  const totalCommission = referrals.reduce((sum, r) => sum + r.commissionEarned, 0);

  res.json({
    referralCode: user.referralCode,
    referrals,
    totalReferrals: referrals.length,
    totalCommission
  });
});

// KYC Verification
apiRouter.post('/kyc/submit', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { idType, idNumber, documentUrl } = req.body;
  const user = req.user!;

  if (!idType || !idNumber) {
    return res.status(400).json({ error: 'Please specify document type and document identification number.' });
  }

  db.update((data) => {
    const target = data.users.find(u => u.id === user.id);
    if (target) {
      target.kycStatus = 'pending';
      target.kycDetails = {
        idType: idType.trim(),
        idNumber: idNumber.trim(),
        documentUrl: (documentUrl || '').trim() || 'Verified institutional submission record',
        submittedAt: new Date().toISOString()
      };
      target.updatedAt = new Date().toISOString();
    }
  });

  res.json({
    message: 'Verification documents received. Our compliance officer will review your dossier within 24 hours.'
  });
});

apiRouter.get('/kyc/status', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = db.get('users').find(u => u.id === req.user!.id)!;
  res.json({
    kycStatus: user.kycStatus,
    kycDetails: user.kycDetails
  });
});

// Support Live Chat
apiRouter.get('/chat', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const messages = db.get('support_messages').filter(m => m.userId === req.user!.id);

  // Mark admin messages as read
  db.update((data) => {
    for (const msg of data.support_messages) {
      if (msg.userId === req.user!.id && msg.senderRole === 'admin') {
        msg.readByUser = true;
      }
    }
  });

  res.json({ messages });
});

apiRouter.post('/chat', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { text } = req.body;
  const user = req.user!;

  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }

  const newMessage = {
    id: generateId('msg'),
    userId: user.id,
    userEmail: user.email,
    userName: `${user.firstName} ${user.lastName}`,
    senderRole: 'user' as const,
    text: text.trim(),
    readByUser: true,
    readByAdmin: false,
    createdAt: new Date().toISOString()
  };

  db.update((data) => {
    data.support_messages.push(newMessage);
  });

  res.status(201).json({ message: newMessage });
});

// ==========================================
// 4. ADMINISTRATION ENDPOINTS
// ==========================================

apiRouter.get('/admin/overview', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  runInvestmentAccrualEngine();

  const users = db.get('users').filter(u => u.role !== 'admin');
  const deposits = db.get('deposits');
  const investments = db.get('investments');
  const withdrawals = db.get('withdrawals');
  const messages = db.get('support_messages');

  const totalUsers = users.length;
  const totalApprovedDeposits = deposits.filter(d => d.status === 'approved').reduce((sum, d) => sum + d.amount, 0);
  const totalActiveInvestments = investments.filter(i => i.status === 'active').reduce((sum, i) => sum + i.principalAmount, 0);
  const totalPaidWithdrawals = withdrawals.filter(w => w.status === 'approved').reduce((sum, w) => sum + w.amount, 0);
  const pendingDepositsCount = deposits.filter(d => d.status === 'pending').length;
  const pendingWithdrawalsCount = withdrawals.filter(w => w.status === 'pending').length;
  const pendingKycCount = users.filter(u => u.kycStatus === 'pending').length;
  const unreadMessagesCount = messages.filter(m => m.senderRole === 'user' && !m.readByAdmin).length;

  res.json({
    metrics: {
      totalUsers,
      totalApprovedDeposits,
      totalActiveInvestments,
      totalPaidWithdrawals,
      pendingDepositsCount,
      pendingWithdrawalsCount,
      pendingKycCount,
      unreadMessagesCount
    }
  });
});

apiRouter.get('/admin/users', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const users = db.get('users').map(u => ({
    id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    phone: u.phone,
    role: u.role,
    status: u.status,
    balance: u.balance,
    currency: u.currency,
    kycStatus: u.kycStatus,
    createdAt: u.createdAt
  }));

  res.json({ users });
});

apiRouter.put('/admin/users/:id/balance', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { amount, action, reason } = req.body; // action: 'credit' | 'debit'

  const delta = Number(amount);
  if (isNaN(delta) || delta <= 0) {
    return res.status(400).json({ error: 'Valid adjustment amount required.' });
  }

  let finalBalance = 0;
  let success = false;

  db.update((data) => {
    const user = data.users.find(u => u.id === id);
    if (user) {
      if (action === 'debit') {
        user.balance = Math.max(0, Number((user.balance - delta).toFixed(2)));
      } else {
        user.balance = Number((user.balance + delta).toFixed(2));
      }
      finalBalance = user.balance;
      success = true;

      data.transactions.unshift({
        id: generateId('txn'),
        userId: user.id,
        type: 'admin_adjustment',
        amount: action === 'debit' ? -delta : delta,
        balanceAfter: finalBalance,
        description: `Admin balance adjustment: ${reason || (action === 'debit' ? 'Administrative deduction' : 'Capital allocation credit')}`,
        createdAt: new Date().toISOString()
      });
    }
  });

  if (!success) {
    return res.status(404).json({ error: 'User not found.' });
  }

  res.json({ message: 'Balance adjusted successfully.', balance: finalBalance });
});

apiRouter.put('/admin/users/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { status } = req.body; // 'active' | 'suspended'

  if (status !== 'active' && status !== 'suspended') {
    return res.status(400).json({ error: 'Invalid status specified.' });
  }

  db.update((data) => {
    const user = data.users.find(u => u.id === id);
    if (user && user.role !== 'admin') {
      user.status = status;
      user.updatedAt = new Date().toISOString();
    }
  });

  res.json({ message: `User status set to ${status}.` });
});

// Admin Deposits Management
apiRouter.get('/admin/deposits', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const deposits = db.get('deposits');
  res.json({ deposits });
});

apiRouter.post('/admin/deposits/:id/approve', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { adminNotes } = req.body;

  let approvedDeposit: Deposit | undefined;
  let createdInvestment: Investment | undefined;

  db.update((data) => {
    const deposit = data.deposits.find(d => d.id === id);
    if (!deposit || deposit.status !== 'pending') return;

    deposit.status = 'approved';
    deposit.adminNotes = adminNotes || 'Transaction verified on ledger';
    deposit.approvedAt = new Date().toISOString();
    approvedDeposit = deposit;

    const user = data.users.find(u => u.id === deposit.userId);
    const plan = data.plans.find(p => p.id === deposit.planId);

    if (user && plan) {
      // 1. Create Active Investment
      const startDate = new Date();
      const endDate = new Date(startDate.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);

      createdInvestment = {
        id: generateId('inv'),
        userId: user.id,
        planId: plan.id,
        planName: plan.name,
        depositId: deposit.id,
        principalAmount: deposit.amount,
        dailyRoiPercent: plan.dailyRoiPercent,
        totalDurationDays: plan.durationDays,
        daysElapsed: 0,
        totalProfitEarned: 0,
        status: 'active',
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        lastAccrualDate: startDate.toISOString(),
        createdAt: startDate.toISOString()
      };
      data.investments.unshift(createdInvestment);

      // Record deposit transaction
      data.transactions.unshift({
        id: generateId('txn'),
        userId: user.id,
        type: 'deposit',
        amount: deposit.amount,
        balanceAfter: user.balance,
        description: `Verified Deposit & Activated Mutual Fund: ${plan.name}`,
        referenceId: deposit.id,
        createdAt: new Date().toISOString()
      });

      // 2. Handle Referral Commission
      if (user.referredBy) {
        const referrer = data.users.find(u => u.id === user.referredBy);
        const settings = data.settings;
        const commissionRate = settings.referralCommissionPercent / 100;
        const commissionAmount = Number((deposit.amount * commissionRate).toFixed(2));

        if (referrer && commissionAmount > 0) {
          referrer.balance = Number((referrer.balance + commissionAmount).toFixed(2));

          const referralRecord = data.referrals.find(r => r.referrerId === referrer.id && r.refereeId === user.id);
          if (referralRecord) {
            referralRecord.commissionEarned = Number((referralRecord.commissionEarned + commissionAmount).toFixed(2));
          }

          data.transactions.unshift({
            id: generateId('txn'),
            userId: referrer.id,
            type: 'referral_commission',
            amount: commissionAmount,
            balanceAfter: referrer.balance,
            description: `Referral Commission (${settings.referralCommissionPercent}%): Deposit from ${user.firstName} ${user.lastName}`,
            referenceId: deposit.id,
            createdAt: new Date().toISOString()
          });
        }
      }
    }
  });

  if (!approvedDeposit) {
    return res.status(404).json({ error: 'Deposit not found or already processed.' });
  }

  res.json({
    message: 'Deposit approved and Mutual Fund Plan activated successfully.',
    deposit: approvedDeposit,
    investment: createdInvestment
  });
});

apiRouter.post('/admin/deposits/:id/reject', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { adminNotes } = req.body;

  let success = false;
  db.update((data) => {
    const deposit = data.deposits.find(d => d.id === id);
    if (deposit && deposit.status === 'pending') {
      deposit.status = 'rejected';
      deposit.adminNotes = adminNotes || 'Transaction ID not recognized or insufficient block confirmations.';
      deposit.rejectedAt = new Date().toISOString();
      success = true;
    }
  });

  if (!success) {
    return res.status(404).json({ error: 'Deposit not found or already processed.' });
  }

  res.json({ message: 'Deposit rejected.' });
});

// Admin Withdrawals Management
apiRouter.get('/admin/withdrawals', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const withdrawals = db.get('withdrawals');
  res.json({ withdrawals });
});

apiRouter.post('/admin/withdrawals/:id/approve', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { adminNotes } = req.body;

  let success = false;
  db.update((data) => {
    const withdrawal = data.withdrawals.find(w => w.id === id);
    if (withdrawal && withdrawal.status === 'pending') {
      withdrawal.status = 'approved';
      withdrawal.adminNotes = adminNotes || 'Disbursed via treasury dispatch';
      withdrawal.processedAt = new Date().toISOString();
      success = true;
    }
  });

  if (!success) {
    return res.status(404).json({ error: 'Withdrawal not found or already processed.' });
  }

  res.json({ message: 'Withdrawal payout marked as approved and dispatched.' });
});

apiRouter.post('/admin/withdrawals/:id/reject', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { adminNotes } = req.body;

  let success = false;
  db.update((data) => {
    const withdrawal = data.withdrawals.find(w => w.id === id);
    if (withdrawal && withdrawal.status === 'pending') {
      withdrawal.status = 'rejected';
      withdrawal.adminNotes = adminNotes || 'Payout destination invalid or compliance review flagged.';
      withdrawal.processedAt = new Date().toISOString();

      // Refund balance to user
      const user = data.users.find(u => u.id === withdrawal.userId);
      if (user) {
        user.balance = Number((user.balance + withdrawal.amount).toFixed(2));
        data.transactions.unshift({
          id: generateId('txn'),
          userId: user.id,
          type: 'withdrawal',
          amount: withdrawal.amount,
          balanceAfter: user.balance,
          description: `Withdrawal Refunded: ${withdrawal.adminNotes}`,
          referenceId: withdrawal.id,
          createdAt: new Date().toISOString()
        });
      }
      success = true;
    }
  });

  if (!success) {
    return res.status(404).json({ error: 'Withdrawal not found or already processed.' });
  }

  res.json({ message: 'Withdrawal rejected and funds refunded to user balance.' });
});

// Admin Mutual Funds Plans CRUD
apiRouter.get('/admin/plans', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const plans = db.get('plans');
  res.json({ plans });
});

apiRouter.post('/admin/plans', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { name, tagLine, minAmount, maxAmount, durationDays, dailyRoiPercent, riskLevel, description, features } = req.body;

  if (!name || !minAmount || !durationDays || !dailyRoiPercent) {
    return res.status(400).json({ error: 'Please provide plan name, minimum amount, duration days, and daily ROI %.' });
  }

  const duration = Number(durationDays);
  const dailyRoi = Number(dailyRoiPercent);
  const totalRoi = Number((duration * dailyRoi).toFixed(2));

  const newPlan: Plan = {
    id: generateId('plan'),
    name: name.trim(),
    tagLine: (tagLine || '').trim(),
    minAmount: Number(minAmount),
    maxAmount: Number(maxAmount || 0),
    durationDays: duration,
    dailyRoiPercent: dailyRoi,
    totalRoiPercent: totalRoi,
    riskLevel: riskLevel || 'Moderate',
    status: 'active',
    description: (description || '').trim(),
    features: Array.isArray(features) ? features : ['Principal capital returned', 'Daily dividend accrual'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  db.update((data) => {
    data.plans.push(newPlan);
  });

  res.status(201).json({ message: 'Mutual Fund Plan created successfully.', plan: newPlan });
});

apiRouter.put('/admin/plans/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  let updatedPlan: Plan | undefined;
  db.update((data) => {
    const plan = data.plans.find(p => p.id === id);
    if (plan) {
      if (updates.name) plan.name = updates.name.trim();
      if (updates.tagLine !== undefined) plan.tagLine = updates.tagLine.trim();
      if (updates.minAmount) plan.minAmount = Number(updates.minAmount);
      if (updates.maxAmount !== undefined) plan.maxAmount = Number(updates.maxAmount);
      if (updates.durationDays) plan.durationDays = Number(updates.durationDays);
      if (updates.dailyRoiPercent) plan.dailyRoiPercent = Number(updates.dailyRoiPercent);
      plan.totalRoiPercent = Number((plan.durationDays * plan.dailyRoiPercent).toFixed(2));
      if (updates.riskLevel) plan.riskLevel = updates.riskLevel;
      if (updates.status) plan.status = updates.status;
      if (updates.description !== undefined) plan.description = updates.description.trim();
      if (Array.isArray(updates.features)) plan.features = updates.features;
      plan.updatedAt = new Date().toISOString();
      updatedPlan = plan;
    }
  });

  if (!updatedPlan) {
    return res.status(404).json({ error: 'Plan not found.' });
  }

  res.json({ message: 'Plan updated.', plan: updatedPlan });
});

apiRouter.delete('/admin/plans/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  db.update((data) => {
    const plan = data.plans.find(p => p.id === id);
    if (plan) {
      plan.status = 'inactive';
    }
  });
  res.json({ message: 'Plan deactivated.' });
});

// Admin Payment Methods CRUD
apiRouter.get('/admin/payment-methods', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const paymentMethods = db.get('payment_methods');
  res.json({ paymentMethods });
});

apiRouter.post('/admin/payment-methods', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { name, code, type, network, address, instructions, minDeposit, maxDeposit } = req.body;

  if (!name || !address) {
    return res.status(400).json({ error: 'Method name and payment address are required.' });
  }

  const newPm: PaymentMethod = {
    id: generateId('pm'),
    name: name.trim(),
    code: (code || name).toUpperCase().replace(/\s+/g, '_'),
    type: type || 'crypto',
    network: (network || 'Mainnet').trim(),
    address: address.trim(),
    instructions: (instructions || '').trim(),
    minDeposit: Number(minDeposit || 10),
    maxDeposit: Number(maxDeposit || 1000000),
    isEnabled: true,
    createdAt: new Date().toISOString()
  };

  db.update((data) => {
    data.payment_methods.push(newPm);
  });

  res.status(201).json({ message: 'Payment method configured.', paymentMethod: newPm });
});

apiRouter.put('/admin/payment-methods/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const updates = req.body;

  let updatedPm: PaymentMethod | undefined;
  db.update((data) => {
    const pm = data.payment_methods.find(p => p.id === id);
    if (pm) {
      if (updates.name) pm.name = updates.name.trim();
      if (updates.network) pm.network = updates.network.trim();
      if (updates.address) pm.address = updates.address.trim();
      if (updates.instructions !== undefined) pm.instructions = updates.instructions.trim();
      if (updates.minDeposit) pm.minDeposit = Number(updates.minDeposit);
      if (updates.maxDeposit) pm.maxDeposit = Number(updates.maxDeposit);
      if (updates.isEnabled !== undefined) pm.isEnabled = Boolean(updates.isEnabled);
      updatedPm = pm;
    }
  });

  if (!updatedPm) {
    return res.status(404).json({ error: 'Payment method not found.' });
  }

  res.json({ message: 'Payment method updated.', paymentMethod: updatedPm });
});

apiRouter.put('/admin/payment-methods/:id/status', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { isEnabled } = req.body;

  let updatedPm: PaymentMethod | undefined;
  db.update((data) => {
    const pm = data.payment_methods.find(p => p.id === id);
    if (pm) {
      if (isEnabled !== undefined) {
        pm.isEnabled = Boolean(isEnabled);
      } else {
        pm.isEnabled = !pm.isEnabled;
      }
      updatedPm = pm;
    }
  });

  if (!updatedPm) {
    return res.status(404).json({ error: 'Payment method not found.' });
  }

  res.json({ message: `Payment method ${updatedPm.name} is now ${updatedPm.isEnabled ? 'ENABLED' : 'DISABLED'}.`, paymentMethod: updatedPm });
});

// Admin KYC Reviews
apiRouter.get('/admin/kyc', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const usersWithKyc = db.get('users')
    .filter(u => u.kycStatus !== 'unverified')
    .map(u => ({
      id: u.id,
      name: `${u.firstName} ${u.lastName}`,
      email: u.email,
      kycStatus: u.kycStatus,
      kycDetails: u.kycDetails
    }));

  res.json({ kycList: usersWithKyc });
});

apiRouter.post('/admin/kyc/:userId/review', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const { status, rejectionReason } = req.body; // 'verified' | 'rejected'

  if (status !== 'verified' && status !== 'rejected') {
    return res.status(400).json({ error: 'Status must be verified or rejected.' });
  }

  db.update((data) => {
    const user = data.users.find(u => u.id === userId);
    if (user && user.kycDetails) {
      user.kycStatus = status;
      user.kycDetails.reviewedAt = new Date().toISOString();
      if (status === 'rejected') {
        user.kycDetails.rejectionReason = rejectionReason || 'Document unreadable or invalid credentials.';
      } else {
        user.kycDetails.rejectionReason = undefined;
      }
      user.updatedAt = new Date().toISOString();
    }
  });

  res.json({ message: `KYC status updated to ${status}.` });
});

// Admin System & Video Content Settings
apiRouter.get('/admin/settings', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const settings = db.get('settings');
  res.json({ settings });
});

apiRouter.post('/admin/upload-video', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > MAX_VIDEO_BYTES) {
    return res.status(413).json({ error: 'Video file exceeds the 150 MB maximum upload limit.' });
  }

  const rawNameHeader = String(req.headers['x-video-filename'] || 'briefing.mp4');
  let decodedName = rawNameHeader;
  try {
    decodedName = decodeURIComponent(rawNameHeader);
  } catch {}
  const baseName = path.basename(decodedName);
  const rawExt = path.extname(baseName).toLowerCase();
  const allowedExts = new Set(['.mp4', '.m4v', '.mov', '.webm']);
  if (!allowedExts.has(rawExt)) {
    return res.status(400).json({ error: 'Only MP4, M4V, MOV, or WebM video files are supported.' });
  }

  const safeSlug = path.basename(baseName, rawExt)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'briefing';

  const finalFilename = `hcltechmf-${Date.now()}-${safeSlug}${rawExt}`;
  const finalPath = path.resolve(VIDEOS_UPLOAD_DIR, finalFilename);
  const tempPath = path.resolve(VIDEOS_UPLOAD_DIR, `.upload-${Date.now()}-${Math.random().toString(36).slice(2)}.part`);

  if (!finalPath.startsWith(VIDEOS_UPLOAD_DIR + path.sep) || !tempPath.startsWith(VIDEOS_UPLOAD_DIR + path.sep)) {
    return res.status(400).json({ error: 'Invalid upload destination path.' });
  }

  fs.mkdirSync(VIDEOS_UPLOAD_DIR, { recursive: true });

  const writeStream = fs.createWriteStream(tempPath, { flags: 'wx' });
  let totalBytes = 0;
  let checkedHeader = false;
  const headerChunks: Buffer[] = [];
  let headerByteCount = 0;
  let aborted = false;

  const cleanupTemp = () => {
    try {
      if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath);
    } catch {}
  };

  const failUpload = (status: number, message: string) => {
    if (aborted) return;
    aborted = true;
    req.unpipe(writeStream);
    writeStream.destroy();
    cleanupTemp();
    if (!res.headersSent) {
      res.status(status).json({ error: message });
    }
  };

  req.on('data', (chunk: Buffer) => {
    if (aborted) return;
    totalBytes += chunk.length;
    if (totalBytes > MAX_VIDEO_BYTES) {
      return failUpload(413, 'Video file exceeds the 150 MB maximum upload limit.');
    }
    if (!checkedHeader) {
      headerChunks.push(chunk);
      headerByteCount += chunk.length;
      if (headerByteCount >= 12) {
        checkedHeader = true;
        const headBuf = Buffer.concat(headerChunks, headerByteCount);
        if (!hasValidVideoMagicBytes(headBuf, rawExt)) {
          return failUpload(400, 'Uploaded file does not match a valid MP4/video container.');
        }
      }
    }
    if (!writeStream.write(chunk)) {
      req.pause();
      writeStream.once('drain', () => {
        if (!aborted) req.resume();
      });
    }
  });

  req.on('end', () => {
    if (aborted) return;
    if (totalBytes === 0) {
      return failUpload(400, 'Empty video file received.');
    }
    if (!checkedHeader) {
      return failUpload(400, 'Uploaded file does not match a valid MP4/video container.');
    }
    writeStream.end(() => {
      if (aborted) return;
      try {
        fs.renameSync(tempPath, finalPath);
        const videoPublicUrl = `/videos/${finalFilename}`;
        db.update((data) => {
          data.settings.videoEmbedUrl = videoPublicUrl;
          data.settings.videoUrl = videoPublicUrl;
        });
        res.status(201).json({
          message: 'Video uploaded and published successfully.',
          url: videoPublicUrl,
          sizeBytes: totalBytes,
          settings: db.get('settings')
        });
      } catch (err: any) {
        cleanupTemp();
        if (!res.headersSent) {
          res.status(500).json({ error: err?.message || 'Failed to finalize uploaded video.' });
        }
      }
    });
  });

  req.on('error', () => {
    failUpload(400, 'Video upload stream was interrupted.');
  });

  req.on('aborted', () => {
    aborted = true;
    writeStream.destroy();
    cleanupTemp();
  });

  writeStream.on('error', () => {
    failUpload(500, 'Failed to write uploaded video on server.');
  });
});

apiRouter.put('/admin/settings', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const updates = req.body || {};

  if (updates.videoEmbedUrl !== undefined && !isSafeVideoUrl(updates.videoEmbedUrl)) {
    return res.status(400).json({ error: 'Please provide a valid http(s) embed URL or uploaded /videos/ path.' });
  }
  if (updates.videoUrl !== undefined && !isSafeVideoUrl(updates.videoUrl)) {
    return res.status(400).json({ error: 'Please provide a valid http(s) video URL or uploaded /videos/ path.' });
  }

  db.update((data) => {
    data.settings = {
      ...data.settings,
      ...updates
    };
  });

  res.json({ message: 'System content and settings updated.', settings: db.get('settings') });
});

// Admin Chat Desk
apiRouter.get('/admin/chat', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
  const messages = db.get('support_messages');
  const userMap = new Map<string, { userId: string; userName: string; userEmail: string; lastMessage: string; lastAt: string; unreadCount: number }>();

  for (const m of messages) {
    const existing = userMap.get(m.userId);
    const unread = m.senderRole === 'user' && !m.readByAdmin ? 1 : 0;

    if (!existing) {
      userMap.set(m.userId, {
        userId: m.userId,
        userName: m.userName,
        userEmail: m.userEmail,
        lastMessage: m.text,
        lastAt: m.createdAt,
        unreadCount: unread
      });
    } else {
      existing.lastMessage = m.text;
      existing.lastAt = m.createdAt;
      existing.unreadCount += unread;
    }
  }

  const threads = Array.from(userMap.values()).sort((a, b) => new Date(b.lastAt).getTime() - new Date(a.lastAt).getTime());
  res.json({ threads });
});

apiRouter.get('/admin/chat/:userId', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const messages = db.get('support_messages').filter(m => m.userId === userId);

  // Mark user messages as read by admin
  db.update((data) => {
    for (const msg of data.support_messages) {
      if (msg.userId === userId && msg.senderRole === 'user') {
        msg.readByAdmin = true;
      }
    }
  });

  res.json({ messages });
});

apiRouter.post('/admin/chat/:userId', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const { text } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }

  const user = db.get('users').find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: 'User thread target not found.' });
  }

  const reply = {
    id: generateId('msg'),
    userId: user.id,
    userEmail: user.email,
    userName: `${user.firstName} ${user.lastName}`,
    senderRole: 'admin' as const,
    text: text.trim(),
    readByUser: false,
    readByAdmin: true,
    createdAt: new Date().toISOString()
  };

  db.update((data) => {
    data.support_messages.push(reply);
  });

  res.status(201).json({ message: reply });
});
