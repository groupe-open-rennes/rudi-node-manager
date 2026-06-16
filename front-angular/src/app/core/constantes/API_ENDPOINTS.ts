const BASE = '/manager/api'

export const API_ENDPOINTS = {
  conf: `${BASE}/conf`,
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
  catalog: {
    licences: `${BASE}/catalog/licences`,
    organizations: `${BASE}/catalog/organizations`,
    organizationById: (id: string) => `${BASE}/catalog/organizations/${id}`,
    attachOrganization: (id: string) => `${BASE}/catalog/portal/attach/organizations/${id}`,
    detachOrganization: (id: string) => `${BASE}/catalog/portal/detach/organizations/${id}`,
  },
}
