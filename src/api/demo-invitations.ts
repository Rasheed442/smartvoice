import { apiClient } from "./client";
import { ENDPOINTS } from "./endpoints";
import type { ApiResponse } from "@/types/api";
import type {
  CreateDemoInvitationPayload,
  CreateDemoInvitationResponse,
  DemoInvitation,
} from "@/types/demo-invitation";

export async function getDemoInvitations(tenantId?: string): Promise<DemoInvitation[]> {
  const url = tenantId ? ENDPOINTS.demoInvitations.byTenant(tenantId) : ENDPOINTS.demoInvitations.base;
  const response = await apiClient<ApiResponse<DemoInvitation[]> | DemoInvitation[]>(url, {
    method: "GET",
  });
  return Array.isArray(response) ? response : response.data;
}

export async function createDemoInvitation(
  payload: CreateDemoInvitationPayload
): Promise<CreateDemoInvitationResponse> {
  const response = await apiClient<
    ApiResponse<CreateDemoInvitationResponse> | CreateDemoInvitationResponse
  >(ENDPOINTS.demoInvitations.base, {
    method: "POST",
    body: payload,
  });
  return "data" in response ? response.data : response;
}

export async function revokeDemoInvitation(invitationId: string): Promise<DemoInvitation> {
  const response = await apiClient<ApiResponse<DemoInvitation> | DemoInvitation>(
    ENDPOINTS.demoInvitations.revoke(invitationId),
    {
      method: "POST",
    }
  );
  return "data" in response ? response.data : response;
}

