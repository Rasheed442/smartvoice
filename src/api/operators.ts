import { apiClient } from "./client";
import { ENDPOINTS } from "./endpoints";
import type { ApiResponse } from "@/types/api";
import type {
  AssignOperatorToTenantPayload,
  ConfigureOperatorCapabilityPayload,
  CreateOperatorPayload,
  Operator,
  OperatorCapability,
  TenantOperator,
  TenantOperatorCapabilityItem,
} from "@/types/operator";

export async function getOperators(): Promise<Operator[]> {
  const response = await apiClient<ApiResponse<Operator[]>>(ENDPOINTS.operators.base, {
    method: "GET",
  });
  return response.data;
}

export async function createOperator(payload: CreateOperatorPayload): Promise<Operator> {
  const response = await apiClient<ApiResponse<Operator>>(ENDPOINTS.operators.base, {
    method: "POST",
    body: payload,
  });
  return response.data;
}

export async function getTenantOperators(tenantId: string): Promise<TenantOperator[]> {
  const url = ENDPOINTS.tenants.operators(tenantId);
  const response = await apiClient<ApiResponse<TenantOperator[]>>(url, {
    method: "GET",
  });
  return response.data;
}

export async function assignOperatorToTenant(
  tenantId: string,
  payload: AssignOperatorToTenantPayload
): Promise<TenantOperator> {
  const url = ENDPOINTS.tenants.operators(tenantId);
  const response = await apiClient<ApiResponse<TenantOperator>>(url, {
    method: "POST",
    body: payload,
  });
  return response.data;
}

export async function getTenantOperatorCapabilities(
  tenantId: string,
  tenantOperatorId: string
): Promise<TenantOperatorCapabilityItem[]> {
  const url = ENDPOINTS.tenants.operatorCapabilities(tenantId, tenantOperatorId);
  const response = await apiClient<ApiResponse<TenantOperatorCapabilityItem[]>>(url, {
    method: "GET",
  });
  return response.data;
}

export async function getOperatorCapability(
  tenantId: string,
  operatorTenantId: string,
  capability: string = "USSD"
): Promise<OperatorCapability> {
  const url = ENDPOINTS.operators.capability(tenantId, operatorTenantId, capability);
  const response = await apiClient<ApiResponse<OperatorCapability>>(url, {
    method: "GET",
  });
  return response.data;
}

export async function configureOperatorCapability(
  tenantId: string,
  operatorTenantId: string,
  capability: string = "USSD",
  payload: ConfigureOperatorCapabilityPayload
): Promise<OperatorCapability> {
  const url = ENDPOINTS.operators.capability(tenantId, operatorTenantId, capability);
  const response = await apiClient<ApiResponse<OperatorCapability>>(url, {
    method: "PUT",
    body: payload,
  });
  return response.data;
}
