import { apiClient } from "./client";
import { ENDPOINTS } from "./endpoints";
import type { ApiResponse } from "@/types/api";
import type {
  CreateSubscriptionPlanPayload,
  SubscriptionPlan,
  UpdateSubscriptionPlanPayload,
} from "@/types/subscription-plan";

export async function getSubscriptionPlans(
  tenantId: string,
  tenantOperatorId: string,
  productId: string
): Promise<SubscriptionPlan[]> {
  const url = ENDPOINTS.tenants.subscriptionPlans(tenantId, tenantOperatorId, productId);
  const response = await apiClient<ApiResponse<SubscriptionPlan[]> | SubscriptionPlan[]>(url, {
    method: "GET",
  });
  return Array.isArray(response) ? response : response.data;
}

export async function createSubscriptionPlan(
  tenantId: string,
  tenantOperatorId: string,
  productId: string,
  payload: CreateSubscriptionPlanPayload
): Promise<SubscriptionPlan> {
  const url = ENDPOINTS.tenants.subscriptionPlans(tenantId, tenantOperatorId, productId);
  const response = await apiClient<ApiResponse<SubscriptionPlan> | SubscriptionPlan>(url, {
    method: "POST",
    body: payload,
  });
  return "data" in response ? response.data : response;
}

export async function updateSubscriptionPlan(
  tenantId: string,
  tenantOperatorId: string,
  productId: string,
  planId: string,
  payload: UpdateSubscriptionPlanPayload
): Promise<SubscriptionPlan> {
  const url = ENDPOINTS.tenants.subscriptionPlanById(tenantId, tenantOperatorId, productId, planId);
  const response = await apiClient<ApiResponse<SubscriptionPlan> | SubscriptionPlan>(url, {
    method: "PUT",
    body: payload,
  });
  return "data" in response ? response.data : response;
}

export async function enableSubscriptionPlan(
  tenantId: string,
  tenantOperatorId: string,
  productId: string,
  planId: string
): Promise<SubscriptionPlan> {
  const url = ENDPOINTS.tenants.subscriptionPlanEnable(tenantId, tenantOperatorId, productId, planId);
  const response = await apiClient<ApiResponse<SubscriptionPlan> | SubscriptionPlan>(url, {
    method: "POST",
  });
  return "data" in response ? response.data : response;
}

