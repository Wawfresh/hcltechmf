import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mysql, { Pool, RowDataPacket } from 'mysql2/promise';

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  balance: number;
  referralCode: string;
  referredBy?: string;
  currency: string;
  kycStatus: 'unverified' | 'pending' | 'verified' | 'rejected';
  kycDetails?: {
    idType: string;
    idNumber: string;
    documentUrl: string;
    submittedAt: string;
    reviewedAt?: string;
    rejectionReason?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Plan {
  id: string;
  name: string;
  tagLine: string;
  minAmount: number;
  maxAmount: number;
  durationDays: number;
  dailyRoiPercent: number;
  totalRoiPercent: number;
  riskLevel: 'Conservative' | 'Moderate' | 'Aggressive' | 'Institutional';
  status: 'active' | 'inactive';
  description: string;
  features: string[];
  createdAt: string;
  updatedAt: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  code: string;
  type: 'crypto' | 'bank_wire' | 'online' | 'gateway';
  network: string;
  address: string;
  instructions: string;
  qrPayload?: string;
  minDeposit: number;
  maxDeposit: number;
  isEnabled: boolean;
  createdAt: string;
}

export interface Deposit {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  planId: string;
  planName: string;
  amount: number;
  paymentMethodId: string;
  paymentMethodName: string;
  transactionHash: string;
  proofNotes?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
  createdAt: string;
  approvedAt?: string;
  rejectedAt?: string;
}

export interface Investment {
  id: string;
  userId: string;
  planId: string;
  planName: string;
  depositId: string;
  principalAmount: number;
  dailyRoiPercent: number;
  totalDurationDays: number;
  daysElapsed: number;
  totalProfitEarned: number;
  status: 'active' | 'completed' | 'cancelled';
  startDate: string;
  endDate: string;
  lastAccrualDate: string;
  createdAt: string;
}

export interface Withdrawal {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  amount: number;
  payoutMethod?: string;
  payoutAddress?: string;
  method?: string;
  destinationAddress?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
  createdAt: string;
  processedAt?: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'deposit' | 'investment' | 'profit_dividend' | 'withdrawal' | 'referral_commission' | 'admin_adjustment';
  amount: number;
  balanceAfter: number;
  description: string;
  referenceId?: string;
  createdAt: string;
}

export interface Referral {
  id: string;
  referrerId: string;
  refereeId: string;
  refereeName: string;
  refereeEmail: string;
  commissionEarned: number;
  createdAt: string;
}

export interface SupportMessage {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  senderRole: 'user' | 'admin';
  text: string;
  isRead?: boolean;
  readByUser?: boolean;
  readByAdmin?: boolean;
  createdAt: string;
}

export interface Session {
  token: string;
  userId: string;
  expiresAt: string;
}

export interface SystemSettings {
  videoTitle: string;
  videoSubtitle: string;
  videoUrl: string;
  videoEmbedUrl: string;
  companyName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  referralCommissionPercent: number;
  minWithdrawalAmount: number;
  announcementText: string;
  announcementActive: boolean;
}

export interface DatabaseSchema {
  users: User[];
  plans: Plan[];
  payment_methods: PaymentMethod[];
  deposits: Deposit[];
  investments: Investment[];
  withdrawals: Withdrawal[];
  transactions: Transaction[];
  referrals: Referral[];
  support_messages: SupportMessage[];
  sessions: Session[];
  settings: SystemSettings;
}

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DB_DIR, 'hcltechmf.db.json');

export function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
}

export function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

class Database {
  private data: DatabaseSchema;
  private pool: Pool | null = null;
  private mysqlActive = false;
  private initialized = false;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor() {
    this.data = this.loadLocalFile(false);
  }

  public isMysqlActive(): boolean {
    return this.mysqlActive;
  }

  public getStorageMode(): 'mysql' | 'local_file' {
    return this.mysqlActive ? 'mysql' : 'local_file';
  }

  private defaultData(): DatabaseSchema {
    const adminSalt = generateSalt();
    const adminHash = hashPassword('Admin@HCLTechMF2026!', adminSalt);

    const investorSalt = generateSalt();
    const investorHash = hashPassword('Investor2026!', investorSalt);

    return {
      users: [
        {
          id: 'user_admin_primary',
          email: 'admin@hcltechmf.com',
          passwordHash: adminHash,
          salt: adminSalt,
          firstName: 'Principal',
          lastName: 'Administrator',
          phone: '+1 (800) 555-HCLT',
          role: 'admin',
          status: 'active',
          balance: 0,
          referralCode: 'HCLTADMIN',
          currency: 'USD',
          kycStatus: 'verified',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'user_investor_demo',
          email: 'investor@hcltechmf.com',
          passwordHash: investorHash,
          salt: investorSalt,
          firstName: 'Institutional',
          lastName: 'Investor',
          phone: '+1 (555) 234-5678',
          role: 'user',
          status: 'active',
          balance: 5000,
          referralCode: 'HCLTDEMO',
          currency: 'USD',
          kycStatus: 'verified',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ],
      plans: [
        {
          id: 'plan_prime_yield',
          name: 'HCL Prime Capital Growth',
          tagLine: 'Fixed Income & Blue-Chip Corporate Equities',
          minAmount: 500,
          maxAmount: 4999,
          durationDays: 14,
          dailyRoiPercent: 1.25,
          totalRoiPercent: 17.5,
          riskLevel: 'Conservative',
          status: 'active',
          description: 'Designed for stability-oriented capital growth through diversified Tier-1 commercial debt and blue-chip equity reserves.',
          features: [
            'Daily dividend accrual',
            'Full principal return at maturity',
            'Automated portfolio rebalancing',
            '24/7 dedicated wealth manager access'
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'plan_dynamic_quantum',
          name: 'HCL Quantum Horizon Fund',
          tagLine: 'Quantitative Algorithmic Arbitrage & Tech Equities',
          minAmount: 5000,
          maxAmount: 24999,
          durationDays: 30,
          dailyRoiPercent: 2.10,
          totalRoiPercent: 63.0,
          riskLevel: 'Moderate',
          status: 'active',
          description: 'Harnesses high-frequency quantitative arbitrage, global semiconductor equities, and cross-market synthetic yield strategies.',
          features: [
            'Compounded daily performance index',
            'Weekly liquidity reports',
            'Principal capital guaranteed hedge',
            'Priority support clearance'
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        {
          id: 'plan_institutional_sovereign',
          name: 'HCL Sovereign Institutional Alpha',
          tagLine: 'Multi-Asset Strategic Treasury & Global Hedge',
          minAmount: 25000,
          maxAmount: 1000000,
          durationDays: 60,
          dailyRoiPercent: 3.20,
          totalRoiPercent: 192.0,
          riskLevel: 'Institutional',
          status: 'active',
          description: 'Custom sovereign treasury allocation combining sovereign debt, high-yield credit, and automated multi-asset dividend capture.',
          features: [
            'Custom risk tranche allocation',
            'Dedicated CIO advisory support',
            'Instant OTC liquidity redemption',
            'Audited quarterly reserve certificate'
          ],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }
      ],
      payment_methods: [
        {
          id: 'pm_usdt_trc20',
          name: 'Manual Crypto USDT (TRC20)',
          code: 'MANUAL_USDT_TRC20',
          type: 'crypto',
          network: 'TRON TRC20',
          address: 'TYkC68M2qV9rPqWjUe3u9YpX8sVwG1L3Z9',
          instructions: 'Send exact USDT amount via TRON TRC20 network. Double check network to avoid loss of funds. Input transaction hash/TXID after sending.',
          minDeposit: 100,
          maxDeposit: 500000,
          isEnabled: true,
          createdAt: new Date().toISOString()
        },
        {
          id: 'pm_bitcoin',
          name: 'Manual Bitcoin (BTC)',
          code: 'MANUAL_BTC',
          type: 'crypto',
          network: 'Bitcoin Core',
          address: 'bc1q9v8w0y5u7x4z2a3b1c6d8e0f2g4h6j8k0l2m',
          instructions: 'Send BTC directly to the designated institutional treasury address. Confirm 3 block confirmations before submitting your transaction ID.',
          minDeposit: 500,
          maxDeposit: 1000000,
          isEnabled: true,
          createdAt: new Date().toISOString()
        },
        {
          id: 'pm_bank_wire',
          name: 'Institutional Bank Wire Transfer',
          code: 'BANK_WIRE',
          type: 'bank_wire',
          network: 'SWIFT / Fedwire',
          address: 'IBAN: GB82 HCLT 4005 1290 8734 11\nBIC/SWIFT: HCLTGB2L\nBank Name: HCLTech Capital Trust Bank London',
          instructions: 'Initiate SWIFT or Wire transfer using your user account ID as the payment reference. Upload wire receipt reference for approval.',
          minDeposit: 5000,
          maxDeposit: 5000000,
          isEnabled: true,
          createdAt: new Date().toISOString()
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
        videoTitle: 'HCLTechMF Institutional Annual Asset Outlook & Strategic Performance',
        videoSubtitle: 'Watch our Chief Investment Officer review our sovereign yield architecture, risk modeling framework, and audited mutual funds execution.',
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        videoEmbedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0&rel=0',
        companyName: 'HCLTechMF Capital Management Ltd.',
        companyEmail: 'advisory@hcltechmf.com',
        companyPhone: '+1 (800) 555-HCLT',
        companyAddress: 'Level 42, One Canada Square, Financial District, London E14 5AA',
        referralCommissionPercent: 5.0,
        minWithdrawalAmount: 50,
        announcementText: 'Q4 Capital Allocation Strategy active: All mutual fund portfolios audited by Tier-1 independent custodians.',
        announcementActive: true
      }
    };
  }

  private loadLocalFile(writeIfMissing: boolean): DatabaseSchema {
    try {
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        const defaults = this.defaultData();

        return {
          users: Array.isArray(parsed.users) ? parsed.users : defaults.users,
          plans: Array.isArray(parsed.plans) ? parsed.plans : defaults.plans,
          payment_methods: Array.isArray(parsed.payment_methods) ? parsed.payment_methods : defaults.payment_methods,
          deposits: Array.isArray(parsed.deposits) ? parsed.deposits : [],
          investments: Array.isArray(parsed.investments) ? parsed.investments : [],
          withdrawals: Array.isArray(parsed.withdrawals) ? parsed.withdrawals : [],
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
          referrals: Array.isArray(parsed.referrals) ? parsed.referrals : [],
          support_messages: Array.isArray(parsed.support_messages) ? parsed.support_messages : [],
          sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
          settings: { ...defaults.settings, ...(parsed.settings || {}) }
        };
      }
    } catch (err) {
      console.error('[DB] Error reading local file:', err);
    }

    const fresh = this.defaultData();
    if (writeIfMissing) {
      this.saveLocalFile(fresh);
    }
    return fresh;
  }

  private saveLocalFile(data: DatabaseSchema) {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }
      const tempPath = `${DB_FILE}.${Date.now()}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (err) {
      console.error('[DB] Error saving local file:', err);
    }
  }

  public async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    const host = process.env.MYSQL_HOST?.trim();
    const user = process.env.MYSQL_USER?.trim();
    const password = process.env.MYSQL_PASSWORD ?? '';
    const database = process.env.MYSQL_DATABASE?.trim();
    const port = Number(process.env.MYSQL_PORT || 3306);

    if (!host || !user || !database) {
      console.log('[DB] MySQL environment variables not set — using local file storage.');
      this.data = this.loadLocalFile(true);
      return;
    }

    try {
      this.pool = mysql.createPool({
        host,
        port: Number.isNaN(port) ? 3306 : port,
        user,
        password,
        database,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        charset: 'utf8mb4'
      });

      // Verify connectivity
      await this.pool.query('SELECT 1');
      await this.ensureMysqlTables();
      await this.loadFromMysql();
      this.mysqlActive = true;
      console.log(`[DB] Connected to MySQL database "${database}" on ${host}:${port}.`);
    } catch (err) {
      console.error('[DB] Failed to initialize MySQL connection, falling back to local file storage:', err);
      this.mysqlActive = false;
      if (this.pool) {
        await this.pool.end().catch(() => {});
        this.pool = null;
      }
      this.data = this.loadLocalFile(true);
    }
  }

  private async ensureMysqlTables(): Promise<void> {
    if (!this.pool) return;

    const statements = [
      `CREATE TABLE IF NOT EXISTS hcltechmf_meta (
        meta_key VARCHAR(64) PRIMARY KEY,
        meta_value TEXT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_users (
        id VARCHAR(128) PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        first_name VARCHAR(128) DEFAULT '',
        last_name VARCHAR(128) DEFAULT '',
        role VARCHAR(32) DEFAULT 'user',
        status VARCHAR(32) DEFAULT 'active',
        balance DECIMAL(18,2) DEFAULT 0,
        kyc_status VARCHAR(32) DEFAULT 'unverified',
        data LONGTEXT NOT NULL,
        INDEX idx_hcl_users_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_plans (
        id VARCHAR(128) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        status VARCHAR(32) DEFAULT 'active',
        min_amount DECIMAL(18,2) DEFAULT 0,
        max_amount DECIMAL(18,2) DEFAULT 0,
        daily_roi_percent DECIMAL(8,4) DEFAULT 0,
        duration_days INT DEFAULT 14,
        sort_order INT DEFAULT 0,
        data LONGTEXT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_payment_methods (
        id VARCHAR(128) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        network VARCHAR(128) DEFAULT '',
        address TEXT,
        is_enabled TINYINT(1) DEFAULT 1,
        sort_order INT DEFAULT 0,
        data LONGTEXT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_deposits (
        id VARCHAR(128) PRIMARY KEY,
        user_id VARCHAR(128) NOT NULL,
        amount DECIMAL(18,2) DEFAULT 0,
        status VARCHAR(32) DEFAULT 'pending',
        created_at VARCHAR(64) DEFAULT '',
        sort_order INT DEFAULT 0,
        data LONGTEXT NOT NULL,
        INDEX idx_hcl_deposits_user (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_investments (
        id VARCHAR(128) PRIMARY KEY,
        user_id VARCHAR(128) NOT NULL,
        plan_id VARCHAR(128) DEFAULT '',
        principal_amount DECIMAL(18,2) DEFAULT 0,
        total_profit_earned DECIMAL(18,2) DEFAULT 0,
        status VARCHAR(32) DEFAULT 'active',
        sort_order INT DEFAULT 0,
        data LONGTEXT NOT NULL,
        INDEX idx_hcl_investments_user (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_withdrawals (
        id VARCHAR(128) PRIMARY KEY,
        user_id VARCHAR(128) NOT NULL,
        amount DECIMAL(18,2) DEFAULT 0,
        status VARCHAR(32) DEFAULT 'pending',
        created_at VARCHAR(64) DEFAULT '',
        sort_order INT DEFAULT 0,
        data LONGTEXT NOT NULL,
        INDEX idx_hcl_withdrawals_user (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_transactions (
        id VARCHAR(128) PRIMARY KEY,
        user_id VARCHAR(128) NOT NULL,
        type VARCHAR(64) DEFAULT '',
        amount DECIMAL(18,2) DEFAULT 0,
        balance_after DECIMAL(18,2) DEFAULT 0,
        created_at VARCHAR(64) DEFAULT '',
        sort_order INT DEFAULT 0,
        data LONGTEXT NOT NULL,
        INDEX idx_hcl_txns_user (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_referrals (
        id VARCHAR(128) PRIMARY KEY,
        referrer_id VARCHAR(128) NOT NULL,
        referee_id VARCHAR(128) NOT NULL,
        commission_earned DECIMAL(18,2) DEFAULT 0,
        sort_order INT DEFAULT 0,
        data LONGTEXT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_support_messages (
        id VARCHAR(128) PRIMARY KEY,
        user_id VARCHAR(128) NOT NULL,
        sender_role VARCHAR(32) DEFAULT 'user',
        created_at VARCHAR(64) DEFAULT '',
        sort_order INT DEFAULT 0,
        data LONGTEXT NOT NULL,
        INDEX idx_hcl_chat_user (user_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_sessions (
        token VARCHAR(128) PRIMARY KEY,
        user_id VARCHAR(128) NOT NULL,
        expires_at VARCHAR(64) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

      `CREATE TABLE IF NOT EXISTS hcltechmf_settings (
        id VARCHAR(64) PRIMARY KEY,
        data LONGTEXT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    ];

    for (const sql of statements) {
      await this.pool.query(sql);
    }
  }

  private async loadFromMysql(): Promise<void> {
    if (!this.pool) return;

    const [metaRows] = await this.pool.query<RowDataPacket[]>(
      'SELECT meta_value FROM hcltechmf_meta WHERE meta_key = ?',
      ['seeded']
    );
    const [userCountRows] = await this.pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM hcltechmf_users'
    );

    const isSeeded = metaRows.length > 0 && metaRows[0].meta_value === '1';
    const hasUsers = Number(userCountRows[0]?.cnt || 0) > 0;

    if (!isSeeded && !hasUsers) {
      // First-time MySQL setup: migrate local JSON file if present, otherwise seed defaults once
      const initialData = fs.existsSync(DB_FILE)
        ? this.loadLocalFile(false)
        : this.defaultData();
      this.data = initialData;
      await this.persistAllToMysql(initialData);
      await this.pool.query(
        'INSERT INTO hcltechmf_meta (meta_key, meta_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)',
        ['seeded', '1']
      );
      console.log('[DB] Initialized MySQL tables with initial platform records.');
      return;
    }

    const parseJsonRows = <T>(rows: RowDataPacket[]): T[] => {
      const result: T[] = [];
      for (const row of rows) {
        try {
          result.push(JSON.parse(row.data) as T);
        } catch {}
      }
      return result;
    };

    const [
      [usersRows],
      [plansRows],
      [pmRows],
      [depositsRows],
      [investmentsRows],
      [withdrawalsRows],
      [transactionsRows],
      [referralsRows],
      [messagesRows],
      [sessionsRows],
      [settingsRows]
    ] = await Promise.all([
      this.pool.query<RowDataPacket[]>('SELECT data FROM hcltechmf_users'),
      this.pool.query<RowDataPacket[]>('SELECT data FROM hcltechmf_plans ORDER BY sort_order ASC'),
      this.pool.query<RowDataPacket[]>('SELECT data FROM hcltechmf_payment_methods ORDER BY sort_order ASC'),
      this.pool.query<RowDataPacket[]>('SELECT data FROM hcltechmf_deposits ORDER BY sort_order ASC'),
      this.pool.query<RowDataPacket[]>('SELECT data FROM hcltechmf_investments ORDER BY sort_order ASC'),
      this.pool.query<RowDataPacket[]>('SELECT data FROM hcltechmf_withdrawals ORDER BY sort_order ASC'),
      this.pool.query<RowDataPacket[]>('SELECT data FROM hcltechmf_transactions ORDER BY sort_order ASC'),
      this.pool.query<RowDataPacket[]>('SELECT data FROM hcltechmf_referrals ORDER BY sort_order ASC'),
      this.pool.query<RowDataPacket[]>('SELECT data FROM hcltechmf_support_messages ORDER BY sort_order ASC'),
      this.pool.query<RowDataPacket[]>('SELECT token, user_id, expires_at FROM hcltechmf_sessions'),
      this.pool.query<RowDataPacket[]>('SELECT data FROM hcltechmf_settings WHERE id = ?', ['primary'])
    ]);

    const defaults = this.defaultData();
    let settings = defaults.settings;
    if (settingsRows.length > 0) {
      try {
        settings = { ...defaults.settings, ...JSON.parse(settingsRows[0].data) };
      } catch {}
    }

    this.data = {
      users: parseJsonRows<User>(usersRows),
      plans: parseJsonRows<Plan>(plansRows),
      payment_methods: parseJsonRows<PaymentMethod>(pmRows),
      deposits: parseJsonRows<Deposit>(depositsRows),
      investments: parseJsonRows<Investment>(investmentsRows),
      withdrawals: parseJsonRows<Withdrawal>(withdrawalsRows),
      transactions: parseJsonRows<Transaction>(transactionsRows),
      referrals: parseJsonRows<Referral>(referralsRows),
      support_messages: parseJsonRows<SupportMessage>(messagesRows),
      sessions: sessionsRows.map(r => ({
        token: String(r.token),
        userId: String(r.user_id),
        expiresAt: String(r.expires_at)
      })),
      settings
    };

    if (!isSeeded) {
      await this.pool.query(
        'INSERT INTO hcltechmf_meta (meta_key, meta_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE meta_value = VALUES(meta_value)',
        ['seeded', '1']
      );
    }
  }

  private async persistAllToMysql(snapshot: DatabaseSchema): Promise<void> {
    if (!this.pool) return;

    const conn = await this.pool.getConnection();
    try {
      await conn.beginTransaction();

      // 1. Users
      for (const u of snapshot.users) {
        await conn.query(
          `INSERT INTO hcltechmf_users (id, email, first_name, last_name, role, status, balance, kyc_status, data)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             email = VALUES(email),
             first_name = VALUES(first_name),
             last_name = VALUES(last_name),
             role = VALUES(role),
             status = VALUES(status),
             balance = VALUES(balance),
             kyc_status = VALUES(kyc_status),
             data = VALUES(data)`,
          [u.id, u.email, u.firstName || '', u.lastName || '', u.role || 'user', u.status || 'active', Number(u.balance || 0), u.kycStatus || 'unverified', JSON.stringify(u)]
        );
      }
      if (snapshot.users.length === 0) {
        await conn.query('DELETE FROM hcltechmf_users');
      } else {
        const placeholders = snapshot.users.map(() => '?').join(',');
        await conn.query(`DELETE FROM hcltechmf_users WHERE id NOT IN (${placeholders})`, snapshot.users.map(u => u.id));
      }

      // 2. Plans
      for (let i = 0; i < snapshot.plans.length; i++) {
        const p = snapshot.plans[i];
        await conn.query(
          `INSERT INTO hcltechmf_plans (id, name, status, min_amount, max_amount, daily_roi_percent, duration_days, sort_order, data)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             name = VALUES(name),
             status = VALUES(status),
             min_amount = VALUES(min_amount),
             max_amount = VALUES(max_amount),
             daily_roi_percent = VALUES(daily_roi_percent),
             duration_days = VALUES(duration_days),
             sort_order = VALUES(sort_order),
             data = VALUES(data)`,
          [p.id, p.name, p.status || 'active', Number(p.minAmount || 0), Number(p.maxAmount || 0), Number(p.dailyRoiPercent || 0), Number(p.durationDays || 14), i, JSON.stringify(p)]
        );
      }
      if (snapshot.plans.length === 0) {
        await conn.query('DELETE FROM hcltechmf_plans');
      } else {
        const placeholders = snapshot.plans.map(() => '?').join(',');
        await conn.query(`DELETE FROM hcltechmf_plans WHERE id NOT IN (${placeholders})`, snapshot.plans.map(p => p.id));
      }

      // 3. Payment Methods
      for (let i = 0; i < snapshot.payment_methods.length; i++) {
        const pm = snapshot.payment_methods[i];
        await conn.query(
          `INSERT INTO hcltechmf_payment_methods (id, name, network, address, is_enabled, sort_order, data)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             name = VALUES(name),
             network = VALUES(network),
             address = VALUES(address),
             is_enabled = VALUES(is_enabled),
             sort_order = VALUES(sort_order),
             data = VALUES(data)`,
          [pm.id, pm.name, pm.network || '', pm.address || '', pm.isEnabled ? 1 : 0, i, JSON.stringify(pm)]
        );
      }
      if (snapshot.payment_methods.length === 0) {
        await conn.query('DELETE FROM hcltechmf_payment_methods');
      } else {
        const placeholders = snapshot.payment_methods.map(() => '?').join(',');
        await conn.query(`DELETE FROM hcltechmf_payment_methods WHERE id NOT IN (${placeholders})`, snapshot.payment_methods.map(pm => pm.id));
      }

      // 4. Deposits
      for (let i = 0; i < snapshot.deposits.length; i++) {
        const d = snapshot.deposits[i];
        await conn.query(
          `INSERT INTO hcltechmf_deposits (id, user_id, amount, status, created_at, sort_order, data)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             user_id = VALUES(user_id),
             amount = VALUES(amount),
             status = VALUES(status),
             created_at = VALUES(created_at),
             sort_order = VALUES(sort_order),
             data = VALUES(data)`,
          [d.id, d.userId, Number(d.amount || 0), d.status || 'pending', d.createdAt || '', i, JSON.stringify(d)]
        );
      }
      if (snapshot.deposits.length === 0) {
        await conn.query('DELETE FROM hcltechmf_deposits');
      } else {
        const placeholders = snapshot.deposits.map(() => '?').join(',');
        await conn.query(`DELETE FROM hcltechmf_deposits WHERE id NOT IN (${placeholders})`, snapshot.deposits.map(d => d.id));
      }

      // 5. Investments
      for (let i = 0; i < snapshot.investments.length; i++) {
        const inv = snapshot.investments[i];
        await conn.query(
          `INSERT INTO hcltechmf_investments (id, user_id, plan_id, principal_amount, total_profit_earned, status, sort_order, data)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             user_id = VALUES(user_id),
             plan_id = VALUES(plan_id),
             principal_amount = VALUES(principal_amount),
             total_profit_earned = VALUES(total_profit_earned),
             status = VALUES(status),
             sort_order = VALUES(sort_order),
             data = VALUES(data)`,
          [inv.id, inv.userId, inv.planId || '', Number(inv.principalAmount || 0), Number(inv.totalProfitEarned || 0), inv.status || 'active', i, JSON.stringify(inv)]
        );
      }
      if (snapshot.investments.length === 0) {
        await conn.query('DELETE FROM hcltechmf_investments');
      } else {
        const placeholders = snapshot.investments.map(() => '?').join(',');
        await conn.query(`DELETE FROM hcltechmf_investments WHERE id NOT IN (${placeholders})`, snapshot.investments.map(inv => inv.id));
      }

      // 6. Withdrawals
      for (let i = 0; i < snapshot.withdrawals.length; i++) {
        const w = snapshot.withdrawals[i];
        await conn.query(
          `INSERT INTO hcltechmf_withdrawals (id, user_id, amount, status, created_at, sort_order, data)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             user_id = VALUES(user_id),
             amount = VALUES(amount),
             status = VALUES(status),
             created_at = VALUES(created_at),
             sort_order = VALUES(sort_order),
             data = VALUES(data)`,
          [w.id, w.userId, Number(w.amount || 0), w.status || 'pending', w.createdAt || '', i, JSON.stringify(w)]
        );
      }
      if (snapshot.withdrawals.length === 0) {
        await conn.query('DELETE FROM hcltechmf_withdrawals');
      } else {
        const placeholders = snapshot.withdrawals.map(() => '?').join(',');
        await conn.query(`DELETE FROM hcltechmf_withdrawals WHERE id NOT IN (${placeholders})`, snapshot.withdrawals.map(w => w.id));
      }

      // 7. Transactions
      for (let i = 0; i < snapshot.transactions.length; i++) {
        const t = snapshot.transactions[i];
        await conn.query(
          `INSERT INTO hcltechmf_transactions (id, user_id, type, amount, balance_after, created_at, sort_order, data)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             user_id = VALUES(user_id),
             type = VALUES(type),
             amount = VALUES(amount),
             balance_after = VALUES(balance_after),
             created_at = VALUES(created_at),
             sort_order = VALUES(sort_order),
             data = VALUES(data)`,
          [t.id, t.userId, t.type || '', Number(t.amount || 0), Number(t.balanceAfter || 0), t.createdAt || '', i, JSON.stringify(t)]
        );
      }
      if (snapshot.transactions.length === 0) {
        await conn.query('DELETE FROM hcltechmf_transactions');
      } else {
        const placeholders = snapshot.transactions.map(() => '?').join(',');
        await conn.query(`DELETE FROM hcltechmf_transactions WHERE id NOT IN (${placeholders})`, snapshot.transactions.map(t => t.id));
      }

      // 8. Referrals
      for (let i = 0; i < snapshot.referrals.length; i++) {
        const r = snapshot.referrals[i];
        await conn.query(
          `INSERT INTO hcltechmf_referrals (id, referrer_id, referee_id, commission_earned, sort_order, data)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             referrer_id = VALUES(referrer_id),
             referee_id = VALUES(referee_id),
             commission_earned = VALUES(commission_earned),
             sort_order = VALUES(sort_order),
             data = VALUES(data)`,
          [r.id, r.referrerId, r.refereeId, Number(r.commissionEarned || 0), i, JSON.stringify(r)]
        );
      }
      if (snapshot.referrals.length === 0) {
        await conn.query('DELETE FROM hcltechmf_referrals');
      } else {
        const placeholders = snapshot.referrals.map(() => '?').join(',');
        await conn.query(`DELETE FROM hcltechmf_referrals WHERE id NOT IN (${placeholders})`, snapshot.referrals.map(r => r.id));
      }

      // 9. Support Messages
      for (let i = 0; i < snapshot.support_messages.length; i++) {
        const m = snapshot.support_messages[i];
        await conn.query(
          `INSERT INTO hcltechmf_support_messages (id, user_id, sender_role, created_at, sort_order, data)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             user_id = VALUES(user_id),
             sender_role = VALUES(sender_role),
             created_at = VALUES(created_at),
             sort_order = VALUES(sort_order),
             data = VALUES(data)`,
          [m.id, m.userId, m.senderRole || 'user', m.createdAt || '', i, JSON.stringify(m)]
        );
      }
      if (snapshot.support_messages.length === 0) {
        await conn.query('DELETE FROM hcltechmf_support_messages');
      } else {
        const placeholders = snapshot.support_messages.map(() => '?').join(',');
        await conn.query(`DELETE FROM hcltechmf_support_messages WHERE id NOT IN (${placeholders})`, snapshot.support_messages.map(m => m.id));
      }

      // 10. Sessions
      for (const s of snapshot.sessions) {
        await conn.query(
          `INSERT INTO hcltechmf_sessions (token, user_id, expires_at)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE
             user_id = VALUES(user_id),
             expires_at = VALUES(expires_at)`,
          [s.token, s.userId, s.expiresAt]
        );
      }
      if (snapshot.sessions.length === 0) {
        await conn.query('DELETE FROM hcltechmf_sessions');
      } else {
        const placeholders = snapshot.sessions.map(() => '?').join(',');
        await conn.query(`DELETE FROM hcltechmf_sessions WHERE token NOT IN (${placeholders})`, snapshot.sessions.map(s => s.token));
      }

      // 11. Settings
      await conn.query(
        `INSERT INTO hcltechmf_settings (id, data)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE data = VALUES(data)`,
        ['primary', JSON.stringify(snapshot.settings)]
      );

      await conn.commit();
    } catch (err) {
      await conn.rollback().catch(() => {});
      console.error('[DB] MySQL transaction error:', err);
    } finally {
      conn.release();
    }
  }

  private schedulePersist() {
    const snapshot: DatabaseSchema = JSON.parse(JSON.stringify(this.data));
    if (this.mysqlActive && this.pool) {
      this.writeQueue = this.writeQueue
        .then(() => this.persistAllToMysql(snapshot))
        .catch((err) => {
          console.error('[DB] Queued MySQL persist error:', err);
        });
    } else {
      this.saveLocalFile(snapshot);
    }
  }

  public get<K extends keyof DatabaseSchema>(key: K): DatabaseSchema[K] {
    return this.data[key];
  }

  public set<K extends keyof DatabaseSchema>(key: K, value: DatabaseSchema[K]) {
    this.data[key] = value;
    this.schedulePersist();
  }

  public update(updater: (db: DatabaseSchema) => void) {
    updater(this.data);
    this.schedulePersist();
  }

  public hashUserPassword(password: string, salt: string) {
    return hashPassword(password, salt);
  }

  public makeSalt() {
    return generateSalt();
  }
}

export const db = new Database();
