import { API_BASE_URL } from "./endpoints";

export interface UssdSessionParams {
  tenantCode: string;
  operatorCode: string;
  callbackKey: string;
  ussdKey: string;
  msisdn: string;
  sessionId: string;
  operation: "begin" | "continue" | "end";
  message: string;
  sessionFrom: string;
  mno: string;
}

export interface UssdSimulationResult {
  ok: boolean;
  status: number;
  /** Raw response body — plain text for USSD gateways, JSON envelope otherwise. */
  raw: string;
  /** Parsed JSON envelope fields when the response is JSON. */
  json: { success?: boolean; message?: string; data?: unknown } | null;
}

/**
 * Simulate an operator USSD session callback.
 * GET /ussd/{tenantCode}/{operatorCode}/{callbackKey}/callback
 * Auth is via the X-SmartVoice-USSD-Key header (no Bearer token).
 */
export async function simulateUssdSession(params: UssdSessionParams): Promise<UssdSimulationResult> {
  const query = new URLSearchParams({
    session_msisdn: params.msisdn,
    session_operation: params.operation,
    session_msg: params.message,
    session_id: params.sessionId,
    session_from: params.sessionFrom,
    session_type: "1",
    session_mno: params.mno,
  });

  const url =
    `${API_BASE_URL}/ussd/${encodeURIComponent(params.tenantCode)}` +
    `/${encodeURIComponent(params.operatorCode)}/${encodeURIComponent(params.callbackKey)}/callback?${query}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      Accept: "application/json, text/plain, */*",
      "X-SmartVoice-USSD-Key": params.ussdKey,
    },
  });

  const raw = await res.text();
  let json: UssdSimulationResult["json"] = null;
  try {
    json = JSON.parse(raw);
  } catch {
    /* plain-text USSD response */
  }

  return { ok: res.ok, status: res.status, raw, json };
}
