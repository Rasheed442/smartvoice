"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  CircleStop,
  Phone,
  PhoneCall,
  Radio,
  RotateCcw,
  Send,
  Smartphone,
} from "lucide-react";
import { useTenants } from "@/hooks/use-tenants";
import { useTenantOperators } from "@/hooks/use-subscribers";
import { simulateUssdSession, type UssdSimulationResult } from "@/api/ussd";
import { MusicLoader } from "@/components/MusicLoader";

const mono = "font-mono";
const card =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";
const control =
  "h-10 rounded-md border border-slate-200 bg-slate-50/80 text-sm text-slate-700 outline-none transition-all duration-200 " +
  "hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-indigo-500 dark:focus:bg-white/[0.05]";
const labelCls = "block text-xs font-medium text-slate-700 dark:text-slate-300";

type LogEntry = {
  id: number;
  direction: "out" | "in";
  operation: string;
  text: string;
  status?: number;
  ok?: boolean;
  at: string;
};

type SelectOption = { value: string; label: string; hint?: string };

function SelectMenu({
  label,
  icon: IconCmp,
  value,
  options,
  onChange,
  placeholder = "Select…",
}: {
  label: string;
  icon?: typeof Building2;
  value: string;
  options: SelectOption[];
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${control} flex w-full items-center gap-2.5 px-3.5 text-left`}
      >
        {IconCmp && <IconCmp className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
        <span className="min-w-0 flex-1">
          {selected ? (
            <>
              <span className="block truncate text-[13px] font-medium text-slate-800 dark:text-slate-100">{selected.label}</span>
              {selected.hint && <span className={`block truncate text-[10.5px] text-slate-400 ${mono}`}>{selected.hint}</span>}
            </>
          ) : (
            <span className="block truncate text-[13px] text-slate-400">{placeholder}</span>
          )}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={label}
          className="absolute left-0 right-0 top-full z-40 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.25)] dark:border-white/[0.08] dark:bg-[#0B1120] dark:shadow-[0_18px_40px_-16px_rgba(0,0,0,0.7)]"
        >
          {options.map((o) => {
            const active = o.value === value;
            return (
              <li key={o.value} role="option" aria-selected={active}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${
                    active ? "bg-indigo-50 dark:bg-indigo-500/10" : "hover:bg-slate-50 dark:hover:bg-white/[0.04]"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[13px] ${active ? "font-medium text-indigo-600 dark:text-indigo-300" : "text-slate-700 dark:text-slate-200"}`}>
                      {o.label}
                    </span>
                    {o.hint && <span className={`block truncate text-[10.5px] text-slate-400 ${mono}`}>{o.hint}</span>}
                  </span>
                  {active && <Check className="h-4 w-4 shrink-0 text-indigo-500" />}
                </button>
              </li>
            );
          })}
          {options.length === 0 && (
            <li className="px-3 py-3 text-center text-xs text-slate-400">No options</li>
          )}
        </ul>
      )}
    </div>
  );
}

function resultText(r: UssdSimulationResult): string {
  if (r.json) {
    const d = r.json.data;
    const data = typeof d === "string" ? d : d != null ? JSON.stringify(d, null, 2) : "";
    return [r.json.message, data].filter(Boolean).join("\n\n") || r.raw;
  }
  return r.raw;
}

export default function UssdSimulatorPage() {
  const { data: tenants, isLoading: tenantsLoading } = useTenants();

  const [tenantId, setTenantId] = useState("");
  const effectiveTenantId = tenantId || tenants?.[0]?.id || "";
  const activeTenant = tenants?.find((t) => t.id === effectiveTenantId) || tenants?.[0];

  const { data: operators = [], isLoading: operatorsLoading } = useTenantOperators(effectiveTenantId);
  const [operatorId, setOperatorId] = useState("");
  const operator = operators.find((o) => o.id === operatorId) || operators[0];

  const [msisdn, setMsisdn] = useState("2348034678549");
  const [code, setCode] = useState("");
  const [reply, setReply] = useState("");
  const [callbackKey, setCallbackKey] = useState("Available247?");
  const [ussdKey, setUssdKey] = useState("Available247?");
  const [showSecrets, setShowSecrets] = useState(false);

  const [sessionId, setSessionId] = useState("");
  const [lastMsg, setLastMsg] = useState("");
  const [sessionActive, setSessionActive] = useState(false);
  const [sending, setSending] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);

  const scrollToEnd = () => {
    requestAnimationFrame(() => {
      const el = logRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  };

  const pushLog = (entry: Omit<LogEntry, "id" | "at">) => {
    idRef.current += 1;
    setLog((l) => [...l, { ...entry, id: idRef.current, at: new Date().toLocaleTimeString() }]);
    scrollToEnd();
  };

  const sessionParams = useMemo(
    () => ({
      tenantCode: activeTenant?.tenantCode ?? "",
      operatorCode: operator?.operatorCode ?? "",
      callbackKey,
      ussdKey,
      msisdn: msisdn.trim(),
      mno: (operator?.operatorCode ?? "").split("_")[0] || "",
    }),
    [activeTenant?.tenantCode, operator?.operatorCode, callbackKey, ussdKey, msisdn]
  );

  const canSend =
    !sending &&
    Boolean(sessionParams.tenantCode && sessionParams.operatorCode && sessionParams.msisdn);

  const send = async (operation: "begin" | "continue" | "end", message: string) => {
    if (!canSend) return;
    const sid = sessionId || crypto.randomUUID();
    if (!sessionId) setSessionId(sid);
    const from = operation === "begin" ? message : lastMsg;

    pushLog({ direction: "out", operation, text: message || `(${operation})` });
    setSending(true);
    try {
      const r = await simulateUssdSession({ ...sessionParams, sessionId: sid, operation, message, sessionFrom: from });
      const text = resultText(r);
      const failed = !r.ok || r.json?.success === false;
      pushLog({ direction: "in", operation, text: text || `(empty response — HTTP ${r.status})`, status: r.status, ok: !failed });
      if (operation === "end") {
        setSessionActive(false);
        setSessionId("");
      } else {
        setSessionActive(true);
        setLastMsg(message);
      }
    } catch (e) {
      pushLog({
        direction: "in",
        operation,
        text: e instanceof Error ? e.message : "Network error",
        ok: false,
      });
    } finally {
      setSending(false);
    }
  };

  const startSession = () => {
    const msg = code.trim() || "*4441#";
    void send("begin", msg);
    setCode("");
  };

  const reset = () => {
    setSessionId("");
    setLastMsg("");
    setSessionActive(false);
    setLog([]);
    setReply("");
    setCode("");
  };

  const busy = tenantsLoading || operatorsLoading;

  return (
    <div className="relative min-h-full">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-[520px] w-[520px] bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.18),transparent_65%)]" />
        <div className="absolute right-0 top-32 h-[450px] w-[450px] bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.04),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.08),transparent_65%)]" />
      </div>

      <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`text-[10px] uppercase tracking-[0.28em] text-slate-400 dark:text-slate-500 ${mono}`}>
              Operator Channel Testing
            </p>
            <h2 className="mt-2 text-[26px] font-light tracking-tight text-slate-900 dark:text-white">
              USSD <span className="text-indigo-600 dark:text-indigo-400">Simulator</span>
            </h2>
            <p className="mt-1 max-w-[60ch] text-[14px] font-light text-slate-500 dark:text-slate-400">
              Replay operator USSD gateway callbacks against{" "}
              <code className={`${mono} text-[12px]`}>/ussd/{"{tenant}"}/{"{operator}"}/{"{key}"}/callback</code>{" "}
              to test session flows end-to-end.
            </p>
          </div>
          {sessionActive && (
            <button
              type="button"
              onClick={() => void send("end", lastMsg)}
              disabled={!canSend}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 text-xs font-medium text-rose-600 transition-all hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300"
            >
              <CircleStop className="h-3.5 w-3.5" /> End session
            </button>
          )}
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
          {/* ── Session setup ── */}
          <div className={`p-6 ${card}`}>
            <h3 className="flex items-center gap-2 text-base font-medium text-slate-900 dark:text-white">
              <Radio className="h-4 w-4 text-indigo-500" /> Session setup
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Route the callback through a tenant operator binding.
            </p>

            {busy ? (
              <div className="flex justify-center py-10"><MusicLoader label="" /></div>
            ) : (
              <div className="mt-5 space-y-4">
                <div>
                  <label className={labelCls}>Tenant</label>
                  <div className="mt-1.5">
                    <SelectMenu
                      label="Tenant"
                      icon={Building2}
                      value={effectiveTenantId}
                      onChange={(v) => { setTenantId(v); setOperatorId(""); }}
                      options={(tenants ?? []).map((t) => ({ value: t.id, label: t.name, hint: t.tenantCode }))}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Operator</label>
                  <div className="mt-1.5">
                    <SelectMenu
                      label="Operator"
                      icon={Smartphone}
                      value={operator?.id ?? ""}
                      onChange={setOperatorId}
                      options={operators.map((o) => ({ value: o.id, label: o.operatorName, hint: o.operatorCode }))}
                      placeholder="Select operator…"
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Subscriber MSISDN</label>
                  <input value={msisdn} onChange={(e) => setMsisdn(e.target.value)} placeholder="2348034678549" className={`${control} mt-1.5 w-full px-3.5 ${mono}`} />
                </div>

                <div>
                  <label className={labelCls}>Initial USSD string</label>
                  <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="*4441#" className={`${control} mt-1.5 w-full px-3.5 ${mono}`} />
                  <p className="mt-1 text-[11px] text-slate-400">Sent as <code className={mono}>session_msg</code> with operation <code className={mono}>begin</code>.</p>
                </div>

                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.04]"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset session &amp; log
                </button>
              </div>
            )}
          </div>

          {/* ── Phone ── */}
          <div className={`flex flex-col overflow-hidden p-6 ${card}`}>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-medium text-slate-5s00 dark:text-white">
                <PhoneCall className="h-4 w-4 text-indigo-500" /> Live Session
              </h3>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className={`h-2 w-2 rounded-full ${sessionActive ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-600"}`} />
                {sessionActive ? `session ${sessionId.slice(0, 8)}…` : "idle"}
              </div>
            </div>

            {/* Phone screen */}
            <div className="mt-5 flex min-h-[380px] flex-1 flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-inner">
              {/* Status bar */}
              <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2 text-[10px] text-slate-400">
                <span className={mono}>{msisdn || "—"}</span>
                <span className={mono}>{sessionParams.operatorCode || "NO OPERATOR"}</span>
              </div>

              {/* Session log */}
              <div ref={logRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
                {log.length === 0 && (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <Phone className="h-8 w-8 text-slate-600" />
                    <p className="mt-3 text-xs text-slate-500">No USSD traffic yet</p>
                    <p className="mt-1 max-w-[30ch] text-[11px] text-slate-600">
                      Enter a shortcode on the left and press <b className="text-slate-400">Start session</b> to dial it.
                    </p>
                  </div>
                )}
                {log.map((e) => (
                  <div key={e.id} className={`flex ${e.direction === "out" ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[12px] leading-relaxed ${
                        e.direction === "out"
                          ? "rounded-br-md bg-indigo-600 text-white"
                          : e.ok === false
                            ? "rounded-bl-md bg-rose-500/15 text-rose-200 ring-1 ring-inset ring-rose-400/30"
                            : "rounded-bl-md bg-white/[0.07] text-slate-200"
                      }`}
                    >
                      <p className={`mb-1 text-[9px] uppercase tracking-wider ${e.direction === "out" ? "text-indigo-200" : "text-slate-500"}`}>
                        {e.operation} · {e.at}
                        {e.status ? ` · HTTP ${e.status}` : ""}
                      </p>
                      <p className="whitespace-pre-wrap break-words">{e.text}</p>
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-md bg-white/[0.07] px-3.5 py-2.5">
                      <span className="flex gap-1">
                        {[0, 1, 2].map((i) => (
                          <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${i * 120}ms` }} />
                        ))}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Reply pad */}
              <div className="border-t border-white/[0.06] p-3">
                {!sessionActive ? (
                  <button
                    type="button"
                    onClick={startSession}
                    disabled={!canSend}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-[13px] font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" /> {sending ? "Dialing…" : "Start session"}
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && reply.trim()) {
                          void send("continue", reply.trim());
                          setReply("");
                        }
                      }}
                      placeholder="Menu reply (e.g. 1)"
                      className="h-10 min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-[13px] text-slate-100 outline-none placeholder:text-slate-500 focus:border-indigo-400"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (reply.trim()) {
                          void send("continue", reply.trim());
                          setReply("");
                        }
                      }}
                      disabled={!canSend || !reply.trim()}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white transition hover:bg-indigo-500 disabled:opacity-40"
                      aria-label="Send reply"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Advanced: callback credentials */}
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setShowSecrets((v) => !v)}
                className="text-[11px] font-medium text-slate-400 underline-offset-2 transition hover:text-slate-600 hover:underline dark:hover:text-slate-300"
              >
                {showSecrets ? "Hide" : "Show"} callback credentials
              </button>
              {showSecrets && (
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelCls}>Callback key (path)</label>
                    <input type="password" value={callbackKey} onChange={(e) => setCallbackKey(e.target.value)} className={`${control} mt-1.5 w-full px-3.5 ${mono}`} />
                  </div>
                  <div>
                    <label className={labelCls}>USSD key (X-SmartVoice-USSD-Key)</label>
                    <input type="password" value={ussdKey} onChange={(e) => setUssdKey(e.target.value)} className={`${control} mt-1.5 w-full px-3.5 ${mono}`} />
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-400 sm:col-span-2">
                    Values come from the operator USSD capability config (<code className={mono}>callbackSecretRef</code>).
                    Requests are unsigned GET callbacks — the gateway secret travels in the path and header.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
