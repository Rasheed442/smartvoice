import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  assignProductToOperator,
  getProductCapabilityRequirements,
  getProducts,
  getTenantAvailableProducts,
  getTenantOperatorAssignedProducts,
} from "@/api/products";
import type { AssignProductToOperatorPayload } from "@/types/product";

export const productKeys = {
  all: ["products"] as const,
  lists: () => [...productKeys.all, "list"] as const,
  capabilityRequirements: (productId: string) =>
    [...productKeys.all, "capabilityRequirements", productId] as const,
  tenantAvailable: (tenantId: string, tenantOperatorId: string) =>
    [...productKeys.all, "tenantAvailable", tenantId, tenantOperatorId] as const,
  tenantAssigned: (tenantId: string, tenantOperatorId: string) =>
    [...productKeys.all, "tenantAssigned", tenantId, tenantOperatorId] as const,
};

export function useProducts() {
  return useQuery({
    queryKey: productKeys.lists(),
    queryFn: getProducts,
  });
}

export function useProductCapabilityRequirements(productId?: string) {
  return useQuery({
    queryKey: productKeys.capabilityRequirements(productId || ""),
    queryFn: () => getProductCapabilityRequirements(productId!),
    enabled: Boolean(productId),
  });
}

export function useTenantAvailableProducts(tenantId?: string, tenantOperatorId?: string) {
  return useQuery({
    queryKey: productKeys.tenantAvailable(tenantId || "", tenantOperatorId || ""),
    queryFn: () => getTenantAvailableProducts(tenantId!, tenantOperatorId!),
    enabled: Boolean(tenantId && tenantOperatorId),
  });
}

export function useTenantOperatorAssignedProducts(tenantId?: string, tenantOperatorId?: string) {
  return useQuery({
    queryKey: productKeys.tenantAssigned(tenantId || "", tenantOperatorId || ""),
    queryFn: () => getTenantOperatorAssignedProducts(tenantId!, tenantOperatorId!),
    enabled: Boolean(tenantId && tenantOperatorId),
  });
}

export function useAssignProductToOperator() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      tenantOperatorId,
      payload,
    }: {
      tenantId: string;
      tenantOperatorId: string;
      payload: AssignProductToOperatorPayload;
    }) => assignProductToOperator(tenantId, tenantOperatorId, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: productKeys.tenantAssigned(variables.tenantId, variables.tenantOperatorId),
      });
      queryClient.invalidateQueries({
        queryKey: productKeys.tenantAvailable(variables.tenantId, variables.tenantOperatorId),
      });
    },
  });
}

