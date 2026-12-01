import { apiClient } from "./client";
import { ENDPOINTS } from "./endpoints";
import type { ApiResponse } from "@/types/api";
import type {
  ActivateSubscriptionPayload,
  AddMSISDNPayload,
  CaptureConsentPayload,
  CreateSubscriptionPayload,
  OtpChallengeData,
  OtpRequestPayload,
  OtpVerifyPayload,
  OtpVerifyResult,
  RegisterSubscriberPayload,
  StatusChangePayload,
  SubmitContentPayload,
  SubscriberConsent,
  SubscriberDetailsData,
  SubscriberItem,
  SubscriberMSISDN,
  SubscriberProfileData,
  SubscriberStatusHistory,
  Subscription,
  TenantOperator,
  UpdateSubscriberDetailsPayload,
  UpdateSubscriberProfilePayload,
} from "@/types/subscriber";

export async function getTenantOperators(tenantId: string): Promise<TenantOperator[]> {
  const response = await apiClient<ApiResponse<TenantOperator[]>>(
    ENDPOINTS.tenants.operators(tenantId),
    { method: "GET" }
  );
  return response.data || [];
}

export async function getSubscribers(tenantId: string): Promise<SubscriberItem[]> {
  const response = await apiClient<ApiResponse<SubscriberItem[]>>(
    ENDPOINTS.tenants.subscribers(tenantId),
    { method: "GET" }
  );
  return response.data || [];
}

export async function getSubscriber(
  tenantId: string,
  subscriberId: string
): Promise<SubscriberDetailsData> {
  const response = await apiClient<ApiResponse<SubscriberDetailsData>>(
    ENDPOINTS.tenants.subscriberById(tenantId, subscriberId),
    { method: "GET" }
  );
  return response.data;
}

export async function registerSubscriber(
  tenantId: string,
  payload: RegisterSubscriberPayload
): Promise<SubscriberDetailsData> {
  const response = await apiClient<ApiResponse<SubscriberDetailsData>>(
    ENDPOINTS.tenants.subscribers(tenantId),
    {
      method: "POST",
      body: payload,
    }
  );
  return response.data;
}

export async function updateSubscriberDetails(
  tenantId: string,
  subscriberId: string,
  payload: UpdateSubscriberDetailsPayload
): Promise<SubscriberDetailsData> {
  const response = await apiClient<ApiResponse<SubscriberDetailsData>>(
    ENDPOINTS.tenants.subscriberById(tenantId, subscriberId),
    {
      method: "PUT",
      body: payload,
    }
  );
  return response.data;
}

export async function updateSubscriberProfile(
  tenantId: string,
  subscriberId: string,
  payload: UpdateSubscriberProfilePayload
): Promise<SubscriberProfileData> {
  const response = await apiClient<ApiResponse<SubscriberProfileData>>(
    ENDPOINTS.tenants.subscriberProfile(tenantId, subscriberId),
    {
      method: "PUT",
      body: payload,
    }
  );
  return response.data;
}

export async function suspendSubscriber(
  tenantId: string,
  subscriberId: string,
  payload: StatusChangePayload
): Promise<unknown> {
  const response = await apiClient<ApiResponse<unknown>>(
    ENDPOINTS.tenants.subscriberSuspend(tenantId, subscriberId),
    {
      method: "PUT",
      body: payload,
    }
  );
  return response.data;
}

export async function reactivateSubscriber(
  tenantId: string,
  subscriberId: string,
  payload: StatusChangePayload
): Promise<unknown> {
  const response = await apiClient<ApiResponse<unknown>>(
    ENDPOINTS.tenants.subscriberReactivate(tenantId, subscriberId),
    {
      method: "PUT",
      body: payload,
    }
  );
  return response.data;
}

export async function deactivateSubscriber(
  tenantId: string,
  subscriberId: string,
  payload: StatusChangePayload
): Promise<unknown> {
  const response = await apiClient<ApiResponse<unknown>>(
    ENDPOINTS.tenants.subscriberDeactivate(tenantId, subscriberId),
    {
      method: "PUT",
      body: payload,
    }
  );
  return response.data;
}

export async function getSubscriberStatusHistory(
  tenantId: string,
  subscriberId: string
): Promise<SubscriberStatusHistory[]> {
  const response = await apiClient<ApiResponse<SubscriberStatusHistory[]>>(
    ENDPOINTS.tenants.subscriberStatusHistory(tenantId, subscriberId),
    { method: "GET" }
  );
  return response.data || [];
}

export async function getSubscriberMsisdns(
  tenantId: string,
  subscriberId: string
): Promise<SubscriberMSISDN[]> {
  const response = await apiClient<ApiResponse<SubscriberMSISDN[]>>(
    ENDPOINTS.tenants.subscriberMsisdns(tenantId, subscriberId),
    { method: "GET" }
  );
  return response.data || [];
}

export async function addSubscriberMsisdn(
  tenantId: string,
  subscriberId: string,
  payload: AddMSISDNPayload
): Promise<SubscriberMSISDN> {
  const response = await apiClient<ApiResponse<SubscriberMSISDN>>(
    ENDPOINTS.tenants.subscriberMsisdns(tenantId, subscriberId),
    {
      method: "POST",
      body: payload,
    }
  );
  return response.data;
}

export async function changePrimaryMsisdn(
  tenantId: string,
  subscriberId: string,
  msisdnId: string
): Promise<SubscriberMSISDN> {
  const response = await apiClient<ApiResponse<SubscriberMSISDN>>(
    ENDPOINTS.tenants.subscriberMsisdnPrimary(tenantId, subscriberId, msisdnId),
    { method: "PUT" }
  );
  return response.data;
}

export async function deactivateMsisdn(
  tenantId: string,
  subscriberId: string,
  msisdnId: string
): Promise<SubscriberMSISDN> {
  const response = await apiClient<ApiResponse<SubscriberMSISDN>>(
    ENDPOINTS.tenants.subscriberMsisdnById(tenantId, subscriberId, msisdnId),
    { method: "DELETE" }
  );
  return response.data;
}

export async function getSubscriberConsents(
  tenantId: string,
  subscriberId: string
): Promise<SubscriberConsent[]> {
  const response = await apiClient<ApiResponse<SubscriberConsent[]>>(
    ENDPOINTS.tenants.subscriberConsents(tenantId, subscriberId),
    { method: "GET" }
  );
  return response.data || [];
}

export async function captureSubscriberConsent(
  tenantId: string,
  subscriberId: string,
  payload: CaptureConsentPayload
): Promise<SubscriberConsent> {
  const response = await apiClient<ApiResponse<SubscriberConsent>>(
    ENDPOINTS.tenants.subscriberConsents(tenantId, subscriberId),
    {
      method: "POST",
      body: payload,
    }
  );
  return response.data;
}

export async function requestOtp(
  tenantId: string,
  subscriberId: string,
  payload: OtpRequestPayload
): Promise<OtpChallengeData> {
  const response = await apiClient<ApiResponse<OtpChallengeData>>(
    ENDPOINTS.tenants.subscriberOtpRequest(tenantId, subscriberId),
    {
      method: "POST",
      body: payload,
    }
  );
  return response.data;
}

export async function verifyOtp(
  tenantId: string,
  subscriberId: string,
  payload: OtpVerifyPayload
): Promise<OtpVerifyResult> {
  const response = await apiClient<ApiResponse<OtpVerifyResult>>(
    ENDPOINTS.tenants.subscriberOtpVerify(tenantId, subscriberId),
    {
      method: "POST",
      body: payload,
    }
  );
  return response.data;
}

/* Subscription Management */

export async function getSubscriberSubscriptions(
  tenantId: string,
  subscriberId: string
): Promise<Subscription[]> {
  const response = await apiClient<ApiResponse<Subscription[]>>(
    ENDPOINTS.tenants.subscriberSubscriptions(tenantId, subscriberId),
    { method: "GET" }
  );
  return response.data || [];
}

export async function createSubscription(
  tenantId: string,
  subscriberId: string,
  payload: CreateSubscriptionPayload
): Promise<Subscription> {
  const response = await apiClient<ApiResponse<Subscription>>(
    ENDPOINTS.tenants.subscriberSubscriptions(tenantId, subscriberId),
    {
      method: "POST",
      body: payload,
    }
  );
  return response.data;
}

export async function activateSubscription(
  tenantId: string,
  subscriberId: string,
  subscriptionId: string,
  payload: ActivateSubscriptionPayload
): Promise<Subscription> {
  const response = await apiClient<ApiResponse<Subscription>>(
    ENDPOINTS.tenants.subscriberSubscriptionActivate(tenantId, subscriberId, subscriptionId),
    {
      method: "PUT",
      body: payload,
    }
  );
  return response.data;
}

export async function submitContent(
  tenantId: string,
  subscriberId: string,
  subscriptionId: string,
  payload: SubmitContentPayload
): Promise<unknown> {
  const response = await apiClient<ApiResponse<unknown>>(
    ENDPOINTS.tenants.subscriberSubscriptionContentSubmissions(tenantId, subscriberId, subscriptionId),
    {
      method: "POST",
      body: payload,
    }
  );
  return response.data;
}

