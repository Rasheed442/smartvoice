"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  FileCode,
  FileText,
  Search,
  Shield,
  ShieldAlert,
  X
} from "lucide-react";
import { createPortal } from "react-dom";

/* ────────────────────────────── Types & Mock Data ────────────────────────────── */

export type AuditSeverity = "SUCCESS" | "WARNING" | "FAILURE" | "INFO";

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: "Admin" | "System" | "WhatsApp_Webhook" | "USSD_Gateway" | "SDP_Charging";
  action:
  | "CONSENT_RECORDED"
  | "CHARGE_CONFIRMED"
  | "CHARGE_FAILED"
  | "MEDIA_INGESTED"
  | "CRBT_PROVISIONED"
  | "BDAYHYPE_RESTORED"
  | "TENANT_STATUS_CHANGED"
  | "OPERATOR_CAPABILITY_SAVED";
  tenantCode: string;
  resourceId: string;
  correlationId: string;
  ipAddress: string;
  severity: AuditSeverity;
  payload: Record<string, unknown>;
}

const MOCK_AUDIT_LOGS: AuditLog[] = [
  {
    id: "aud_evt_109281",
    timestamp: "2026-11-22T19:30:15Z",
    actor: "admin@smartvoice.telemagicgroup.com",
    actorRole: "Admin",
    action: "TENANT_STATUS_CHANGED",
    tenantCode: "TELEMAGIC",
    resourceId: "8120b8dc-790a-4162-bc69-fc61f8eb6d2f",
    correlationId: "corr_adm_991823",
    ipAddress: "197.210.84.12",
    severity: "SUCCESS",
    payload: {
      action: "UPDATE_STATUS",
      previousStatus: "SUSPENDED",
      newStatus: "ACTIVE",
      reason: "Billing reconciliation resolved"
    }
  },
  {
    id: "aud_evt_109282",
    timestamp: "2026-11-22T19:25:40Z",
    actor: "WhatsApp Cloud Webhook",
    actorRole: "WhatsApp_Webhook",
    action: "CONSENT_RECORDED",
    tenantCode: "TELEMAGIC",
    resourceId: "+2348034518920",
    correlationId: "corr_wa_8034518920_req1",
    ipAddress: "157.240.221.35",
    severity: "SUCCESS",
    payload: {
      msisdn: "+2348034518920",
      channel: "WhatsApp",
      product: "NameTune",
      termsVersion: "v1.2-festive",
      explicitConsent: true,
      duration: "30 Days",
      tariffAmount: 500
    }
  },
  {
    id: "aud_evt_109283",
    timestamp: "2026-11-22T19:25:44Z",
    actor: "SDP ParlayX Charging Adapter",
    actorRole: "SDP_Charging",
    action: "CHARGE_CONFIRMED",
    tenantCode: "TELEMAGIC",
    resourceId: "chg_mtn_991823102",
    correlationId: "corr_wa_8034518920_req1",
    ipAddress: "10.42.0.19",
    severity: "SUCCESS",
    payload: {
      amount: 500,
      currency: "NGN",
      operator: "MTN Nigeria",
      idempotencyKey: "idem_nt_8034518920_20261101",
      sdpResponseCode: "PARLAYX-000",
      status: "SUCCESS"
    }
  },
  {
    id: "aud_evt_109284",
    timestamp: "2026-11-22T19:26:02Z",
    actor: "Media Synthesis Pipeline",
    actorRole: "System",
    action: "MEDIA_INGESTED",
    tenantCode: "TELEMAGIC",
    resourceId: "med_job_7721",
    correlationId: "corr_wa_8034518920_req1",
    ipAddress: "10.42.1.8",
    severity: "SUCCESS",
    payload: {
      format: "Linear PCM WAV Mono 16kHz",
      durationSeconds: 30,
      metadataIngestXml: "sftp://cms.mtn.com.ng/ingest/20261122/metadata_ingest.xml",
      operatorAssetId: "CRBT_ASSET_998124"
    }
  },
  {
    id: "aud_evt_109285",
    timestamp: "2026-11-22T19:26:15Z",
    actor: "CRBT Provisioning Worker",
    actorRole: "System",
    action: "CRBT_PROVISIONED",
    tenantCode: "TELEMAGIC",
    resourceId: "+2348034518920",
    correlationId: "corr_wa_8034518920_req1",
    ipAddress: "10.42.1.12",
    severity: "SUCCESS",
    payload: {
      operator: "MTN Nigeria",
      operatorAssetId: "CRBT_ASSET_998124",
      serviceCode: "NAMETUNE_MTH",
      provisionalStatus: "ACTIVE"
    }
  },
  {
    id: "aud_evt_109286",
    timestamp: "2026-11-22T19:15:00Z",
    actor: "BdayHype Expiry Scheduler",
    actorRole: "System",
    action: "BDAYHYPE_RESTORED",
    tenantCode: "TELEMAGIC",
    resourceId: "+2348093321109",
    correlationId: "corr_sched_expiry_bh9",
    ipAddress: "10.42.0.4",
    severity: "SUCCESS",
    payload: {
      celebrantLine: "+2348093321109",
      passDuration: "24 Hours",
      fallbackProfileRestored: "prof_def_8821",
      businessRuleChecked: "BR-007"
    }
  },
  {
    id: "aud_evt_109287",
    timestamp: "2026-11-22T19:05:10Z",
    actor: "SDP ParlayX Charging Adapter",
    actorRole: "SDP_Charging",
    action: "CHARGE_FAILED",
    tenantCode: "TELEMAGIC",
    resourceId: "chg_mtn_fail_9901",
    correlationId: "corr_ussd_7038812290_fail",
    ipAddress: "10.42.0.19",
    severity: "FAILURE",
    payload: {
      amount: 1500,
      operator: "MTN Nigeria",
      sdpErrorCode: "SVC0001",
      sdpErrorMessage: "Insufficient subscriber balance",
      actionTaken: "Provisioning Aborted (BR-009)"
    }
  }
];

const PAGE_SIZE = 8;
const mono = "font-mono";
const card =
  "rounded-md border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";

const control =
  "h-10 rounded-md border border-slate-200 bg-slate-50/80 text-sm text-slate-700 outline-none transition-all duration-200 " +
  "hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-indigo-500 dark:focus:bg-white/[0.05]";

/* ────────────────────────────── Severity Pill ────────────────────────────── */

function SeverityPill({ severity }: { severity: AuditSeverity }) {
  const configs: Record<AuditSeverity, { bg: string; text: string; icon: typeof CheckCircle2 }> = {
    SUCCESS: {
      bg: "bg-teal-50 ring-teal-600/15 dark:bg-teal-500/10 dark:ring-teal-400/20",
      text: "text-teal-700 dark:text-teal-300",
      icon: CheckCircle2
    },
    WARNING: {
      bg: "bg-amber-50 ring-amber-600/20 dark:bg-amber-500/10 dark:ring-amber-400/20",
      text: "text-amber-700 dark:text-amber-300",
      icon: AlertCircle
    },
    FAILURE: {
      bg: "bg-rose-50 ring-rose-600/15 dark:bg-rose-500/10 dark:ring-rose-400/20",
      text: "text-rose-700 dark:text-rose-400",
      icon: ShieldAlert
    },
    INFO: {
      bg: "bg-indigo-50 ring-indigo-600/15 dark:bg-indigo-500/10 dark:ring-indigo-400/20",
      text: "text-indigo-700 dark:text-indigo-300",
      icon: CheckCircle2
    }
  };

  const c = configs[severity] || configs.INFO;
  const IconComponent = c.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-light ring-1 ring-inset ${c.bg} ${c.text}`}>
      <IconComponent className="h-3.5 w-3.5" />
      {severity}
    </span>
  );
}

/* ────────────────────────────── Dropdown (lucide icons) ────────────────────────────── */

type SelectOption = { value: string; label: string };

const ACTION_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Event Types" },
  ...[
    "CONSENT_RECORDED",
    "CHARGE_CONFIRMED",
    "CHARGE_FAILED",
    "MEDIA_INGESTED",
    "CRBT_PROVISIONED",
    "BDAYHYPE_RESTORED",
    "TENANT_STATUS_CHANGED",
    "OPERATOR_CAPABILITY_SAVED"
  ].map((v) => ({ value: v, label: v }))
];

const SEVERITY_OPTIONS: SelectOption[] = [
  { value: "ALL", label: "All Severities" },
  { value: "SUCCESS", label: "Success" },
  { value: "WARNING", label: "Warning" },
  { value: "FAILURE", label: "Failure" }
];

function Select({
  value,
  onChange,
  options,
  ariaLabel,
  className = ""
}: {
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  ariaLabel: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);

  const openList = () => {
    setActive(Math.max(options.findIndex((o) => o.value === value), 0));
    setOpen(true);
  };
  const choose = (o: SelectOption) => {
    onChange(o.value);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, options.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(options[active]);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`} onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openList())}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className={`${control} flex w-full cursor-pointer items-center justify-between gap-2 px-3 text-left text-xs`}
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className="sv-pop absolute left-0 top-full z-30 mt-1.5 max-h-64 w-full min-w-[220px] overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.3)] dark:border-white/[0.08] dark:bg-[#060A17]"
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              data-active={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(o)}
              className={
                "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs transition-colors duration-150 " +
                (i === active
                  ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300"
                  : "text-slate-600 dark:text-slate-300")
              }
            >
              <span className="truncate">{o.label}</span>
              {o.value === value && <Check className="h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-300" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ────────────────────────────── Event Payload Modal ────────────────────────────── */

function AuditPayloadModal({
  log,
  onClose
}: {
  log: AuditLog;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  // Escape closes the inspector; page scroll is locked while it is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const copyPayload = () => {
    navigator.clipboard
      ?.writeText(JSON.stringify(log.payload, null, 2))
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      })
      .catch(() => { });
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="sv-fade fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="audit-payload-title"
        className="sv-pop relative w-full max-w-2xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl transition-all dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-white/[0.06]">
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-xs ${mono} text-slate-400 dark:text-slate-500`}>{log.id}</span>
              <SeverityPill severity={log.severity} />
            </div>
            <h3 id="audit-payload-title" className="mt-1 text-base font-light text-slate-900 dark:text-white">
              {log.action}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Immutable audit record logged at {new Date(log.timestamp).toUTCString()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          {/* Metadata tags */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 p-2.5 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <p className="text-slate-400">Actor</p>
              <p className="mt-0.5 truncate font-medium text-slate-800 dark:text-slate-200">{log.actor}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 p-2.5 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <p className="text-slate-400">Role</p>
              <p className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">{log.actorRole}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 p-2.5 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <p className="text-slate-400">Origin IP</p>
              <p className={`mt-0.5 font-medium text-slate-800 dark:text-slate-200 ${mono}`}>{log.ipAddress}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 p-2.5 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <p className="text-slate-400">Correlation ID</p>
              <p className={`mt-0.5 truncate font-medium text-indigo-600 dark:text-indigo-400 ${mono}`}>{log.correlationId}</p>
            </div>
          </div>

          {/* JSON Payload viewer */}
          <div>
            <div className="flex items-center justify-between pb-1.5">
              <span className="font-medium text-slate-700 dark:text-slate-300">Event Structured Payload</span>
              <div className="flex items-center gap-3">
                <span className={`text-[10px] text-slate-400 ${mono}`}>application/json</span>
                <button
                  type="button"
                  onClick={copyPayload}
                  className="inline-flex items-center gap-1 rounded-md text-[11px] font-medium text-slate-500 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300"
                >
                  {copied ? <Check className="h-3 w-3 text-teal-500" /> : <Copy className="h-3 w-3" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
            <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-900 p-4 text-[11px] leading-relaxed text-emerald-400 dark:border-white/[0.08] dark:bg-[#030712]">
              {JSON.stringify(log.payload, null, 2)}
            </pre>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Main Page Component ────────────────────────────── */

export default function AuditLogsPage() {
  const [query, setQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState("ALL");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOCK_AUDIT_LOGS.filter((log) => {
      if (severityFilter !== "ALL" && log.severity !== severityFilter) return false;
      if (actionFilter !== "ALL" && log.action !== actionFilter) return false;
      if (!q) return true;
      return (
        log.id.toLowerCase().includes(q) ||
        log.actor.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.correlationId.toLowerCase().includes(q) ||
        log.resourceId.toLowerCase().includes(q)
      );
    });
  }, [query, severityFilter, actionFilter]);

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages);
  const startIdx = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  const hasFilters = Boolean(query) || severityFilter !== "ALL" || actionFilter !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setSeverityFilter("ALL");
    setActionFilter("ALL");
    setPage(1);
  };

  const exportCsv = () => {
    const head = ["Timestamp", "Event", "Actor", "Role", "Tenant", "Resource ID", "Correlation ID", "Origin IP", "Severity"];
    const body = filtered.map((l) =>
      [l.timestamp, l.action, l.actor, l.actorRole, l.tenantCode, l.resourceId, l.correlationId, l.ipAddress, l.severity]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[head.join(","), ...body].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "audit-trail.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const th = "px-5 py-3 text-left text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400";

  return (
    <div className="relative min-h-full">
      {/* Atmosphere Glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-[520px] w-[520px] bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.18),transparent_65%)]" />
        <div className="absolute right-0 top-32 h-[450px] w-[450px] bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.04),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.08),transparent_65%)]" />
      </div>

      <style>{`
        @keyframes sv-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes sv-pop { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: none; } }
        .sv-fade { animation: sv-fade .18s ease-out both; }
        .sv-pop { animation: sv-pop .22s cubic-bezier(.22,1,.36,1) both; }
        @media (prefers-reduced-motion: reduce) { .sv-fade, .sv-pop { animation: none; } }
      `}</style>

      <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`text-[10px] uppercase tracking-[0.28em] text-slate-400 dark:text-slate-500 ${mono}`}>
              Compliance & Security
            </p>
            <h2 className="mt-2 text-[26px] font-light tracking-tight text-slate-900 dark:text-white">
              Audit <span className="text-indigo-600 dark:text-indigo-400">Trail</span>
            </h2>
            <p className="mt-1 text-[14px] font-light text-slate-500 dark:text-slate-400">
              Immutable ledger of administrative, consent, media ingestion, and operator provisioning events (TEN-FR-005, BR-008).
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={exportCsv}
              disabled={filtered.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3.5 text-xs font-light text-slate-700  hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              Export Audit CSV
            </button>
          </div>
        </header>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className={`p-3 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-light text-slate-500 dark:text-slate-400">Total Audit Events</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
                <FileText className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">1,489,200</p>
            <p className="mt-3 font-light text-[11px] text-slate-400">Stored in immutable archive</p>
          </div>

          <div className={`p-3 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-light text-slate-500 dark:text-slate-400">Consent Evidence</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
                <Shield className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">842,120</p>
            <p className="mt-3 font-light text-[11px] font-light text-teal-500">100% compliant with BR-002</p>
          </div>

          <div className={`p-3   ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-light text-slate-500 dark:text-slate-400">Charging Debits</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">512,400</p>
            <p className="mt-3 font-light text-[11px] text-slate-400">SDP transaction reconciliations</p>
          </div>

          <div className={`p-3 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-light text-slate-500 dark:text-slate-400">Security & RBAC Audits</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400">
                <ShieldAlert className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">1,280</p>
            <p className="mt-3 font-light text-[11px] text-slate-400">Admin credentials & policy changes</p>
          </div>
        </div>

        {/* Filter Toolbar */}
        <section className={`p-4 ${card}`}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="group relative min-w-[260px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by event ID, actor, correlation ID, or resource…"
                aria-label="Search audit events"
                className={`${control} w-full pl-10 pr-3.5`}
              />
            </div>

            <div className="flex items-center gap-2">
              <Select
                value={actionFilter}
                onChange={(v) => {
                  setActionFilter(v);
                  setPage(1);
                }}
                options={ACTION_OPTIONS}
                ariaLabel="Filter by event type"
                className="min-w-[200px]"
              />

              <Select
                value={severityFilter}
                onChange={(v) => {
                  setSeverityFilter(v);
                  setPage(1);
                }}
                options={SEVERITY_OPTIONS}
                ariaLabel="Filter by severity"
                className="min-w-[150px]"
              />

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.04]"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Table */}
        <section className={`overflow-hidden ${card}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <th scope="col" className={th}>Timestamp</th>
                  <th scope="col" className={th}>Action / Event</th>
                  <th scope="col" className={th}>Actor & Role</th>
                  <th scope="col" className={th}>Correlation ID</th>
                  <th scope="col" className={th}>Status</th>
                  <th scope="col" className={th}>Origin IP</th>
                  <th scope="col" className={`${th} text-right`}>Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {rows.map((log) => (
                  <tr
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className="cursor-pointer transition-colors hover:bg-indigo-50/40 dark:hover:bg-white/[0.02]"
                  >
                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500 dark:text-slate-400" suppressHydrationWarning>
                      <span className={mono} suppressHydrationWarning>
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                      </span>
                      <p className="text-[11px] text-slate-400" suppressHydrationWarning>
                        {new Date(log.timestamp).toLocaleDateString()}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span className={`inline-block rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-white/[0.04] dark:text-indigo-300 ${mono}`}>
                        {log.action}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{log.actor}</p>
                      <p className="text-[11px] text-slate-400">{log.actorRole}</p>
                    </td>

                    <td className="px-5 py-4">
                      <span className={`text-xs text-indigo-600 dark:text-indigo-400 ${mono}`}>{log.correlationId}</span>
                    </td>

                    <td className="px-5 py-4">
                      <SeverityPill severity={log.severity} />
                    </td>

                    <td className="px-5 py-4">
                      <span className={`text-xs text-slate-500 dark:text-slate-400 ${mono}`}>{log.ipAddress}</span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedLog(log);
                        }}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-400 transition-all duration-200 hover:border-slate-200 hover:bg-white hover:text-slate-700 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.04] dark:hover:text-slate-200"
                        title="Inspect event payload"
                        aria-label={`Inspect payload for ${log.id}`}
                      >
                        <FileCode className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {rows.length === 0 && (
              <div className="flex flex-col items-center px-4 py-16 text-center">
                <div className="relative mb-4 flex h-20 w-20 items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-indigo-500/10 blur-xl dark:bg-indigo-500/20" />
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/60 dark:border-indigo-400/20 dark:bg-indigo-500/10">
                    <Search className="h-7 w-7 text-indigo-500 dark:text-indigo-400" />
                  </div>
                </div>
                <p className="text-base font-medium text-slate-900 dark:text-white">No matching audit events</p>
                <p className="mt-1.5 max-w-sm text-xs font-light leading-relaxed text-slate-500 dark:text-slate-400">
                  We couldn&apos;t find any events matching your search or filters.
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:bg-white/[0.06]"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Table Footer */}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 dark:border-white/[0.06] dark:bg-white/[0.015]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {total === 0 ? (
                "No results"
              ) : (
                <>
                  Showing <span className="font-medium text-slate-700 dark:text-slate-200">{startIdx + 1}</span> to{" "}
                  <span className="font-medium text-slate-700 dark:text-slate-200">{Math.min(startIdx + rows.length, total)}</span> of{" "}
                  <span className="font-medium text-slate-700 dark:text-slate-200">{total}</span> audit records
                </>
              )}
            </p>

            {pages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={current === 1}
                  onClick={() => setPage(current - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1 text-xs text-slate-600 transition-colors hover:bg-white disabled:opacity-40 dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.04]"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={current === pages}
                  onClick={() => setPage(current + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1 text-xs text-slate-600 transition-colors hover:bg-white disabled:opacity-40 dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.04]"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Payload Modal */}
      {selectedLog && <AuditPayloadModal log={selectedLog} onClose={() => setSelectedLog(null)} />}
    </div>
  );
}