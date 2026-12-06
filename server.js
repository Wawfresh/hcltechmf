// server.ts
import express from "express";
import path2 from "path";
import fs2 from "fs";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

// src/server/api.ts
import { Router } from "express";

// src/server/db.ts
import fs from "fs";
import path from "path";
import crypto from "crypto";
var DB_DIR = path.resolve(process.cwd(), "data");
var DB_FILE = path.join(DB_DIR, "hcltechmf.db.json");
function hashPassword(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 1e4, 64, "sha512").toString("hex");
}
function generateSalt() {
  return crypto.randomBytes(16).toString("hex");
}
function generateId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}
var Database = class {
  constructor() {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
    } catch (e) {
      console.error("[DB] Directory initialization warning:", e);
    }
    this.data = this.load();
  }
  defaultData() {
    const adminSalt = generateSalt();
    const adminHash = hashPassword("Admin@HCLTechMF2026!", adminSalt);
    const investorSalt = generateSalt();
    const investorHash = hashPassword("Investor2026!", investorSalt);
    return {
      users: [
        {
          id: "user_admin_primary",
          email: "admin@hcltechmf.com",
          passwordHash: adminHash,
          salt: adminSalt,
          firstName: "Principal",
          lastName: "Administrator",
          phone: "+1 (800) 555-HCLT",
          role: "admin",
          status: "active",
          balance: 0,
          referralCode: "HCLTADMIN",
          currency: "USD",
          kycStatus: "verified",
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        {
          id: "user_investor_demo",
          email: "investor@hcltechmf.com",
          passwordHash: investorHash,
          salt: investorSalt,
          firstName: "Institutional",
          lastName: "Investor",
          phone: "+1 (555) 234-5678",
          role: "user",
          status: "active",
          balance: 5e3,
          referralCode: "HCLTDEMO",
          currency: "USD",
          kycStatus: "verified",
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        }
      ],
      plans: [
        {
          id: "plan_prime_yield",
          name: "HCL Prime Capital Growth",
          tagLine: "Fixed Income & Blue-Chip Corporate Equities",
          minAmount: 500,
          maxAmount: 4999,
          durationDays: 14,
          dailyRoiPercent: 1.25,
          totalRoiPercent: 17.5,
          riskLevel: "Conservative",
          status: "active",
          description: "Designed for stability-oriented capital growth through diversified Tier-1 commercial debt and blue-chip equity reserves.",
          features: [
            "Daily dividend accrual",
            "Full principal return at maturity",
            "Automated portfolio rebalancing",
            "24/7 dedicated wealth manager access"
          ],
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        {
          id: "plan_dynamic_quantum",
          name: "HCL Quantum Horizon Fund",
          tagLine: "Quantitative Algorithmic Arbitrage & Tech Equities",
          minAmount: 5e3,
          maxAmount: 24999,
          durationDays: 30,
          dailyRoiPercent: 2.1,
          totalRoiPercent: 63,
          riskLevel: "Moderate",
          status: "active",
          description: "Harnesses high-frequency quantitative arbitrage, global semiconductor equities, and cross-market synthetic yield strategies.",
          features: [
            "Compounded daily performance index",
            "Weekly liquidity reports",
            "Principal capital guaranteed hedge",
            "Priority support clearance"
          ],
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        {
          id: "plan_institutional_sovereign",
          name: "HCL Sovereign Institutional Alpha",
          tagLine: "Multi-Asset Strategic Treasury & Global Hedge",
          minAmount: 25e3,
          maxAmount: 1e6,
          durationDays: 60,
          dailyRoiPercent: 3.2,
          totalRoiPercent: 192,
          riskLevel: "Institutional",
          status: "active",
          description: "Custom sovereign treasury allocation combining sovereign debt, high-yield credit, and automated multi-asset dividend capture.",
          features: [
            "Custom risk tranche allocation",
            "Dedicated CIO advisory support",
            "Instant OTC liquidity redemption",
            "Audited quarterly reserve certificate"
          ],
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        }
      ],
      payment_methods: [
        {
          id: "pm_usdt_trc20",
          name: "Manual Crypto USDT (TRC20)",
          code: "MANUAL_USDT_TRC20",
          type: "crypto",
          network: "TRON TRC20",
          address: "TYkC68M2qV9rPqWjUe3u9YpX8sVwG1L3Z9",
          instructions: "Send exact USDT amount via TRON TRC20 network. Double check network to avoid loss of funds. Input transaction hash/TXID after sending.",
          minDeposit: 100,
          maxDeposit: 5e5,
          isEnabled: true,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        {
          id: "pm_bitcoin",
          name: "Manual Bitcoin (BTC)",
          code: "MANUAL_BTC",
          type: "crypto",
          network: "Bitcoin Core",
          address: "bc1q9v8w0y5u7x4z2a3b1c6d8e0f2g4h6j8k0l2m",
          instructions: "Send BTC directly to the designated institutional treasury address. Confirm 3 block confirmations before submitting your transaction ID.",
          minDeposit: 500,
          maxDeposit: 1e6,
          isEnabled: true,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        {
          id: "pm_nowpayments",
          name: "NOWPayments Automated Crypto Gateway",
          code: "NOWPAYMENTS",
          type: "gateway",
          network: "Multi-Crypto Gateway (USDT/BTC/ETH)",
          address: "INSTITUTIONAL_NOWPAYMENTS_GATEWAY",
          instructions: "Automated instant crypto gateway. Select coin and pay via server-verified checkout.",
          minDeposit: 50,
          maxDeposit: 5e5,
          isEnabled: true,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        {
          id: "pm_plisio",
          name: "Plisio Crypto Gateway",
          code: "PLISIO",
          type: "gateway",
          network: "Multi-Asset Plisio Protocol",
          address: "INSTITUTIONAL_PLISIO_GATEWAY",
          instructions: "Automated Plisio crypto gateway with instant zero-confirmation invoice verification.",
          minDeposit: 50,
          maxDeposit: 5e5,
          isEnabled: true,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        },
        {
          id: "pm_bank_wire",
          name: "Institutional Bank Wire Transfer",
          code: "BANK_WIRE",
          type: "bank_wire",
          network: "SWIFT / Fedwire",
          address: "IBAN: GB82 HCLT 4005 1290 8734 11\nBIC/SWIFT: HCLTGB2L\nBank Name: HCLTech Capital Trust Bank London",
          instructions: "Initiate SWIFT or Wire transfer using your user account ID as the payment reference. Upload wire receipt reference for approval.",
          minDeposit: 5e3,
          maxDeposit: 5e6,
          isEnabled: true,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        }
      ],
      deposits: [],
      investments: [],
      withdrawals: [],
      transactions: [],
      referrals: [],
      support_messages: [],
      sessions: [],
      settings: {
        videoTitle: "HCLTechMF Institutional Annual Asset Outlook & Strategic Performance",
        videoSubtitle: "Watch our Chief Investment Officer review our sovereign yield architecture, risk modeling framework, and audited mutual funds execution.",
        videoUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        videoEmbedUrl: "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0&rel=0",
        companyName: "HCLTechMF Capital Management Ltd.",
        companyEmail: "advisory@hcltechmf.com",
        companyPhone: "+1 (800) 555-HCLT",
        companyAddress: "Level 42, One Canada Square, Financial District, London E14 5AA",
        referralCommissionPercent: 5,
        minWithdrawalAmount: 50,
        announcementText: "Q4 Capital Allocation Strategy active: All mutual fund portfolios audited by Tier-1 independent custodians.",
        announcementActive: true
      }
    };
  }
  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        const defaults = this.defaultData();
        const usersList = Array.isArray(parsed.users) ? parsed.users : defaults.users;
        for (const defaultUser of defaults.users) {
          const exists = usersList.find((u) => u.email.toLowerCase() === defaultUser.email.toLowerCase());
          if (!exists) {
            usersList.push(defaultUser);
          }
        }
        const pmList = Array.isArray(parsed.payment_methods) ? parsed.payment_methods : defaults.payment_methods;
        for (const defaultPm of defaults.payment_methods) {
          const exists = pmList.find((p) => p.id === defaultPm.id || p.code === defaultPm.code);
          if (!exists) {
            pmList.push(defaultPm);
          }
        }
        for (const pm of pmList) {
          if (pm.isEnabled === void 0) {
            pm.isEnabled = true;
          }
        }
        const mergedData = {
          ...defaults,
          ...parsed,
          users: usersList,
          payment_methods: pmList,
          settings: { ...defaults.settings, ...parsed.settings || {} }
        };
        return mergedData;
      }
    } catch (err) {
      console.error("[DB] Error loading database file, falling back to defaults:", err);
    }
    const fresh = this.defaultData();
    this.saveData(fresh);
    return fresh;
  }
  saveData(data) {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      const tempPath = `${DB_FILE}.${Date.now()}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf-8");
      fs.renameSync(tempPath, DB_FILE);
    } catch (err) {
      console.error("[DB] Error saving database file:", err);
    }
  }
  get(key) {
    return this.data[key];
  }
  set(key, value) {
    this.data[key] = value;
    this.saveData(this.data);
  }
  update(updater) {
    updater(this.data);
    this.saveData(this.data);
  }
  hashUserPassword(password, salt) {
    return hashPassword(password, salt);
  }
  makeSalt() {
    return generateSalt();
  }
};
var db = new Database();

// src/server/auth.ts
import crypto2 from "crypto";
function createSessionToken(userId) {
  const rawToken = crypto2.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1e3).toISOString();
  db.update((data) => {
    if (data.sessions.length > 100) {
      data.sessions = data.sessions.filter((s) => new Date(s.expiresAt) > /* @__PURE__ */ new Date());
    }
    data.sessions.push({
      token: rawToken,
      userId,
      expiresAt
    });
  });
  return rawToken;
}
function verifySessionToken(token) {
  if (!token) return null;
  const sessions = db.get("sessions");
  const now = /* @__PURE__ */ new Date();
  const session = sessions.find((s) => s.token === token && new Date(s.expiresAt) > now);
  if (!session) return null;
  const users = db.get("users");
  const user = users.find((u) => u.id === session.userId);
  if (!user || user.status === "suspended") return null;
  return user;
}
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  let token = "";
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }
  if (!token) {
    return res.status(401).json({ error: "Authentication required. Please sign in." });
  }
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: "Session expired or invalid. Please sign in again." });
  }
  req.user = user;
  next();
}
function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({ error: "Access denied: Institutional Administrator privileges required." });
    }
    next();
  });
}
function runInvestmentAccrualEngine() {
  let processedCount = 0;
  const now = /* @__PURE__ */ new Date();
  db.update((data) => {
    for (const inv of data.investments) {
      if (inv.status !== "active") continue;
      const lastAccrual = new Date(inv.lastAccrualDate || inv.startDate);
      const diffMs = now.getTime() - lastAccrual.getTime();
      const diffHours = diffMs / (1e3 * 60 * 60);
      if (diffHours >= 1) {
        const daysPortion = diffHours / 24;
        const profitChunk = Number((inv.principalAmount * (inv.dailyRoiPercent / 100) * daysPortion).toFixed(2));
        if (profitChunk > 0) {
          inv.totalProfitEarned = Number((inv.totalProfitEarned + profitChunk).toFixed(2));
          inv.daysElapsed = Number((inv.daysElapsed + daysPortion).toFixed(2));
          inv.lastAccrualDate = now.toISOString();
          const user = data.users.find((u) => u.id === inv.userId);
          if (user) {
            user.balance = Number((user.balance + profitChunk).toFixed(2));
            user.updatedAt = now.toISOString();
            data.transactions.unshift({
              id: `txn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              userId: user.id,
              type: "profit_dividend",
              amount: profitChunk,
              balanceAfter: user.balance,
              description: `Dividend Accrual: ${inv.planName} (${inv.dailyRoiPercent}% daily rate)`,
              referenceId: inv.id,
              createdAt: now.toISOString()
            });
          }
          if (inv.daysElapsed >= inv.totalDurationDays) {
            inv.status = "completed";
            if (user) {
              user.balance = Number((user.balance + inv.principalAmount).toFixed(2));
              data.transactions.unshift({
                id: `txn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                userId: user.id,
                type: "profit_dividend",
                amount: inv.principalAmount,
                balanceAfter: user.balance,
                description: `Principal Maturity Return: ${inv.planName}`,
                referenceId: inv.id,
                createdAt: now.toISOString()
              });
            }
          }
          processedCount++;
        }
      }
    }
  });
  return processedCount;
}

// src/server/api.ts
var apiRouter = Router();
setInterval(() => {
  try {
    runInvestmentAccrualEngine();
  } catch (err) {
    console.error("[Engine] Accrual error:", err);
  }
}, 60 * 1e3);
apiRouter.get("/public/info", (_req, res) => {
  const settings = db.get("settings");
  const plans = db.get("plans").filter((p) => p.status === "active");
  const paymentMethods = db.get("payment_methods").filter((pm) => pm.isEnabled);
  res.json({
    companyName: "HCLTechMF",
    settings,
    plansSummary: plans.map((p) => ({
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
    acceptedMethods: paymentMethods.map((pm) => ({
      id: pm.id,
      name: pm.name,
      type: pm.type,
      network: pm.network
    }))
  });
});
apiRouter.post("/auth/register", (req, res) => {
  const { email, password, firstName, lastName, phone, referralCode } = req.body;
  if (!email || !password || !firstName || !lastName) {
    return res.status(400).json({ error: "Please provide all required fields (First name, Last name, Email, Password)." });
  }
  const cleanEmail = email.trim().toLowerCase();
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters." });
  }
  const users = db.get("users");
  const existing = users.find((u) => u.email === cleanEmail);
  if (existing) {
    return res.status(400).json({ error: "An account with this email address already exists. Please sign in." });
  }
  let referredByUserId;
  if (referralCode) {
    const referrer = users.find((u) => u.referralCode.toUpperCase() === referralCode.trim().toUpperCase());
    if (referrer) {
      referredByUserId = referrer.id;
    }
  }
  const salt = db.makeSalt();
  const passwordHash = db.hashUserPassword(password, salt);
  const newReferralCode = `HCLT${Math.floor(1e5 + Math.random() * 9e5)}`;
  const newUser = {
    id: generateId("usr"),
    email: cleanEmail,
    passwordHash,
    salt,
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    phone: (phone || "").trim(),
    role: "user",
    status: "active",
    balance: 0,
    referralCode: newReferralCode,
    referredBy: referredByUserId,
    currency: "USD",
    kycStatus: "unverified",
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  db.update((data) => {
    data.users.push(newUser);
    if (referredByUserId) {
      data.referrals.push({
        id: generateId("ref"),
        referrerId: referredByUserId,
        refereeId: newUser.id,
        refereeName: `${newUser.firstName} ${newUser.lastName}`,
        refereeEmail: newUser.email,
        commissionEarned: 0,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
  });
  const token = createSessionToken(newUser.id);
  res.status(201).json({
    message: "Account successfully registered.",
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
apiRouter.post("/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Please enter your email and password." });
  }
  const cleanEmail = email.trim().toLowerCase();
  const users = db.get("users");
  const user = users.find((u) => u.email === cleanEmail);
  if (!user) {
    return res.status(401).json({ error: "Invalid institutional credentials." });
  }
  if (user.status === "suspended") {
    return res.status(403).json({ error: "This account has been suspended by compliance. Please contact advisory support." });
  }
  const computedHash = db.hashUserPassword(password, user.salt);
  if (computedHash !== user.passwordHash) {
    return res.status(401).json({ error: "Invalid institutional credentials." });
  }
  const token = createSessionToken(user.id);
  res.json({
    message: "Authentication successful.",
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
apiRouter.post("/auth/logout", requireAuth, (req, res) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith("Bearer ") ? authHeader.substring(7) : "";
  if (token) {
    db.update((data) => {
      data.sessions = data.sessions.filter((s) => s.token !== token);
    });
  }
  res.json({ message: "Signed out successfully." });
});
apiRouter.get("/auth/me", requireAuth, (req, res) => {
  const user = req.user;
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
apiRouter.get("/user/dashboard", requireAuth, (req, res) => {
  runInvestmentAccrualEngine();
  const user = db.get("users").find((u) => u.id === req.user.id);
  const userInvestments = db.get("investments").filter((i) => i.userId === user.id);
  const userDeposits = db.get("deposits").filter((d) => d.userId === user.id);
  const userWithdrawals = db.get("withdrawals").filter((w) => w.userId === user.id);
  const userTransactions = db.get("transactions").filter((t) => t.userId === user.id).slice(0, 10);
  const activeInvestments = userInvestments.filter((i) => i.status === "active");
  const totalInvested = activeInvestments.reduce((sum, i) => sum + i.principalAmount, 0);
  const totalProfit = userInvestments.reduce((sum, i) => sum + i.totalProfitEarned, 0);
  const pendingDeposits = userDeposits.filter((d) => d.status === "pending").reduce((sum, d) => sum + d.amount, 0);
  const pendingWithdrawals = userWithdrawals.filter((w) => w.status === "pending").reduce((sum, w) => sum + w.amount, 0);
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
apiRouter.put("/user/profile", requireAuth, (req, res) => {
  const { firstName, lastName, phone, currency } = req.body;
  const user = req.user;
  db.update((data) => {
    const target = data.users.find((u) => u.id === user.id);
    if (target) {
      if (firstName) target.firstName = firstName.trim();
      if (lastName) target.lastName = lastName.trim();
      if (phone !== void 0) target.phone = phone.trim();
      if (currency) target.currency = currency.toUpperCase();
      target.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
  });
  const updated = db.get("users").find((u) => u.id === user.id);
  res.json({
    message: "Profile updated successfully.",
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
apiRouter.post("/user/password", requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = req.user;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: "Please provide current and new passwords." });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: "New password must be at least 6 characters." });
  }
  const currentComputed = db.hashUserPassword(currentPassword, user.salt);
  if (currentComputed !== user.passwordHash) {
    return res.status(400).json({ error: "Current password does not match our records." });
  }
  const newSalt = db.makeSalt();
  const newHash = db.hashUserPassword(newPassword, newSalt);
  db.update((data) => {
    const target = data.users.find((u) => u.id === user.id);
    if (target) {
      target.passwordHash = newHash;
      target.salt = newSalt;
      target.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
  });
  res.json({ message: "Password changed successfully." });
});
apiRouter.get("/plans", (_req, res) => {
  const plans = db.get("plans").filter((p) => p.status === "active");
  res.json({ plans });
});
apiRouter.get("/payment-methods", (_req, res) => {
  const methods = db.get("payment_methods").filter((pm) => pm.isEnabled);
  res.json({ paymentMethods: methods });
});
apiRouter.post("/deposits", requireAuth, (req, res) => {
  const { planId, paymentMethodId, amount, transactionHash, proofNotes } = req.body;
  const user = req.user;
  if (!planId || !paymentMethodId || !amount || !transactionHash) {
    return res.status(400).json({ error: "Please provide mutual fund plan, payment method, amount, and transaction ID/reference." });
  }
  const depositAmount = Number(amount);
  if (isNaN(depositAmount) || depositAmount <= 0) {
    return res.status(400).json({ error: "Please enter a valid investment amount." });
  }
  const plan = db.get("plans").find((p) => p.id === planId && p.status === "active");
  if (!plan) {
    return res.status(400).json({ error: "Selected Mutual Funds Plan is currently unavailable." });
  }
  if (depositAmount < plan.minAmount) {
    return res.status(400).json({ error: `Minimum capital requirement for ${plan.name} is $${plan.minAmount.toLocaleString()}.` });
  }
  if (plan.maxAmount && depositAmount > plan.maxAmount) {
    return res.status(400).json({ error: `Maximum capital threshold for ${plan.name} is $${plan.maxAmount.toLocaleString()}.` });
  }
  const paymentMethod = db.get("payment_methods").find((pm) => pm.id === paymentMethodId && pm.isEnabled);
  if (!paymentMethod) {
    return res.status(400).json({ error: "Selected payment method is currently unavailable." });
  }
  const newDeposit = {
    id: generateId("dep"),
    userId: user.id,
    userEmail: user.email,
    userName: `${user.firstName} ${user.lastName}`,
    planId: plan.id,
    planName: plan.name,
    amount: depositAmount,
    paymentMethodId: paymentMethod.id,
    paymentMethodName: paymentMethod.name,
    transactionHash: transactionHash.trim(),
    proofNotes: (proofNotes || "").trim(),
    status: "pending",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  db.update((data) => {
    data.deposits.unshift(newDeposit);
  });
  res.status(201).json({
    message: "Deposit submitted successfully! Our institutional custody desk is verifying your transaction. Once approved, your mutual fund plan will activate automatically.",
    deposit: newDeposit
  });
});
apiRouter.get("/deposits", requireAuth, (req, res) => {
  const deposits = db.get("deposits").filter((d) => d.userId === req.user.id);
  res.json({ deposits });
});
apiRouter.get("/investments", requireAuth, (req, res) => {
  runInvestmentAccrualEngine();
  const investments = db.get("investments").filter((i) => i.userId === req.user.id);
  res.json({ investments });
});
apiRouter.post("/investments/accrue", requireAuth, (_req, res) => {
  const updatedCount = runInvestmentAccrualEngine();
  res.json({
    message: "Financial accruals calculated and synced to current timestamp.",
    updatedCount
  });
});
apiRouter.post("/withdrawals", requireAuth, (req, res) => {
  const { amount, method, destinationAddress } = req.body;
  const user = db.get("users").find((u) => u.id === req.user.id);
  const settings = db.get("settings");
  const withdrawalAmount = Number(amount);
  if (isNaN(withdrawalAmount) || withdrawalAmount <= 0) {
    return res.status(400).json({ error: "Please enter a valid withdrawal amount." });
  }
  if (withdrawalAmount < settings.minWithdrawalAmount) {
    return res.status(400).json({ error: `Minimum withdrawal amount is $${settings.minWithdrawalAmount}.` });
  }
  if (user.balance < withdrawalAmount) {
    return res.status(400).json({ error: `Insufficient available balance. Your balance is $${user.balance.toFixed(2)}.` });
  }
  if (!method || !destinationAddress) {
    return res.status(400).json({ error: "Please provide withdrawal payout method and destination wallet address/account details." });
  }
  const newWithdrawal = {
    id: generateId("wth"),
    userId: user.id,
    userEmail: user.email,
    userName: `${user.firstName} ${user.lastName}`,
    amount: withdrawalAmount,
    method: method.trim(),
    destinationAddress: destinationAddress.trim(),
    status: "pending",
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  db.update((data) => {
    const target = data.users.find((u) => u.id === user.id);
    target.balance = Number((target.balance - withdrawalAmount).toFixed(2));
    data.withdrawals.unshift(newWithdrawal);
    data.transactions.unshift({
      id: generateId("txn"),
      userId: user.id,
      type: "withdrawal",
      amount: -withdrawalAmount,
      balanceAfter: target.balance,
      description: `Withdrawal Request: ${newWithdrawal.method || "Payout"} to ${(newWithdrawal.destinationAddress || "").substring(0, 12)}...`,
      referenceId: newWithdrawal.id,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  res.status(201).json({
    message: "Withdrawal request submitted successfully. Institutional treasury will disburse funds upon security compliance review.",
    withdrawal: newWithdrawal
  });
});
apiRouter.get("/withdrawals", requireAuth, (req, res) => {
  const withdrawals = db.get("withdrawals").filter((w) => w.userId === req.user.id);
  res.json({ withdrawals });
});
apiRouter.get("/transactions", requireAuth, (req, res) => {
  const transactions = db.get("transactions").filter((t) => t.userId === req.user.id);
  res.json({ transactions });
});
apiRouter.get("/referrals", requireAuth, (req, res) => {
  const user = req.user;
  const referrals = db.get("referrals").filter((r) => r.referrerId === user.id);
  const totalCommission = referrals.reduce((sum, r) => sum + r.commissionEarned, 0);
  res.json({
    referralCode: user.referralCode,
    referrals,
    totalReferrals: referrals.length,
    totalCommission
  });
});
apiRouter.post("/kyc/submit", requireAuth, (req, res) => {
  const { idType, idNumber, documentUrl } = req.body;
  const user = req.user;
  if (!idType || !idNumber) {
    return res.status(400).json({ error: "Please specify document type and document identification number." });
  }
  db.update((data) => {
    const target = data.users.find((u) => u.id === user.id);
    if (target) {
      target.kycStatus = "pending";
      target.kycDetails = {
        idType: idType.trim(),
        idNumber: idNumber.trim(),
        documentUrl: (documentUrl || "").trim() || "Verified institutional submission record",
        submittedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      target.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
  });
  res.json({
    message: "Verification documents received. Our compliance officer will review your dossier within 24 hours."
  });
});
apiRouter.get("/kyc/status", requireAuth, (req, res) => {
  const user = db.get("users").find((u) => u.id === req.user.id);
  res.json({
    kycStatus: user.kycStatus,
    kycDetails: user.kycDetails
  });
});
apiRouter.get("/chat", requireAuth, (req, res) => {
  const messages = db.get("support_messages").filter((m) => m.userId === req.user.id);
  db.update((data) => {
    for (const msg of data.support_messages) {
      if (msg.userId === req.user.id && msg.senderRole === "admin") {
        msg.readByUser = true;
      }
    }
  });
  res.json({ messages });
});
apiRouter.post("/chat", requireAuth, (req, res) => {
  const { text } = req.body;
  const user = req.user;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: "Message cannot be empty." });
  }
  const newMessage = {
    id: generateId("msg"),
    userId: user.id,
    userEmail: user.email,
    userName: `${user.firstName} ${user.lastName}`,
    senderRole: "user",
    text: text.trim(),
    readByUser: true,
    readByAdmin: false,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  db.update((data) => {
    data.support_messages.push(newMessage);
  });
  res.status(201).json({ message: newMessage });
});
apiRouter.get("/admin/overview", requireAdmin, (_req, res) => {
  runInvestmentAccrualEngine();
  const users = db.get("users").filter((u) => u.role !== "admin");
  const deposits = db.get("deposits");
  const investments = db.get("investments");
  const withdrawals = db.get("withdrawals");
  const messages = db.get("support_messages");
  const totalUsers = users.length;
  const totalApprovedDeposits = deposits.filter((d) => d.status === "approved").reduce((sum, d) => sum + d.amount, 0);
  const totalActiveInvestments = investments.filter((i) => i.status === "active").reduce((sum, i) => sum + i.principalAmount, 0);
  const totalPaidWithdrawals = withdrawals.filter((w) => w.status === "approved").reduce((sum, w) => sum + w.amount, 0);
  const pendingDepositsCount = deposits.filter((d) => d.status === "pending").length;
  const pendingWithdrawalsCount = withdrawals.filter((w) => w.status === "pending").length;
  const pendingKycCount = users.filter((u) => u.kycStatus === "pending").length;
  const unreadMessagesCount = messages.filter((m) => m.senderRole === "user" && !m.readByAdmin).length;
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
apiRouter.get("/admin/users", requireAdmin, (_req, res) => {
  const users = db.get("users").map((u) => ({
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
apiRouter.put("/admin/users/:id/balance", requireAdmin, (req, res) => {
  const { id } = req.params;
  const { amount, action, reason } = req.body;
  const delta = Number(amount);
  if (isNaN(delta) || delta <= 0) {
    return res.status(400).json({ error: "Valid adjustment amount required." });
  }
  let finalBalance = 0;
  let success = false;
  db.update((data) => {
    const user = data.users.find((u) => u.id === id);
    if (user) {
      if (action === "debit") {
        user.balance = Math.max(0, Number((user.balance - delta).toFixed(2)));
      } else {
        user.balance = Number((user.balance + delta).toFixed(2));
      }
      finalBalance = user.balance;
      success = true;
      data.transactions.unshift({
        id: generateId("txn"),
        userId: user.id,
        type: "admin_adjustment",
        amount: action === "debit" ? -delta : delta,
        balanceAfter: finalBalance,
        description: `Admin balance adjustment: ${reason || (action === "debit" ? "Administrative deduction" : "Capital allocation credit")}`,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
  });
  if (!success) {
    return res.status(404).json({ error: "User not found." });
  }
  res.json({ message: "Balance adjusted successfully.", balance: finalBalance });
});
apiRouter.put("/admin/users/:id/status", requireAdmin, (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (status !== "active" && status !== "suspended") {
    return res.status(400).json({ error: "Invalid status specified." });
  }
  db.update((data) => {
    const user = data.users.find((u) => u.id === id);
    if (user && user.role !== "admin") {
      user.status = status;
      user.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
  });
  res.json({ message: `User status set to ${status}.` });
});
apiRouter.get("/admin/deposits", requireAdmin, (_req, res) => {
  const deposits = db.get("deposits");
  res.json({ deposits });
});
apiRouter.post("/admin/deposits/:id/approve", requireAdmin, (req, res) => {
  const { id } = req.params;
  const { adminNotes } = req.body;
  let approvedDeposit;
  let createdInvestment;
  db.update((data) => {
    const deposit = data.deposits.find((d) => d.id === id);
    if (!deposit || deposit.status !== "pending") return;
    deposit.status = "approved";
    deposit.adminNotes = adminNotes || "Transaction verified on ledger";
    deposit.approvedAt = (/* @__PURE__ */ new Date()).toISOString();
    approvedDeposit = deposit;
    const user = data.users.find((u) => u.id === deposit.userId);
    const plan = data.plans.find((p) => p.id === deposit.planId);
    if (user && plan) {
      const startDate = /* @__PURE__ */ new Date();
      const endDate = new Date(startDate.getTime() + plan.durationDays * 24 * 60 * 60 * 1e3);
      createdInvestment = {
        id: generateId("inv"),
        userId: user.id,
        planId: plan.id,
        planName: plan.name,
        depositId: deposit.id,
        principalAmount: deposit.amount,
        dailyRoiPercent: plan.dailyRoiPercent,
        totalDurationDays: plan.durationDays,
        daysElapsed: 0,
        totalProfitEarned: 0,
        status: "active",
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        lastAccrualDate: startDate.toISOString(),
        createdAt: startDate.toISOString()
      };
      data.investments.unshift(createdInvestment);
      data.transactions.unshift({
        id: generateId("txn"),
        userId: user.id,
        type: "deposit",
        amount: deposit.amount,
        balanceAfter: user.balance,
        description: `Verified Deposit & Activated Mutual Fund: ${plan.name}`,
        referenceId: deposit.id,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      if (user.referredBy) {
        const referrer = data.users.find((u) => u.id === user.referredBy);
        const settings = data.settings;
        const commissionRate = settings.referralCommissionPercent / 100;
        const commissionAmount = Number((deposit.amount * commissionRate).toFixed(2));
        if (referrer && commissionAmount > 0) {
          referrer.balance = Number((referrer.balance + commissionAmount).toFixed(2));
          const referralRecord = data.referrals.find((r) => r.referrerId === referrer.id && r.refereeId === user.id);
          if (referralRecord) {
            referralRecord.commissionEarned = Number((referralRecord.commissionEarned + commissionAmount).toFixed(2));
          }
          data.transactions.unshift({
            id: generateId("txn"),
            userId: referrer.id,
            type: "referral_commission",
            amount: commissionAmount,
            balanceAfter: referrer.balance,
            description: `Referral Commission (${settings.referralCommissionPercent}%): Deposit from ${user.firstName} ${user.lastName}`,
            referenceId: deposit.id,
            createdAt: (/* @__PURE__ */ new Date()).toISOString()
          });
        }
      }
    }
  });
  if (!approvedDeposit) {
    return res.status(404).json({ error: "Deposit not found or already processed." });
  }
  res.json({
    message: "Deposit approved and Mutual Fund Plan activated successfully.",
    deposit: approvedDeposit,
    investment: createdInvestment
  });
});
apiRouter.post("/admin/deposits/:id/reject", requireAdmin, (req, res) => {
  const { id } = req.params;
  const { adminNotes } = req.body;
  let success = false;
  db.update((data) => {
    const deposit = data.deposits.find((d) => d.id === id);
    if (deposit && deposit.status === "pending") {
      deposit.status = "rejected";
      deposit.adminNotes = adminNotes || "Transaction ID not recognized or insufficient block confirmations.";
      deposit.rejectedAt = (/* @__PURE__ */ new Date()).toISOString();
      success = true;
    }
  });
  if (!success) {
    return res.status(404).json({ error: "Deposit not found or already processed." });
  }
  res.json({ message: "Deposit rejected." });
});
apiRouter.get("/admin/withdrawals", requireAdmin, (_req, res) => {
  const withdrawals = db.get("withdrawals");
  res.json({ withdrawals });
});
apiRouter.post("/admin/withdrawals/:id/approve", requireAdmin, (req, res) => {
  const { id } = req.params;
  const { adminNotes } = req.body;
  let success = false;
  db.update((data) => {
    const withdrawal = data.withdrawals.find((w) => w.id === id);
    if (withdrawal && withdrawal.status === "pending") {
      withdrawal.status = "approved";
      withdrawal.adminNotes = adminNotes || "Disbursed via treasury dispatch";
      withdrawal.processedAt = (/* @__PURE__ */ new Date()).toISOString();
      success = true;
    }
  });
  if (!success) {
    return res.status(404).json({ error: "Withdrawal not found or already processed." });
  }
  res.json({ message: "Withdrawal payout marked as approved and dispatched." });
});
apiRouter.post("/admin/withdrawals/:id/reject", requireAdmin, (req, res) => {
  const { id } = req.params;
  const { adminNotes } = req.body;
  let success = false;
  db.update((data) => {
    const withdrawal = data.withdrawals.find((w) => w.id === id);
    if (withdrawal && withdrawal.status === "pending") {
      withdrawal.status = "rejected";
      withdrawal.adminNotes = adminNotes || "Payout destination invalid or compliance review flagged.";
      withdrawal.processedAt = (/* @__PURE__ */ new Date()).toISOString();
      const user = data.users.find((u) => u.id === withdrawal.userId);
      if (user) {
        user.balance = Number((user.balance + withdrawal.amount).toFixed(2));
        data.transactions.unshift({
          id: generateId("txn"),
          userId: user.id,
          type: "withdrawal",
          amount: withdrawal.amount,
          balanceAfter: user.balance,
          description: `Withdrawal Refunded: ${withdrawal.adminNotes}`,
          referenceId: withdrawal.id,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        });
      }
      success = true;
    }
  });
  if (!success) {
    return res.status(404).json({ error: "Withdrawal not found or already processed." });
  }
  res.json({ message: "Withdrawal rejected and funds refunded to user balance." });
});
apiRouter.get("/admin/plans", requireAdmin, (_req, res) => {
  const plans = db.get("plans");
  res.json({ plans });
});
apiRouter.post("/admin/plans", requireAdmin, (req, res) => {
  const { name, tagLine, minAmount, maxAmount, durationDays, dailyRoiPercent, riskLevel, description, features } = req.body;
  if (!name || !minAmount || !durationDays || !dailyRoiPercent) {
    return res.status(400).json({ error: "Please provide plan name, minimum amount, duration days, and daily ROI %." });
  }
  const duration = Number(durationDays);
  const dailyRoi = Number(dailyRoiPercent);
  const totalRoi = Number((duration * dailyRoi).toFixed(2));
  const newPlan = {
    id: generateId("plan"),
    name: name.trim(),
    tagLine: (tagLine || "").trim(),
    minAmount: Number(minAmount),
    maxAmount: Number(maxAmount || 0),
    durationDays: duration,
    dailyRoiPercent: dailyRoi,
    totalRoiPercent: totalRoi,
    riskLevel: riskLevel || "Moderate",
    status: "active",
    description: (description || "").trim(),
    features: Array.isArray(features) ? features : ["Principal capital returned", "Daily dividend accrual"],
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    updatedAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  db.update((data) => {
    data.plans.push(newPlan);
  });
  res.status(201).json({ message: "Mutual Fund Plan created successfully.", plan: newPlan });
});
apiRouter.put("/admin/plans/:id", requireAdmin, (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  let updatedPlan;
  db.update((data) => {
    const plan = data.plans.find((p) => p.id === id);
    if (plan) {
      if (updates.name) plan.name = updates.name.trim();
      if (updates.tagLine !== void 0) plan.tagLine = updates.tagLine.trim();
      if (updates.minAmount) plan.minAmount = Number(updates.minAmount);
      if (updates.maxAmount !== void 0) plan.maxAmount = Number(updates.maxAmount);
      if (updates.durationDays) plan.durationDays = Number(updates.durationDays);
      if (updates.dailyRoiPercent) plan.dailyRoiPercent = Number(updates.dailyRoiPercent);
      plan.totalRoiPercent = Number((plan.durationDays * plan.dailyRoiPercent).toFixed(2));
      if (updates.riskLevel) plan.riskLevel = updates.riskLevel;
      if (updates.status) plan.status = updates.status;
      if (updates.description !== void 0) plan.description = updates.description.trim();
      if (Array.isArray(updates.features)) plan.features = updates.features;
      plan.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      updatedPlan = plan;
    }
  });
  if (!updatedPlan) {
    return res.status(404).json({ error: "Plan not found." });
  }
  res.json({ message: "Plan updated.", plan: updatedPlan });
});
apiRouter.delete("/admin/plans/:id", requireAdmin, (req, res) => {
  const { id } = req.params;
  db.update((data) => {
    const plan = data.plans.find((p) => p.id === id);
    if (plan) {
      plan.status = "inactive";
    }
  });
  res.json({ message: "Plan deactivated." });
});
apiRouter.get("/admin/payment-methods", requireAdmin, (_req, res) => {
  const paymentMethods = db.get("payment_methods");
  res.json({ paymentMethods });
});
apiRouter.post("/admin/payment-methods", requireAdmin, (req, res) => {
  const { name, code, type, network, address, instructions, minDeposit, maxDeposit } = req.body;
  if (!name || !address) {
    return res.status(400).json({ error: "Method name and payment address are required." });
  }
  const newPm = {
    id: generateId("pm"),
    name: name.trim(),
    code: (code || name).toUpperCase().replace(/\s+/g, "_"),
    type: type || "crypto",
    network: (network || "Mainnet").trim(),
    address: address.trim(),
    instructions: (instructions || "").trim(),
    minDeposit: Number(minDeposit || 10),
    maxDeposit: Number(maxDeposit || 1e6),
    isEnabled: true,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  db.update((data) => {
    data.payment_methods.push(newPm);
  });
  res.status(201).json({ message: "Payment method configured.", paymentMethod: newPm });
});
apiRouter.put("/admin/payment-methods/:id", requireAdmin, (req, res) => {
  const { id } = req.params;
  const updates = req.body;
  let updatedPm;
  db.update((data) => {
    const pm = data.payment_methods.find((p) => p.id === id);
    if (pm) {
      if (updates.name) pm.name = updates.name.trim();
      if (updates.network) pm.network = updates.network.trim();
      if (updates.address) pm.address = updates.address.trim();
      if (updates.instructions !== void 0) pm.instructions = updates.instructions.trim();
      if (updates.minDeposit) pm.minDeposit = Number(updates.minDeposit);
      if (updates.maxDeposit) pm.maxDeposit = Number(updates.maxDeposit);
      if (updates.isEnabled !== void 0) pm.isEnabled = Boolean(updates.isEnabled);
      updatedPm = pm;
    }
  });
  if (!updatedPm) {
    return res.status(404).json({ error: "Payment method not found." });
  }
  res.json({ message: "Payment method updated.", paymentMethod: updatedPm });
});
apiRouter.put("/admin/payment-methods/:id/status", requireAdmin, (req, res) => {
  const { id } = req.params;
  const { isEnabled } = req.body;
  let updatedPm;
  db.update((data) => {
    const pm = data.payment_methods.find((p) => p.id === id);
    if (pm) {
      if (isEnabled !== void 0) {
        pm.isEnabled = Boolean(isEnabled);
      } else {
        pm.isEnabled = !pm.isEnabled;
      }
      updatedPm = pm;
    }
  });
  if (!updatedPm) {
    return res.status(404).json({ error: "Payment method not found." });
  }
  res.json({ message: `Payment method ${updatedPm.name} is now ${updatedPm.isEnabled ? "ENABLED" : "DISABLED"}.`, paymentMethod: updatedPm });
});
apiRouter.get("/admin/kyc", requireAdmin, (_req, res) => {
  const usersWithKyc = db.get("users").filter((u) => u.kycStatus !== "unverified").map((u) => ({
    id: u.id,
    name: `${u.firstName} ${u.lastName}`,
    email: u.email,
    kycStatus: u.kycStatus,
    kycDetails: u.kycDetails
  }));
  res.json({ kycList: usersWithKyc });
});
apiRouter.post("/admin/kyc/:userId/review", requireAdmin, (req, res) => {
  const { userId } = req.params;
  const { status, rejectionReason } = req.body;
  if (status !== "verified" && status !== "rejected") {
    return res.status(400).json({ error: "Status must be verified or rejected." });
  }
  db.update((data) => {
    const user = data.users.find((u) => u.id === userId);
    if (user && user.kycDetails) {
      user.kycStatus = status;
      user.kycDetails.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
      if (status === "rejected") {
        user.kycDetails.rejectionReason = rejectionReason || "Document unreadable or invalid credentials.";
      } else {
        user.kycDetails.rejectionReason = void 0;
      }
      user.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
  });
  res.json({ message: `KYC status updated to ${status}.` });
});
apiRouter.get("/admin/settings", requireAdmin, (_req, res) => {
  const settings = db.get("settings");
  res.json({ settings });
});
apiRouter.put("/admin/settings", requireAdmin, (req, res) => {
  const updates = req.body;
  db.update((data) => {
    data.settings = {
      ...data.settings,
      ...updates
    };
  });
  res.json({ message: "System content and settings updated.", settings: db.get("settings") });
});
apiRouter.get("/admin/chat", requireAdmin, (_req, res) => {
  const messages = db.get("support_messages");
  const userMap = /* @__PURE__ */ new Map();
  for (const m of messages) {
    const existing = userMap.get(m.userId);
    const unread = m.senderRole === "user" && !m.readByAdmin ? 1 : 0;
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
apiRouter.get("/admin/chat/:userId", requireAdmin, (req, res) => {
  const { userId } = req.params;
  const messages = db.get("support_messages").filter((m) => m.userId === userId);
  db.update((data) => {
    for (const msg of data.support_messages) {
      if (msg.userId === userId && msg.senderRole === "user") {
        msg.readByAdmin = true;
      }
    }
  });
  res.json({ messages });
});
apiRouter.post("/admin/chat/:userId", requireAdmin, (req, res) => {
  const { userId } = req.params;
  const { text } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: "Message cannot be empty." });
  }
  const user = db.get("users").find((u) => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: "User thread target not found." });
  }
  const reply = {
    id: generateId("msg"),
    userId: user.id,
    userEmail: user.email,
    userName: `${user.firstName} ${user.lastName}`,
    senderRole: "admin",
    text: text.trim(),
    readByUser: false,
    readByAdmin: true,
    createdAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  db.update((data) => {
    data.support_messages.push(reply);
  });
  res.status(201).json({ message: reply });
});

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path2.dirname(__filename);
async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3e3;
  const distPath = path2.resolve(__dirname, "dist");
  const hasDist = fs2.existsSync(path2.join(distPath, "index.html"));
  const isProduction = process.env.NODE_ENV === "production" || hasDist;
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use("/api", apiRouter);
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "operational",
      brand: "HCLTechMF",
      environment: process.env.NODE_ENV || (hasDist ? "production" : "development"),
      timestamp: (/* @__PURE__ */ new Date()).toISOString()
    });
  });
  if (isProduction && hasDist) {
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path2.join(distPath, "index.html"));
    });
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({
      server: {
        middlewareMode: true,
        host: "0.0.0.0",
        port: Number(PORT) || 3e3,
        hmr: false,
        watch: null
      },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  app.listen(PORT, () => {
    console.log(`[HCLTechMF] Institutional Platform running on port ${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("[HCLTechMF] Fatal server error:", err);
  process.exit(1);
});
