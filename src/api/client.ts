import { API_BASE_URL } from "./endpoints";

export class ApiClientError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.data = data;
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, headers, ...customConfig } = options;

  const url = endpoint.startsWith("http")
    ? endpoint
    : `${API_BASE_URL}${endpoint.startsWith("/") ? "" : "/"}${endpoint}`;

  const authHeader: Record<string, string> = {};
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("smartvoice_token");
    if (token) {
      authHeader["Authorization"] = `Bearer ${token}`;
    }
  }

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const config: RequestInit = {
    ...customConfig,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      Accept: "application/json",
      ...authHeader,
      ...headers,
    },
  };

  if (body !== undefined) {
    config.body = isFormData ? (body as FormData) : JSON.stringify(body);
  }

  const response = await fetch(url, config);

  let data: unknown;
  const contentType = response.headers.get("content-type");
  if (contentType && contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorData = data as Record<string, unknown> | null;
    const message =
      (typeof errorData === "object" && typeof errorData?.message === "string" && errorData.message) ||
      response.statusText ||
      `Request failed with status ${response.status}`;

    // Notify session expiration on 401 (excluding the login endpoint itself)
    if (response.status === 401 && !url.includes("admin/auth/login")) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("smartvoice:unauthorized", {
            detail: { message },
          })
        );
      }
    }

    throw new ApiClientError(message, response.status, data);
  }

  return data as T;
}
