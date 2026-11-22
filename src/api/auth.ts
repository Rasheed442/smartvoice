import { apiClient } from "./client";
import { ENDPOINTS } from "./endpoints";
import type { ApiResponse } from "@/types/api";
import type { LoginPayload, LoginResponseData } from "@/types/auth";

export async function login(payload: LoginPayload): Promise<ApiResponse<LoginResponseData>> {
  const response = await apiClient<ApiResponse<LoginResponseData>>(ENDPOINTS.auth.login, {
    method: "POST",
    body: payload,
  });
  return response;
}

