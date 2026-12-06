import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { db, User } from './db.js';

export interface AuthenticatedRequest extends Request {
  user?: User;
}

export function createSessionToken(userId: string): string {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(); // 30 days

  db.update((data) => {
    // Keep max 100 active sessions
    if (data.sessions.length > 100) {
      data.sessions = data.sessions.filter(s => new Date(s.expiresAt) > new Date());
    }
    data.sessions.push({
      token: rawToken,
      userId,
      expiresAt
    });
  });

  return rawToken;
}

export function verifySessionToken(token: string): User | null {
  if (!token) return null;
  const sessions = db.get('sessions');
  const now = new Date();
  const session = sessions.find(s => s.token === token && new Date(s.expiresAt) > now);
  if (!session) return null;

  const users = db.get('users');
  const user = users.find(u => u.id === session.userId);
  if (!user || user.status === 'suspended') return null;

  return user;
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token = '';

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.substring(7);
  } else if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }

  req.user = user;
  next();
}

export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied: Institutional Administrator privileges required.' });
    }
    next();
  });
}

/**
 * Authoritative financial calculation engine:
 * Evaluates active investments, calculates daily ROI accrual based on elapsed days,
 * credits profit to user balance, updates investment daysElapsed and totalProfitEarned,
 * and if duration completes, marks as 'completed' and returns initial principal to user balance.
 */
export function runInvestmentAccrualEngine(): number {
  let processedCount = 0;
  const now = new Date();

  db.update((data) => {
    for (const inv of data.investments) {
      if (inv.status !== 'active') continue;

      const lastAccrual = new Date(inv.lastAccrualDate || inv.startDate);
      const diffMs = now.getTime() - lastAccrual.getTime();
      const diffHours = diffMs / (1000 * 60 * 60);

      // We accrue in increments (every 6 hours or 24 hours). For smooth realistic testing,
      // let's compute daily prorated yield: (principal * dailyRoi / 100) * (diffHours / 24)
      // If at least 1 hour has elapsed since last accrual:
      if (diffHours >= 1) {
        const daysPortion = diffHours / 24;
        const profitChunk = Number(((inv.principalAmount * (inv.dailyRoiPercent / 100)) * daysPortion).toFixed(2));

        if (profitChunk > 0) {
          inv.totalProfitEarned = Number((inv.totalProfitEarned + profitChunk).toFixed(2));
          inv.daysElapsed = Number((inv.daysElapsed + daysPortion).toFixed(2));
          inv.lastAccrualDate = now.toISOString();

          // Credit user balance
          const user = data.users.find(u => u.id === inv.userId);
          if (user) {
            user.balance = Number((user.balance + profitChunk).toFixed(2));
            user.updatedAt = now.toISOString();

            // Record transaction
            data.transactions.unshift({
              id: `txn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
              userId: user.id,
              type: 'profit_dividend',
              amount: profitChunk,
              balanceAfter: user.balance,
              description: `Dividend Accrual: ${inv.planName} (${inv.dailyRoiPercent}% daily rate)`,
              referenceId: inv.id,
              createdAt: now.toISOString()
            });
          }

          // Check maturity
          if (inv.daysElapsed >= inv.totalDurationDays) {
            inv.status = 'completed';
            // Return principal back to user's available balance upon fund maturity!
            if (user) {
              user.balance = Number((user.balance + inv.principalAmount).toFixed(2));
              data.transactions.unshift({
                id: `txn_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                userId: user.id,
                type: 'profit_dividend',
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
