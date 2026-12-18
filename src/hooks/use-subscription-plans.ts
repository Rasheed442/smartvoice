import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSubscriptionPlan,
  enableSubscriptionPlan,
  getSubscriptionPlans,
  updateSubscriptionPlan,
} from "@/api/subscription-plans";
import type {
  CreateSubscriptionPlanPayload,
  UpdateSubscriptionPlanPayload,
} from "@/types/subscription-plan";

export const subscriptionPlanKeys = {
  all: ["subscription-plans"] as const,
  lists: () => [...subscriptionPlanKeys.all, "list"] as const,
  list: (tenantId: string, tenantOperatorId: string, productId: string) =>
    [...subscriptionPlanKeys.lists(), tenantId, tenantOperatorId, productId] as const,
};

export function useSubscriptionPlans(
  tenantId?: string,
  tenantOperatorId?: string,
  productId?: string
) {
  return useQuery({
    queryKey: subscriptionPlanKeys.list(
      tenantId || "",
      tenantOperatorId || "",
      productId || ""
    ),
    queryFn: () => getSubscriptionPlans(tenantId!, tenantOperatorId!, productId!),
    enabled: Boolean(tenantId && tenantOperatorId && productId),
  });
}

export function useCreateSubscriptionPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      tenantOperatorId,
      productId,
      payload,
    }: {
      tenantId: string;
      tenantOperatorId: string;
      productId: string;
      payload: CreateSubscriptionPlanPayload;
    }) => createSubscriptionPlan(tenantId, tenantOperatorId, productId, payload),
    onSuccess: (_, { tenantId, tenantOperatorId, productId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriptionPlanKeys.list(tenantId, tenantOperatorId, productId),
      });
    },
  });
}

export function useUpdateSubscriptionPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      tenantOperatorId,
      productId,
      planId,
      payload,
    }: {
      tenantId: string;
      tenantOperatorId: string;
      productId: string;
      planId: string;
      payload: UpdateSubscriptionPlanPayload;
    }) => updateSubscriptionPlan(tenantId, tenantOperatorId, productId, planId, payload),
    onSuccess: (_, { tenantId, tenantOperatorId, productId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriptionPlanKeys.list(tenantId, tenantOperatorId, productId),
      });
    },
  });
}

export function useEnableSubscriptionPlan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      tenantOperatorId,
      productId,
      planId,
    }: {
      tenantId: string;
      tenantOperatorId: string;
      productId: string;
      planId: string;
    }) => enableSubscriptionPlan(tenantId, tenantOperatorId, productId, planId),
    onSuccess: (_, { tenantId, tenantOperatorId, productId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriptionPlanKeys.list(tenantId, tenantOperatorId, productId),
      });
    },
  });
}

