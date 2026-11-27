import { apiClient } from "./client";
import { ENDPOINTS } from "./endpoints";
import type { ApiResponse } from "@/types/api";
import type {
  AssignProductToOperatorPayload,
  Product,
  ProductCapabilityRequirement,
  TenantOperatorProduct,
} from "@/types/product";

export async function getProducts(): Promise<Product[]> {
  const response = await apiClient<ApiResponse<Product[]>>(ENDPOINTS.products.base, {
    method: "GET",
  });
  return response.data;
}

export async function getProductCapabilityRequirements(
  productId: string
): Promise<ProductCapabilityRequirement[]> {
  const url = ENDPOINTS.products.capabilityRequirements(productId);
  const response = await apiClient<ApiResponse<ProductCapabilityRequirement[]>>(url, {
    method: "GET",
  });
  return response.data;
}

export async function getTenantAvailableProducts(
  tenantId: string,
  tenantOperatorId: string
): Promise<TenantOperatorProduct[]> {
  const url = ENDPOINTS.tenants.operatorAvailableProducts(tenantId, tenantOperatorId);
  const response = await apiClient<ApiResponse<TenantOperatorProduct[]>>(url, {
    method: "GET",
  });
  return response.data;
}

export async function getTenantOperatorAssignedProducts(
  tenantId: string,
  tenantOperatorId: string
): Promise<TenantOperatorProduct[]> {
  const url = ENDPOINTS.tenants.operatorProducts(tenantId, tenantOperatorId);
  const response = await apiClient<ApiResponse<TenantOperatorProduct[]>>(url, {
    method: "GET",
  });
  return response.data;
}

export async function assignProductToOperator(
  tenantId: string,
  tenantOperatorId: string,
  payload: AssignProductToOperatorPayload
): Promise<TenantOperatorProduct> {
  const url = ENDPOINTS.tenants.operatorProducts(tenantId, tenantOperatorId);
  const response = await apiClient<ApiResponse<TenantOperatorProduct>>(url, {
    method: "POST",
    body: payload,
  });
  return response.data;
}

