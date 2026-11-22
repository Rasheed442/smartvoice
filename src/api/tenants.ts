import { apiClient } from "./client";
import { ENDPOINTS } from "./endpoints";
import type { ApiResponse } from "@/types/api";
import type {
  CreateTenantPayload,
  Tenant,
  UpdateTenantPayload,
  UpdateTenantStatusPayload,
} from "@/types/tenant";

export async function getTenants(): Promise<Tenant[]> {
  const response = await apiClient<ApiResponse<Tenant[]>>(ENDPOINTS.tenants.base, {
    method: "GET",
  });
  return response.data;
}

export async function createTenant(payload: CreateTenantPayload): Promise<Tenant> {
  const response = await apiClient<ApiResponse<Tenant>>(ENDPOINTS.tenants.base, {
    method: "POST",
    body: payload,
  });
  return response.data;
}

export async function updateTenant(id: string, payload: UpdateTenantPayload): Promise<Tenant> {
  const response = await apiClient<ApiResponse<Tenant>>(ENDPOINTS.tenants.byId(id), {
    method: "PUT",
    body: payload,
  });
  return response.data;
}

export async function updateTenantStatus(
  id: string,
  payload: UpdateTenantStatusPayload
): Promise<Tenant> {
  const response = await apiClient<ApiResponse<Tenant>>(ENDPOINTS.tenants.status(id), {
    method: "PATCH",
    body: payload,
  });
  return response.data;
}
