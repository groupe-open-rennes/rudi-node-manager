const BASE = '/manager/api'

export const API_ENDPOINTS = {
  auth: {
    login: `${BASE}/front/login`,
    logout: `${BASE}/front/logout`,
    register: `${BASE}/front/register`,
    userInfo: `${BASE}/front/user-info`,
    changePassword: `${BASE}/front/change-password`,
  },
  admin: {
    users: `${BASE}/secu/users`,
    userById: (id: string) => `${BASE}/secu/users/${id}`,
    resetPassword: (id: string) => `${BASE}/secu/users/${id}/reset-password`,
  },
}
