export interface TenantOperator {
  id: string;
  tenantId: string;
  tenantCode: string;
  operatorId: string;
  operatorCode: string;
  operatorName: string;
  countryCode: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriberItem {
  id: string;
  tenantId: string;
  subscriberReference: string;
  firstName: string;
  lastName: string;
  email: string;
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED" | string;
  onboardingStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriberMSISDN {
  id: string;
  tenantOperatorId: string;
  operatorCode: string;
  msisdn: string;
  primaryNumber: boolean;
  verificationStatus: "VERIFIED" | "PENDING" | string;
  verifiedAt: string | null;
  status: "ACTIVE" | "INACTIVE" | string;
}

export interface SubscriberProfileData {
  preferredLanguage: string;
  preferredChannel: string;
  preferences: {
    notifications?: {
      sms?: boolean;
      email?: boolean;
      push?: boolean;
    };
    audio?: {
      preferredVoice?: string;
      preferredLanguage?: string;
    };
    communication?: {
      marketing?: boolean;
    };
    [key: string]: unknown;
  };
}

export interface SubscriberDetailsData {
  subscriber: SubscriberItem;
  msisdns: SubscriberMSISDN[];
  profile: SubscriberProfileData;
}

export interface SubscriberConsent {
  id: string;
  purpose: "VOICE_RECORDING" | "AI_PROCESSING" | string;
  consentStatus: "GRANTED" | "REVOKED" | string;
  captureChannel: "USSD" | "WhatsApp" | "SMS" | string;
  policyVersion: string;
  evidence: Record<string, unknown>;
  capturedAt: string;
}

export interface SubscriberStatusHistory {
  id: string;
  subscriberId: string;
  previousStatus: string;
  newStatus: string;
  reason: string;
  changedBy: string;
  changedAt: string;
}

export interface OtpChallengeData {
  challengeId: string;
  destination: string;
  status: string;
  expiresAt: string;
  resendCooldownSeconds: number;
}

export interface OtpVerifyResult {
  subscriberId: string;
  msisdnId: string;
  verificationStatus: string;
  onboardingStatus: string;
}

/* Payloads */

export interface RegisterSubscriberPayload {
  tenantOperatorId: string;
  firstName: string;
  lastName: string;
  email: string;
  msisdn: string;
  preferredLanguage?: string;
  preferredChannel?: string;
}

export interface UpdateSubscriberDetailsPayload {
  firstName: string;
  lastName: string;
  email: string;
}

export interface UpdateSubscriberProfilePayload {
  preferredLanguage: string;
  preferredChannel: string;
  preferences?: Record<string, unknown>;
}

export interface AddMSISDNPayload {
  tenantOperatorId: string;
  msisdn: string;
}

export interface CaptureConsentPayload {
  purpose: "VOICE_RECORDING" | "AI_PROCESSING" | string;
  consentStatus: "GRANTED" | "REVOKED" | string;
  captureChannel: "USSD" | "WhatsApp" | "SMS" | string;
  policyVersion: string;
  evidence?: {
    promptCode?: string;
    subscriberResponse?: string;
    [key: string]: unknown;
  };
}

export interface StatusChangePayload {
  reason: string;
}

export interface OtpRequestPayload {
  msisdnId: string;
}

export interface OtpVerifyPayload {
  challengeId: string;
  otp: string;
}

/* Subscription Management */

export interface Subscription {
  id: string;
  tenantId: string;
  subscriberId: string;
  tenantOperatorId: string;
  productId: string;
  productCode: string;
  productName: string;
  status: "ACTIVE" | "PENDING" | "EXPIRED" | "FAILED" | "CANCELLED" | string;
  subscriptionSource: string;
  startedAt: string;
  expiresAt: string;
  cancelledAt: string | null;
  externalSubscriptionReference: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSubscriptionPayload {
  productId: string;
  tenantOperatorId: string;
  subscriptionSource: string;
  metadata?: Record<string, unknown>;
}

export interface ActivateSubscriptionPayload {
  expiresAt: string;
  externalSubscriptionReference: string;
}

export interface SubmitContentPayload {
  audioAssetId: string;
}

