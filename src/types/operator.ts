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
  [key: string]: unknown;
}

export interface ConfigureOperatorCapabilityPayload {
  enabled: boolean;
  configuration: OperatorCapabilityConfiguration;
}

export interface OperatorCapability {
  capability: string;
  enabled?: boolean;
  status?: string;
  configuration?: OperatorCapabilityConfiguration;
  [key: string]: unknown;
}

