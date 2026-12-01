import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  activateSubscription,
  addSubscriberMsisdn,
  captureSubscriberConsent,
  changePrimaryMsisdn,
  createSubscription,
  deactivateMsisdn,
  deactivateSubscriber,
  getSubscriber,
  getSubscriberConsents,
  getSubscriberMsisdns,
  getSubscriberSubscriptions,
  getSubscribers,
  getSubscriberStatusHistory,
  getTenantOperators,
  reactivateSubscriber,
  registerSubscriber,
  requestOtp,
  submitContent,
  suspendSubscriber,
  updateSubscriberDetails,
  updateSubscriberProfile,
  verifyOtp,
} from "@/api/subscribers";
import type {
  ActivateSubscriptionPayload,
  AddMSISDNPayload,
  CaptureConsentPayload,
  CreateSubscriptionPayload,
  OtpRequestPayload,
  OtpVerifyPayload,
  RegisterSubscriberPayload,
  StatusChangePayload,
  SubmitContentPayload,
  UpdateSubscriberDetailsPayload,
  UpdateSubscriberProfilePayload,
} from "@/types/subscriber";

export const subscriberKeys = {
  all: ["subscribers"] as const,
  lists: () => [...subscriberKeys.all, "list"] as const,
  list: (tenantId: string) => [...subscriberKeys.lists(), tenantId] as const,
  details: () => [...subscriberKeys.all, "detail"] as const,
  detail: (tenantId: string, id: string) => [...subscriberKeys.details(), tenantId, id] as const,
  msisdns: (tenantId: string, id: string) =>
    [...subscriberKeys.detail(tenantId, id), "msisdns"] as const,
  consents: (tenantId: string, id: string) =>
    [...subscriberKeys.detail(tenantId, id), "consents"] as const,
  history: (tenantId: string, id: string) =>
    [...subscriberKeys.detail(tenantId, id), "history"] as const,
  subscriptions: (tenantId: string, id: string) =>
    [...subscriberKeys.detail(tenantId, id), "subscriptions"] as const,
  operators: (tenantId: string) => [...subscriberKeys.all, "operators", tenantId] as const,
};

export function useTenantOperators(tenantId?: string) {
  return useQuery({
    queryKey: subscriberKeys.operators(tenantId || ""),
    queryFn: () => getTenantOperators(tenantId!),
    enabled: Boolean(tenantId),
  });
}

export function useSubscribers(tenantId?: string) {
  return useQuery({
    queryKey: subscriberKeys.list(tenantId || ""),
    queryFn: () => getSubscribers(tenantId!),
    enabled: Boolean(tenantId),
  });
}

export function useTotalSubscribers(tenants: { id: string }[] | undefined) {
  const queries = useQueries({
    queries: (tenants ?? []).map((t) => ({
      queryKey: subscriberKeys.list(t.id),
      queryFn: () => getSubscribers(t.id),
    })),
  });
  const isLoading = queries.some((q) => q.isLoading);
  const total = queries.reduce((sum, q) => sum + (q.data?.length ?? 0), 0);
  return { total, isLoading };
}

export function useSubscriberDetails(tenantId?: string, subscriberId?: string) {
  return useQuery({
    queryKey: subscriberKeys.detail(tenantId || "", subscriberId || ""),
    queryFn: () => getSubscriber(tenantId!, subscriberId!),
    enabled: Boolean(tenantId && subscriberId),
  });
}

export function useSubscriberMsisdns(tenantId?: string, subscriberId?: string) {
  return useQuery({
    queryKey: subscriberKeys.msisdns(tenantId || "", subscriberId || ""),
    queryFn: () => getSubscriberMsisdns(tenantId!, subscriberId!),
    enabled: Boolean(tenantId && subscriberId),
  });
}

/**
 * Fetch the primary MSISDN for a set of subscribers (used to label
 * subscribers who have not provided a name yet). Returns a map of
 * subscriberId → phone number.
 */
export function useSubscriberPhones(tenantId: string | undefined, subscriberIds: string[]) {
  const queries = useQueries({
    queries: subscriberIds.map((id) => ({
      queryKey: subscriberKeys.msisdns(tenantId || "", id),
      queryFn: () => getSubscriberMsisdns(tenantId!, id),
      enabled: Boolean(tenantId && id),
      staleTime: 60_000,
    })),
  });
  const phones: Record<string, string> = {};
  queries.forEach((q, i) => {
    const list = q.data ?? [];
    const primary =
      list.find((m) => m.primaryNumber && m.status === "ACTIVE") ??
      list.find((m) => m.primaryNumber) ??
      list.find((m) => m.status === "ACTIVE") ??
      list[0];
    if (primary?.msisdn) phones[subscriberIds[i]] = primary.msisdn;
  });
  return phones;
}

export function useSubscriberConsents(tenantId?: string, subscriberId?: string) {
  return useQuery({
    queryKey: subscriberKeys.consents(tenantId || "", subscriberId || ""),
    queryFn: () => getSubscriberConsents(tenantId!, subscriberId!),
    enabled: Boolean(tenantId && subscriberId),
  });
}

export function useSubscriberStatusHistory(tenantId?: string, subscriberId?: string) {
  return useQuery({
    queryKey: subscriberKeys.history(tenantId || "", subscriberId || ""),
    queryFn: () => getSubscriberStatusHistory(tenantId!, subscriberId!),
    enabled: Boolean(tenantId && subscriberId),
  });
}

export function useSubscriberSubscriptions(tenantId?: string, subscriberId?: string) {
  return useQuery({
    queryKey: subscriberKeys.subscriptions(tenantId || "", subscriberId || ""),
    queryFn: () => getSubscriberSubscriptions(tenantId!, subscriberId!),
    enabled: Boolean(tenantId && subscriberId),
  });
}

/* Mutations */

export function useRegisterSubscriber() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ tenantId, payload }: { tenantId: string; payload: RegisterSubscriberPayload }) =>
      registerSubscriber(tenantId, payload),
    onSuccess: (_, { tenantId }) => {
      queryClient.invalidateQueries({ queryKey: subscriberKeys.list(tenantId) });
    },
  });
}

export function useUpdateSubscriberDetails() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      payload: UpdateSubscriberDetailsPayload;
    }) => updateSubscriberDetails(tenantId, subscriberId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({ queryKey: subscriberKeys.list(tenantId) });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.detail(tenantId, subscriberId),
      });
    },
  });
}

export function useUpdateSubscriberProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      payload: UpdateSubscriberProfilePayload;
    }) => updateSubscriberProfile(tenantId, subscriberId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.detail(tenantId, subscriberId),
      });
    },
  });
}

export function useSuspendSubscriber() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      payload: StatusChangePayload;
    }) => suspendSubscriber(tenantId, subscriberId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({ queryKey: subscriberKeys.list(tenantId) });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.history(tenantId, subscriberId),
      });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.detail(tenantId, subscriberId),
      });
    },
  });
}

export function useReactivateSubscriber() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      payload: StatusChangePayload;
    }) => reactivateSubscriber(tenantId, subscriberId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({ queryKey: subscriberKeys.list(tenantId) });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.history(tenantId, subscriberId),
      });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.detail(tenantId, subscriberId),
      });
    },
  });
}

export function useDeactivateSubscriber() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      payload: StatusChangePayload;
    }) => deactivateSubscriber(tenantId, subscriberId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({ queryKey: subscriberKeys.list(tenantId) });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.history(tenantId, subscriberId),
      });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.detail(tenantId, subscriberId),
      });
    },
  });
}

export function useAddSubscriberMsisdn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      payload: AddMSISDNPayload;
    }) => addSubscriberMsisdn(tenantId, subscriberId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.msisdns(tenantId, subscriberId),
      });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.detail(tenantId, subscriberId),
      });
    },
  });
}

export function useChangePrimaryMsisdn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      msisdnId,
    }: {
      tenantId: string;
      subscriberId: string;
      msisdnId: string;
    }) => changePrimaryMsisdn(tenantId, subscriberId, msisdnId),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.msisdns(tenantId, subscriberId),
      });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.detail(tenantId, subscriberId),
      });
    },
  });
}

export function useDeactivateMsisdn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      msisdnId,
    }: {
      tenantId: string;
      subscriberId: string;
      msisdnId: string;
    }) => deactivateMsisdn(tenantId, subscriberId, msisdnId),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.msisdns(tenantId, subscriberId),
      });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.detail(tenantId, subscriberId),
      });
    },
  });
}

export function useCaptureSubscriberConsent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      payload: CaptureConsentPayload;
    }) => captureSubscriberConsent(tenantId, subscriberId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.consents(tenantId, subscriberId),
      });
    },
  });
}

export function useRequestOtp() {
  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      payload: OtpRequestPayload;
    }) => requestOtp(tenantId, subscriberId, payload),
  });
}

export function useVerifyOtp() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      payload: OtpVerifyPayload;
    }) => verifyOtp(tenantId, subscriberId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.msisdns(tenantId, subscriberId),
      });
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.detail(tenantId, subscriberId),
      });
    },
  });
}

/* Subscription Mutations */

export function useCreateSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      payload: CreateSubscriptionPayload;
    }) => createSubscription(tenantId, subscriberId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.subscriptions(tenantId, subscriberId),
      });
    },
  });
}

export function useActivateSubscription() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      subscriptionId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      subscriptionId: string;
      payload: ActivateSubscriptionPayload;
    }) => activateSubscription(tenantId, subscriberId, subscriptionId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.subscriptions(tenantId, subscriberId),
      });
    },
  });
}

export function useSubmitContent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      tenantId,
      subscriberId,
      subscriptionId,
      payload,
    }: {
      tenantId: string;
      subscriberId: string;
      subscriptionId: string;
      payload: SubmitContentPayload;
    }) => submitContent(tenantId, subscriberId, subscriptionId, payload),
    onSuccess: (_, { tenantId, subscriberId }) => {
      queryClient.invalidateQueries({
        queryKey: subscriberKeys.subscriptions(tenantId, subscriberId),
      });
    },
  });
}

/**
 * Fetch all subscriptions across all tenants and subscribers.
 * The API only exposes per-subscriber subscription endpoints, so we aggregate.
 */
export function useAllSubscriptions(tenants: { id: string }[] | undefined) {
  const tenantQueries = useQueries({
    queries: (tenants ?? []).map((t) => ({
      queryKey: subscriberKeys.list(t.id),
      queryFn: () => getSubscribers(t.id),
    })),
  });

  const subscriberQueries = useQueries({
    queries: tenantQueries.flatMap((tq, ti) =>
      (tq.data ?? []).map((sub) => ({
        queryKey: subscriberKeys.subscriptions((tenants ?? [])[ti]?.id || "", sub.id),
        queryFn: () => getSubscriberSubscriptions((tenants ?? [])[ti]?.id || "", sub.id),
        enabled: Boolean((tenants ?? [])[ti]?.id && sub.id),
      }))
    ),
  });

  // tenants === undefined means the tenant list itself hasn't resolved yet —
  // without this guard the empty queries array reports isLoading=false and the
  // page flashes "No subscriptions found" before data arrives.
  const isLoading =
    tenants === undefined ||
    tenantQueries.some((q) => q.isLoading) ||
    subscriberQueries.some((q) => q.isLoading);

  const subscriptions = subscriberQueries.flatMap((q) => q.data ?? []);

  return { subscriptions, isLoading };
}

