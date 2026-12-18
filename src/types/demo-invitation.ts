export type DemoInvitationStatus = "ISSUED" | "CONSUMED" | "REVOKED" | "EXPIRED" | string;

export interface DemoInvitation {
  invitationId: string;
  tenantId: string;
  tenantOperatorId: string;
  productId: string;
  participantName: string;
  organisation: string;
  whatsappNumber: string;
  productCode: string;
  status: DemoInvitationStatus;
  subscriberId: string | null;
  conversationId: string | null;
  consentVersion: string;
  consentAcceptedAt: string | null;
  expiresAt: string;
  consumedAt: string | null;
  revokedAt: string | null;
  createdBy: string;
  createdAt: string;
  activationMode: string;
  chargingEnabled: boolean;
  operatorProvisioningEnabled: boolean;
}

export interface CreateDemoInvitationPayload {
  tenantId: string;
  tenantOperatorId: string;
  productId: string;
  participantName: string;
  organisation: string;
  whatsappNumber: string;
  validityHours: number;
}

export interface CreateDemoInvitationResponse {
  invitation: DemoInvitation;
  accessCode: string;
  whatsappLink: string;
  consentText: string;
}

