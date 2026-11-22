export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "";

export const ENDPOINTS = {
  auth: {
    login: "/admin/auth/login",
  },
  tenants: {
    base: "/tenants",
    byId: (id: string) => `/tenants/${id}`,
    status: (id: string) => `/tenants/${id}/status`,
  },
  operators: {
    base: "/operators",
    byId: (id: string) => `/operators/${id}`,
    capability: (tenantId: string, operatorTenantId: string, capability: string = "USSD") =>
      `/tenants/${tenantId}/operators/${operatorTenantId}/capabilities/${capability}`,
  },
} as const;
