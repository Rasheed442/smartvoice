import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  assignOperatorToTenant,
  configureOperatorCapability,
  createOperator,
  getOperatorCapability,
  getOperators,
  getTenantOperatorCapabilities,
  getTenantOperators,
} from "@/api/operators";
import type {
  AssignOperatorToTenantPayload,
  ConfigureOperatorCapabilityPayload,
  CreateOperatorPayload,
} from "@/types/operator";

export const operatorKeys = {
  all: ["operators"] as const,
  lists: () => [...operatorKeys.all, "list"] as const,
  list: (filters?: Record<string, unknown>) => [...operatorKeys.lists(), filters] as const,
  details: () => [...operatorKeys.all, "detail"] as const,
  detail: (id: string) => [...operatorKeys.details(), id] as const,
  tenantOperators: (tenantId: string) => [...operatorKeys.all, "tenantOperators", tenantId] as const,
  capabilities: () => [...operatorKeys.all, "capabilities"] as const,
  capabilitiesList: (tenantId: string, tenantOperatorId: string) =>
    [...operatorKeys.capabilities(), "list", tenantId, tenantOperatorId] as const,
  capability: (tenantId: string, operatorTenantId: string, capability: string) =>
    [...operatorKeys.capabilities(), tenantId, operatorTenantId, capability] as const,
};

export function useOperators() {
  return useQuery({
    queryKey: operatorKeys.lists(),
    queryFn: getOperators,
  });
}

export function useCreateOperator() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateOperatorPayload) => createOperator(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: operatorKeys.lists() });
    },
  });
}

export function useTenantOperators(tenantId?: string) {
  return useQuery({
    queryKey: operatorKeys.tenantOperators(tenantId || ""),
    queryFn: () => getTenantOperators(tenantId!),
    enabled: Boolean(tenantId),
  });
}

export function useAssignOperatorToTenant() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      payload,
    }: {
      tenantId: string;
      payload: AssignOperatorToTenantPayload;
    }) => assignOperatorToTenant(tenantId, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: operatorKeys.tenantOperators(variables.tenantId),
      });
    },
  });
}

export function useTenantOperatorCapabilities(tenantId?: string, tenantOperatorId?: string) {
  return useQuery({
    queryKey: operatorKeys.capabilitiesList(tenantId || "", tenantOperatorId || ""),
    queryFn: () => getTenantOperatorCapabilities(tenantId!, tenantOperatorId!),
    enabled: Boolean(tenantId && tenantOperatorId),
  });
}

export function useOperatorCapability(tenantId?: string, operatorTenantId?: string, capability = "USSD") {
  return useQuery({
    queryKey: operatorKeys.capability(tenantId || "", operatorTenantId || "", capability),
    queryFn: () => getOperatorCapability(tenantId!, operatorTenantId!, capability),
    enabled: Boolean(tenantId && operatorTenantId),
  });
}

export function useConfigureOperatorCapability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      operatorTenantId,
      capability = "USSD",
      payload,
    }: {
      tenantId: string;
      operatorTenantId: string;
      capability?: string;
      payload: ConfigureOperatorCapabilityPayload;
    }) => configureOperatorCapability(tenantId, operatorTenantId, capability, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: operatorKeys.capability(
          variables.tenantId,
          variables.operatorTenantId,
          variables.capability || "USSD"
        ),
      });
      queryClient.invalidateQueries({
        queryKey: operatorKeys.capabilitiesList(
          variables.tenantId,
          variables.operatorTenantId
        ),
      });
    },
  });
}
