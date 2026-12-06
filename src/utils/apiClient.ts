const API_BASE = '/api';

export function getToken(): string | null {
  try {
    return localStorage.getItem('hcltechmf_token');
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem('hcltechmf_token', token);
    } else {
      localStorage.removeItem('hcltechmf_token');
    }
  } catch (err) {
    console.error('Storage error:', err);
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal
    });

    const contentType = (res.headers.get('content-type') || '').toLowerCase();

    if (contentType.includes('text/html')) {
      throw new Error('Backend API is unreachable (server returned HTML instead of JSON). Please ensure the Node.js application is running on cPanel.');
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || `Request failed with status ${res.status}`);
    }

    return data as T;
  } catch (err: any) {
    if (err.name === 'AbortError') {
      throw new Error('Server response timed out. Please try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const api = {
  // Public
  getPublicInfo: () => request<any>('/public/info'),

  // Auth
  register: (body: any) => request<any>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: any) => request<any>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  logout: () => request<any>('/auth/logout', { method: 'POST' }),
  getMe: () => request<any>('/auth/me'),

  // User Dashboard
  getDashboard: () => request<any>('/user/dashboard'),
  updateProfile: (body: any) => request<any>('/user/profile', { method: 'PUT', body: JSON.stringify(body) }),
  changePassword: (body: any) => request<any>('/user/password', { method: 'POST', body: JSON.stringify(body) }),

  // Plans & Payment Methods
  getPlans: () => request<any>('/plans'),
  getPaymentMethods: () => request<any>('/payment-methods'),

  // Deposits & Investments
  submitDeposit: (body: any) => request<any>('/deposits', { method: 'POST', body: JSON.stringify(body) }),
  getDeposits: () => request<any>('/deposits'),
  getInvestments: () => request<any>('/investments'),
  syncAccruals: () => request<any>('/investments/accrue', { method: 'POST' }),

  // Withdrawals & Transactions
  submitWithdrawal: (body: any) => request<any>('/withdrawals', { method: 'POST', body: JSON.stringify(body) }),
  getWithdrawals: () => request<any>('/withdrawals'),
  getTransactions: () => request<any>('/transactions'),
  getReferrals: () => request<any>('/referrals'),

  // KYC
  submitKyc: (body: any) => request<any>('/kyc/submit', { method: 'POST', body: JSON.stringify(body) }),
  getKycStatus: () => request<any>('/kyc/status'),

  // Support Chat
  getChat: () => request<any>('/chat'),
  sendChatMessage: (text: string) => request<any>('/chat', { method: 'POST', body: JSON.stringify({ text }) }),

  // Admin
  admin: {
    getOverview: () => request<any>('/admin/overview'),
    getUsers: () => request<any>('/admin/users'),
    updateBalance: (id: string, body: any) => request<any>(`/admin/users/${id}/balance`, { method: 'PUT', body: JSON.stringify(body) }),
    updateStatus: (id: string, status: string) => request<any>(`/admin/users/${id}/status`, { method: 'PUT', body: JSON.stringify({ status }) }),
    getDeposits: () => request<any>('/admin/deposits'),
    approveDeposit: (id: string, adminNotes?: string) => request<any>(`/admin/deposits/${id}/approve`, { method: 'POST', body: JSON.stringify({ adminNotes }) }),
    rejectDeposit: (id: string, adminNotes?: string) => request<any>(`/admin/deposits/${id}/reject`, { method: 'POST', body: JSON.stringify({ adminNotes }) }),
    getWithdrawals: () => request<any>('/admin/withdrawals'),
    approveWithdrawal: (id: string, adminNotes?: string) => request<any>(`/admin/withdrawals/${id}/approve`, { method: 'POST', body: JSON.stringify({ adminNotes }) }),
    rejectWithdrawal: (id: string, adminNotes?: string) => request<any>(`/admin/withdrawals/${id}/reject`, { method: 'POST', body: JSON.stringify({ adminNotes }) }),
    getPlans: () => request<any>('/admin/plans'),
    createPlan: (body: any) => request<any>('/admin/plans', { method: 'POST', body: JSON.stringify(body) }),
    updatePlan: (id: string, body: any) => request<any>(`/admin/plans/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    togglePlanStatus: (id: string) => request<any>(`/admin/plans/${id}/status`, { method: 'PUT' }),
    getPaymentMethods: () => request<any>('/admin/payment-methods'),
    createPaymentMethod: (body: any) => request<any>('/admin/payment-methods', { method: 'POST', body: JSON.stringify(body) }),
    updatePaymentMethod: (id: string, body: any) => request<any>(`/admin/payment-methods/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
    togglePaymentMethodStatus: (id: string, isEnabled?: boolean) => request<any>(`/admin/payment-methods/${id}/status`, { method: 'PUT', body: JSON.stringify({ isEnabled }) }),
    getKyc: () => request<any>('/admin/kyc'),
    approveKyc: (id: string) => request<any>(`/admin/kyc/${id}/approve`, { method: 'POST' }),
    rejectKyc: (id: string, reason?: string) => request<any>(`/admin/kyc/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),
    reviewKyc: (userId: string, body: { status: string; rejectionReason?: string }) => body.status === 'approved' ? request<any>(`/admin/kyc/${userId}/approve`, { method: 'POST' }) : request<any>(`/admin/kyc/${userId}/reject`, { method: 'POST', body: JSON.stringify({ reason: body.rejectionReason }) }),
    getChatThreads: () => request<any>('/admin/chat'),
    getUserChat: (userId: string) => request<any>(`/admin/chat/${userId}`),
    sendUserChatMessage: (userId: string, text: string) => request<any>(`/admin/chat/${userId}`, { method: 'POST', body: JSON.stringify({ text }) }),
    sendAdminChat: (userId: string, text: string) => request<any>(`/admin/chat/${userId}`, { method: 'POST', body: JSON.stringify({ text }) }),
    getSettings: () => request<any>('/admin/settings'),
    updateSettings: (body: any) => request<any>('/admin/settings', { method: 'PUT', body: JSON.stringify(body) })
  }
};
