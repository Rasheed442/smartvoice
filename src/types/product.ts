export interface ProductConfiguration {
  inputModalities?: string[];
  supportsBusinessPromotion?: boolean;
  supportsPersonalGreetings?: boolean;
  [key: string]: unknown;
}

export interface Product {
  id: string;
  productCode: string;
  name: string;
  category: string;
  description: string;
  status: string;
  configuration?: ProductConfiguration;
  createdAt: string;
  updatedAt: string;
}

export interface ProductCapabilityRequirement {
  capabilityCode: string;
  mandatory: boolean;
}

export interface TenantOperatorProductConfiguration {
  environment?: string;
  enabledChannels?: string[];
  supportsTextInput?: boolean;
  supportsVoiceInput?: boolean;
  [key: string]: unknown;
}

export interface TenantOperatorProduct {
  id: string;
  tenantOperatorId: string;
  productId: string;
  productCode: string;
  productName: string;
  status: string;
  available: boolean;
  missingCapabilities: string[];
  configuration?: TenantOperatorProductConfiguration;
  createdAt: string;
  updatedAt: string;
}

export interface AssignProductToOperatorPayload {
  productId: string;
  configuration: TenantOperatorProductConfiguration;
}

