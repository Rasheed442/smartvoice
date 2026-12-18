export type RenewalPolicy = "UNCONFIRMED" | "AUTO_RENEW" | "MANUAL" | string;

export interface SubscriptionPlan {
  id: string;
  tenantId: string;
  tenantOperatorId: string;
  productId: string;
  tenantOperatorProductId: string;
  planCode: string;
  displayName: string;
  description: string | null;
  price: number | null;
  currency: string;
  validityDays: number;
  renewalPolicy: RenewalPolicy;
  demoOnly: boolean;
  enabled: boolean;
  displayOrder: number;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSubscriptionPlanPayload {
  planCode: string;
  displayName: string;
  description?: string;
  price: number | null;
  currency: string;
  validityDays: number;
  renewalPolicy: RenewalPolicy;
  demoOnly: boolean;
  displayOrder: number;
  version?: number;
}

export interface UpdateSubscriptionPlanPayload {
  displayName: string;
  description?: string;
  price: number | null;
  currency: string;
  validityDays: number;
  renewalPolicy: RenewalPolicy;
  demoOnly: boolean;
  displayOrder: number;
  version: number;
}

export interface SubscriptionPlanScope {
  tenantId: string;
  tenantOperatorId: string;
  productId: string;
}

