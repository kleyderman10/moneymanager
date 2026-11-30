import api from './client'
import { getDeviceId, getTrustToken } from '@/utils/device'
import { getClientPlatform, APP_VERSION } from '@/utils/clientInfo'
import { getActiveProfile } from '@/utils/activeProfile'

// Flows that verify an email code on this device send its id, so the server can remember
// it as trusted and stop asking for the two-step verification code on later logins.
const withDevice = (data = {}) => ({ ...data, deviceId: getDeviceId() })

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  verifyEmail: (data) => api.post('/auth/verify-email', withDevice(data)),
  resendVerification: (data) => api.post('/auth/resend-verification', data),
  login: (data) => api.post('/auth/login', { ...withDevice(data), deviceToken: getTrustToken() }),
  verifyTwoFactor: (data) => api.post('/auth/2fa/verify', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', withDevice(data)),
  biometricLogin: (data) => api.post('/auth/biometric/login', data),
  biometricEnroll: (data) => api.post('/auth/biometric/enroll', withDevice(data)),
  biometricRemove: (deviceId) => api.delete(`/auth/biometric/${deviceId}`),
  refreshToken: (data) => api.post('/auth/refresh-token', data),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
  exportData: () => api.get('/auth/me/export', { responseType: 'blob' }),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  acceptAIConsent: () => api.put('/auth/ai-consent'),
  revokeAIConsent: () => api.delete('/auth/ai-consent'),
  completeTour: (id) => api.put(`/auth/tours/${id}`),
  resetTours: () => api.delete('/auth/tours'),
  listSessions: () => api.get('/auth/sessions'),
  revokeSession: (id) => api.delete(`/auth/sessions/${id}`),
  revokeOtherSessions: () => api.post('/auth/sessions/revoke-others'),
  deleteAccount: (data) => api.post('/auth/delete-account', data),
  requestPasswordChange: (data) => api.post('/auth/change-password/send-code', data),
  changePassword: (data) => api.put('/auth/change-password', withDevice(data)),
  requestTwoFactorSetup: () => api.post('/auth/2fa/setup/send'),
  confirmTwoFactorSetup: (data) => api.post('/auth/2fa/setup/verify', withDevice(data)),
  requestTwoFactorDisable: (data) => api.post('/auth/2fa/disable/send', data),
  disableTwoFactor: (data) => api.post('/auth/2fa/disable', data),
}

export const webauthnAPI = {
  registerOptions: (data) => api.post('/auth/webauthn/register-options', data),
  registerVerify: (data) => api.post('/auth/webauthn/register-verify', data),
  loginOptions: (credentialId) => api.post('/auth/webauthn/login-options', { credentialId }),
  loginVerify: (data) => api.post('/auth/webauthn/login-verify', data),
  status: () => api.get('/auth/webauthn/status'),
  removeCredential: (id) => api.delete(`/auth/webauthn/credentials/${id}`),
  removeAll: () => api.delete('/auth/webauthn/credentials'),
}

export const categoriesAPI = {
  getAll: (params) => api.get('/categories', { params }),
  getById: (id) => api.get(`/categories/${id}`),
  getSubcategories: (id) => api.get(`/categories/${id}/subcategories`),
  create: (data) => api.post('/categories', data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  delete: (id) => api.delete(`/categories/${id}`),
}

export const registersAPI = {
  getAll: (params) => api.get('/registers', { params }),
  getById: (id) => api.get(`/registers/${id}`),
  create: (data) => api.post('/registers', data),
  update: (id, data) => api.put(`/registers/${id}`, data),
  delete: (id) => api.delete(`/registers/${id}`),
  bulkDelete: (ids) => api.post('/registers/bulk-delete', { ids }),
  exportCSV: (params) => api.get('/registers/export', { params, responseType: 'blob' }),
  getTags: () => api.get('/registers/tags'),
  // Bank notification/SMS text → proposed transaction (no AI, nothing is saved).
  parseText: (text) => api.post('/registers/parse-text', { text }),
}

export const summaryAPI = {
  get: (params) => api.get('/summary', { params }),
}

export const dashboardAPI = {
  get: (params) => api.get('/dashboard', { params }),
}

export const simulationsAPI = {
  capacity: (params) => api.get('/simulations/capacity', { params }),
  cardViability: (params) => api.get('/simulations/card-viability', { params }),
  loan: (data) => api.post('/simulations/loan', data),
  cdt: (data) => api.post('/simulations/cdt', data),
  savings: (data) => api.post('/simulations/savings', data),
}

export const creditsAPI = {
  getAll: () => api.get('/credits'),
  getById: (id) => api.get(`/credits/${id}`),
  create: (data) => api.post('/credits', data),
  update: (id, data) => api.put(`/credits/${id}`, data),
  addPayment: (id, data) => api.post(`/credits/${id}/payments`, data),
  deletePayment: (id, paymentId) => api.delete(`/credits/${id}/payments/${paymentId}`),
  delete: (id) => api.delete(`/credits/${id}`),
}

export const pendingAPI = {
  getAll: () => api.get('/pending-registers'),
  count: () => api.get('/pending-registers/count', { silent: true }),
  create: (text, source = 'paste') => api.post('/pending-registers', { text, source }),
  confirm: (id, data = {}) => api.post(`/pending-registers/${id}/confirm`, data),
  dismiss: (id) => api.post(`/pending-registers/${id}/dismiss`),
}

export const captureAPI = {
  getAll: () => api.get('/capture-tokens'),
  create: (data) => api.post('/capture-tokens', data),
  revoke: (id) => api.delete(`/capture-tokens/${id}`),
}

export const splitsAPI = {
  getAll: () => api.get('/splits'),
  getReceived: () => api.get('/splits/received'),
  getById: (id) => api.get(`/splits/${id}`),
  create: (data) => api.post('/splits', data),
  update: (id, data) => api.put(`/splits/${id}`, data),
  delete: (id) => api.delete(`/splits/${id}`),
  markUnpaid: (id, participantId) => api.patch(`/splits/${id}/participants/${participantId}/unpaid`),
  createLink: (id, participantId) => api.post(`/splits/${id}/participants/${participantId}/link`),
  markPaid: (id, participantId) => api.patch(`/splits/${id}/participants/${participantId}/paid`),
  accept: (id, participantId, data = {}) => api.post(`/splits/${id}/participants/${participantId}/accept`, data),
  decline: (id, participantId) => api.post(`/splits/${id}/participants/${participantId}/decline`),
  reportPaid: (id, participantId) => api.post(`/splits/${id}/participants/${participantId}/report-paid`),
  rejectReport: (id, participantId) => api.patch(`/splits/${id}/participants/${participantId}/reject-report`),
  getShared: (token) => api.get(`/splits/shared/${token}`),
  acceptShared: (token, data = {}) => api.post(`/splits/shared/${token}/accept`, data),
}

export const reportsAPI = {
  monthly: (year, month) => api.get(`/reports/monthly/${year}/${month}`),
  yearly: (year) => api.get(`/reports/yearly/${year}`),
  incomeStatement: (params) => api.get('/reports/income-statement', { params }),
  incomeStatementXlsx: (params) => api.get('/reports/income-statement/export', { params, responseType: 'blob' }),
}

export const budgetsAPI = {
  getAll: (params) => api.get('/budgets', { params }),
  getById: (id) => api.get(`/budgets/${id}`),
  create: (data) => api.post('/budgets', data),
  upsert: (data) => api.put('/budgets/upsert', data),
  update: (id, data) => api.put(`/budgets/${id}`, data),
  delete: (id) => api.delete(`/budgets/${id}`),
}

export const goalsAPI = {
  getAll: () => api.get('/goals'),
  getById: (id) => api.get(`/goals/${id}`),
  create: (data) => api.post('/goals', data),
  update: (id, data) => api.put(`/goals/${id}`, data),
  addProgress: (id, data) => api.post(`/goals/${id}/progress`, data),
  delete: (id) => api.delete(`/goals/${id}`),
}

export const walletsAPI = {
  getAll: () => api.get('/wallets'),
  getById: (id) => api.get(`/wallets/${id}`),
  create: (data) => api.post('/wallets', data),
  update: (id, data) => api.put(`/wallets/${id}`, data),
  transfer: (data) => api.post('/wallets/transfer', data),
  getPaymentPlan: (id) => api.get(`/wallets/${id}/payment-plan`),
  getStatement: (id) => api.get(`/wallets/${id}/statement`),
  getReconciliation: (id) => api.get(`/wallets/${id}/reconciliation`),
  recalculate: (id, data = {}) => api.post(`/wallets/${id}/recalculate`, data),
  payCard: (id, data) => api.post(`/wallets/${id}/pay`, data),
  delete: (id) => api.delete(`/wallets/${id}`),
}

export const financialInstitutionsAPI = {
  getAll: (product) => api.get('/financial-institutions', { params: product ? { product } : undefined }),
}

export const recurringAPI = {
  getAll: () => api.get('/recurring'),
  getById: (id) => api.get(`/recurring/${id}`),
  getUpcoming: (days) => api.get('/recurring/upcoming', { params: { days } }),
  // Recurring payments detected in the history (no AI).
  getSuggestions: () => api.get('/recurring/suggestions'),
  create: (data) => api.post('/recurring', data),
  update: (id, data) => api.put(`/recurring/${id}`, data),
  delete: (id) => api.delete(`/recurring/${id}`),
  processRecurring: () => api.post('/recurring/process'),
}

// conversationId continues that conversation; newConversation (Pro) starts another one.
const chatBody = (message, { brief = false, conversationId = null, newConversation = false } = {}) => ({
  message,
  brief: brief === true,
  ...(conversationId ? { conversationId } : {}),
  ...(newConversation ? { newConversation: true } : {}),
})

export const aiAPI = {
  chat: (message, options = {}) => api.post('/ai/chat', chatBody(message, options)),
  // Streaming (SSE) con fetch: axios no entrega el cuerpo por partes en el navegador. Devuelve la
  // Response sin interpretar; si no es 2xx el llamador cae a chat() para reutilizar los
  // interceptores de axios (renovar sesión, aviso de Pro, límites).
  chatStream: (message, { brief = false, signal, conversationId = null, newConversation = false } = {}) => {
    const token = localStorage.getItem('accessToken')
    return fetch(`${api.defaults.baseURL}/ai/chat/stream`, {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        'X-Client-Platform': getClientPlatform(),
        'X-App-Version': APP_VERSION,
        ...(getActiveProfile() ? { 'X-Profile': getActiveProfile() } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(chatBody(message, { brief, conversationId, newConversation })),
    })
  },
  getConversations: () => api.get('/ai/conversations'),
  getConversation: (id) => api.get(`/ai/conversations/${id}`),
  deleteConversation: (id) => api.delete(`/ai/conversations/${id}`),
  getChatHistory: () => api.get('/ai/chat'),
  clearChat: () => api.delete('/ai/chat'),
  generateIcon: (data) => api.post('/ai/generate-icon', data),
  getInsights: () => api.get('/ai/insights'),
  refreshInsights: () => api.post('/ai/insights/refresh'),
  dismissInsight: (id) => api.put(`/ai/insights/${id}/dismiss`),
  analyze: () => api.post('/ai/analyze'),
  suggestCategory: (data) => api.post('/ai/suggest-category', data),
  predictBudget: (data) => api.post('/ai/predict-budget', data),
  parseVoice: (text) => api.post('/ai/voice', { text }),
  scanReceipt: (image) => api.post('/ai/scan-receipt', { image }),
  healthScore: () => api.get('/ai/health-score'),
}

export const assistantAPI = {
  interpret: (text, route, history, pending) => api.post('/assistant/interpret', { text, route, history, ...(pending ? { pending } : {}) }),
  greeting: () => api.get('/assistant/greeting'),
  insights: () => api.get('/assistant/insights'),
  getMemory: () => api.get('/assistant/memory'),
  clearMemory: () => api.delete('/assistant/memory'),
  deleteMemoryNote: (id) => api.delete(`/assistant/memory/notes/${id}`),
  confirm: (id, params) => api.post(`/assistant/actions/${id}/confirm`, params ? { params } : {}),
  cancel: (id) => api.delete(`/assistant/actions/${id}`),
  undo: () => api.post('/assistant/undo'),
}

export const pushAPI = {
  config: () => api.get('/push/config'),
  register: (data) => api.post('/push/register', data),
  unregister: (data) => api.delete('/push/register', { data }),
  test: () => api.post('/push/test'),
}

export const whatsappAPI = {
  status: () => api.get('/whatsapp/status'),
  createLinkCode: () => api.post('/whatsapp/link-code'),
  unlink: () => api.delete('/whatsapp/link'),
  updateSettings: (data) => api.patch('/whatsapp/settings', data),
}

export const statementsAPI = {
  // Without AI (PDF with text, CSV, Excel): no consent or quota needed.
  analyzeLocal: (data) => api.post('/statements/analyze-local', data),
  analyze: (data) => api.post('/statements/analyze', data),
  import: (data) => api.post('/statements/import', data),
}

export const subscriptionsAPI = {
  getPlans: () => api.get('/subscriptions/plans'),
  getStatus: () => api.get('/subscriptions/status'),
  getPayments: () => api.get('/subscriptions/payments'),
  createCheckout: (planCode) => api.post('/subscriptions/checkout', { planCode }),
  sync: () => api.post('/subscriptions/sync'),
  cancel: () => api.post('/subscriptions/cancel'),
  reactivate: () => api.post('/subscriptions/reactivate'),
  verifyApplePurchase: (originalTransactionId) => api.post('/subscriptions/apple/verify', { originalTransactionId }),
  verifyGooglePurchase: (purchaseToken) => api.post('/subscriptions/google/verify', { purchaseToken }),
}

export const referralsAPI = {
  me: () => api.get('/referrals/me'),
}

export const profilesAPI = {
  list: () => api.get('/profiles'),
  create: (data) => api.post('/profiles', data),
  rename: (id, name) => api.patch(`/profiles/${id}`, { name }),
  archive: (id) => api.delete(`/profiles/${id}`),
}

export const adminAPI = {
  getOverview: () => api.get('/admin/overview'),
  getUsers: (params) => api.get('/admin/users', { params }),
  getUser: (id) => api.get(`/admin/users/${id}`),
  setUserStatus: (id, isActive) => api.patch(`/admin/users/${id}/status`, { isActive }),
  setUserRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }),
  revokeUserSessions: (id) => api.post(`/admin/users/${id}/revoke-sessions`),
  resendUserVerification: (id) => api.post(`/admin/users/${id}/resend-verification`),
  resetUserTwoFactor: (id) => api.post(`/admin/users/${id}/reset-2fa`),
  getAuditLog: (params) => api.get('/admin/audit-log', { params }),
  getSubscriptions: (params) => api.get('/admin/subscriptions', { params }),
  updateSubscription: (id, data) => api.patch(`/admin/subscriptions/${id}`, data),
  getStats: (name, params) => api.get(`/admin/stats/${name}`, { params }),
  getHealth: () => api.get('/admin/health'),
  exportUsers: (params) => api.get('/admin/users/export', { params, responseType: 'blob' }),
  scanEmails: (params) => api.get('/admin/users/unreachable-emails', { params, timeout: 120_000 }),
  purgeEmails: (ids) => api.post('/admin/users/unreachable-emails/purge', { ids }, { timeout: 120_000 }),
  broadcast: (data) => api.post('/admin/broadcast', data, { timeout: 120_000 }),
  getPendingSignups: () => api.get('/admin/pending-signups'),
  resendPendingSignup: (id) => api.post(`/admin/pending-signups/${id}/resend`),
  deletePendingSignup: (id) => api.delete(`/admin/pending-signups/${id}`),
}
