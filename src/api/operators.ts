import { apiClient } from "./client";
import { ENDPOINTS } from "./endpoints";
import type { ApiResponse } from "@/types/api";
import type {
  ConfigureOperatorCapabilityPayload,
  CreateOperatorPayload,
  Operator,
  OperatorCapability,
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

