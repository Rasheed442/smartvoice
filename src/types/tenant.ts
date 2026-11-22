export type TenantStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | string;

export interface Tenant {
  id: string;
  tenantCode: string;
  name: string;
  status: TenantStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTenantPayload {
  tenantCode: string;
  name: string;
}

export interface UpdateTenantPayload {
  tenantCode: string;
  name: string;
}

export interface UpdateTenantStatusPayload {
  status: "ACTIVE" | "SUSPENDED" | string;
}
