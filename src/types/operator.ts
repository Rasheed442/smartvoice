export type OperatorStatus = "ACTIVE" | "INACTIVE" | "DEGRADED" | "ONBOARDING" | string;

export interface Operator {
  id: string;
  operatorCode: string;
  name: string;
  countryCode: string;
  status: OperatorStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOperatorPayload {
  operatorCode: string;
  name: string;
  countryCode: string;
}

export interface OperatorCapabilityConfiguration {
  callbackSecretRef?: string;
  currency?: string;
  environment?: string;
  chargingModel?: string;
  protocol?: string;
  maxConcurrentSessions?: number;
  sessionTimeoutSeconds?: number;
  provider?: string;
  deliveryReceiptEnabled?: boolean;
  supportsExpiry?: boolean;
  supportsActivation?: boolean;
  supportsDeactivation?: boolean;
  [key: string]: unknown;
}

export interface ConfigureOperatorCapabilityPayload {
  enabled: boolean;
  configuration: OperatorCapabilityConfiguration;
}

export interface TenantOperatorCapabilityItem {
  id: string;
  tenantOperatorId: string;
  capabilityCode: string;
  enabled: boolean;
  configuration?: OperatorCapabilityConfiguration;
  createdAt: string;
  updatedAt: string;
}

export interface OperatorCapability {
  capability?: string;
  capabilityCode?: string;
  enabled?: boolean;
  status?: string;
  configuration?: OperatorCapabilityConfiguration;
  [key: string]: unknown;
}

export interface TenantOperator {
  id: string; // The tenantOperatorId
  tenantId: string;
  tenantCode: string;
  operatorId: string;
  operatorCode: string;
  operatorName: string;
  countryCode: string;
  status: string;
  configuration?: {
    whatsappProvider?: string;
    whatsappTwilio?: {
      mode?: string;
      from?: string;
      authTokenSecretRef?: string;
    };
    [key: string]: unknown;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AssignOperatorToTenantPayload {
  operatorId: string;
  configuration?: {
    whatsappProvider?: string;
    whatsappTwilio?: {
      mode?: string;
      from?: string;
      authTokenSecretRef?: string;
    };
    [key: string]: unknown;
  };
}
