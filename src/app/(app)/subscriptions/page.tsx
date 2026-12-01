"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Download,
  Eye,
  Hash,
  Info,
  Loader2,
  Package,
  Plus,
  Radio,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  X,
} from "lucide-react";

import { useTenants } from "@/hooks/use-tenants";
import { useAllSubscriptions, useActivateSubscription, useCreateSubscription, useSubmitContent } from "@/hooks/use-subscribers";
import { MusicLoader } from "@/components/MusicLoader";
import type { Subscription as ApiSubscription } from "@/types/subscriber";

/* ────────────────────────────── Styles & constants ────────────────────────────── */

const PAGE_SIZE = 8;
const mono = "font-mono";
const ring = "outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40";

const card =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";

const control =
  "h-10 rounded-md border border-slate-200 bg-slate-50/80 text-sm text-slate-700 outline-none transition-all duration-200 " +
  "hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-indigo-500 dark:focus:bg-white/[0.05]";

const btnGhost =
  "inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]";
const btnPrimary =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.7)] transition-all hover:bg-indigo-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none " +
  "dark:bg-indigo-500 dark:hover:bg-indigo-400";

const CSS = `
@keyframes sb-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.sb-rise{animation:sb-rise .45s cubic-bezier(.22,1,.36,1) backwards}
@keyframes sb-pop{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}
.sb-pop{animation:sb-pop .24s cubic-bezier(.22,1,.36,1) both}
@keyframes sb-fade{from{opacity:0}to{opacity:1}}
.sb-fade{animation:sb-fade .18s ease-out both}
@keyframes sb-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.sb-bar{transform-origin:0 50%;animation:sb-bar .9s cubic-bezier(.22,1,.36,1) .15s both}
@media (prefers-reduced-motion: reduce){.sb-rise,.sb-pop,.sb-fade,.sb-bar{animation:none}}
`;

/* ────────────────────────────── Types & Mapping ────────────────────────────── */

export type SubscriptionStatus = "ACTIVE" | "PENDING" | "EXPIRED" | "FAILED" | "CANCELLED";

export interface Subscription {
  id: string;
  msisdn: string;
  product: string;
  planName: string;
  duration: string;
  amount: number;
  currency: string;
  autoRenew: boolean;
  operator: string;
  tenantCode: string;
  status: SubscriptionStatus;
  chargeRef: string;
  idempotencyKey: string;
  channel: string;
  consentTimestamp: string;
  termsVersion: string;
  createdAt: string;
  renewAt: string;
  tenantId: string;
  subscriberId: string;
}

function mapApiSubscription(api: ApiSubscription, tenantCode: string): Subscription {
  const metadata = api.metadata || {};
  const channel = (metadata.channel as string) || api.subscriptionSource || "UNKNOWN";
  const msisdn = (metadata.msisdn as string) || "—";
  const operator = (metadata.operatorCode as string) || "—";
  const amount = (metadata.amount as number) || 0;
  const currency = (metadata.currency as string) || "NGN";
  const duration = (metadata.duration as string) || "—";
  const autoRenew = (metadata.autoRenew as boolean) || false;
  const chargeRef = api.externalSubscriptionReference || api.id;
  const idempotencyKey = (metadata.idempotencyKey as string) || api.id;
  const consentTimestamp = (metadata.approvedAt as string) || api.createdAt;
  const termsVersion = (metadata.termsVersion as string) || "1.0";

  return {
    id: api.id,
    msisdn,
    product: api.productName || api.productCode,
    planName: api.productName || api.productCode,
    duration,
    amount,
    currency,
    autoRenew,
    operator,
    tenantCode,
    status: api.status as SubscriptionStatus,
    chargeRef,
    idempotencyKey,
    channel,
    consentTimestamp,
    termsVersion,
    createdAt: api.createdAt,
    renewAt: api.expiresAt,
    tenantId: api.tenantId,
    subscriberId: api.subscriberId,
  };
}

/* ────────────────────────────── Formatting helpers ────────────────────────────── */

function money(amount: number, currency = "NGN") {
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

const shortDate = (iso?: string) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
};

/** "in 12 days" / "3 days ago" plus a tone for how urgent it is. */
function relativeDays(iso?: string): { label: string; tone: "ok" | "soon" | "past" | "none" } {
  const t = iso ? new Date(iso).getTime() : NaN;
  if (Number.isNaN(t)) return { label: "", tone: "none" };
  const days = Math.round((t - Date.now()) / 86_400_000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  const label = Math.abs(days) < 1 ? rtf.format(Math.round((t - Date.now()) / 3_600_000), "hour") : rtf.format(days, "day");
  return { label, tone: days < 0 ? "past" : days <= 3 ? "soon" : "ok" };
}
const REL_TONE = { ok: "text-slate-400", soon: "text-amber-600 dark:text-amber-400", past: "text-rose-500 dark:text-rose-400", none: "text-slate-400" } as const;

/* ────────────────────────────── Custom Dropdown ────────────────────────────── */

type SelectOption = { value: string; label: string; hint?: string };

function SelectMenu({
  label,
  value,
  options,
  onChange,
  placeholder = "Select…",
  leftIcon,
}: {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (v: string) => void;
  placeholder?: string;
  leftIcon?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation(); // close the list, not a surrounding modal
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div ref={ref} className={`relative ${open ? "z-50" : ""}`}>
      <button
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`${control} flex w-full items-center gap-2.5 px-3 text-left ${open ? "!border-indigo-400 shadow-[0_0_0_4px_rgba(99,102,241,0.12)]" : ""}`}
      >
        {leftIcon}
        <span className="min-w-0 flex-1">
          {selected ? (
            <>
              <span className="block truncate text-[13px] font-normal text-slate-700 dark:text-slate-200">{selected.label}</span>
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
          className="sb-pop absolute left-0 right-0 top-full z-50 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.3)] dark:border-white/[0.08] dark:bg-[#0B1120] dark:shadow-[0_18px_40px_-16px_rgba(0,0,0,0.7)]"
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
                  className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors ${active ? "bg-indigo-50 dark:bg-indigo-500/10" : "hover:bg-slate-50 dark:hover:bg-white/[0.04]"}`}
                >
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-[13px] cursor-pointer ${active ? "text-indigo-600 dark:text-indigo-300" : "text-slate-700 dark:text-slate-200"}`}>{o.label}</span>
                    {o.hint && <span className={`block truncate text-[10.5px] text-slate-400 ${mono}`}>{o.hint}</span>}
                  </span>
                  {active && <Check className="h-4 w-4 shrink-0 text-indigo-500" />}
                </button>
              </li>
            );
          })}
          {options.length === 0 && <li className="px-3 py-3 text-center text-xs text-slate-400">No options</li>}
        </ul>
      )}
    </div>
  );
}

/* ────────────────────────────── Status & product badges ────────────────────────────── */

function StatusPill({ status }: { status: SubscriptionStatus }) {
  const configs: Record<SubscriptionStatus, { bg: string; text: string; dot: string }> = {
    ACTIVE: { bg: "bg-teal-50 ring-teal-600/15 dark:bg-teal-500/10 dark:ring-teal-400/20", text: "text-teal-700 dark:text-teal-300", dot: "bg-teal-400 shadow-[0_0_6px_rgba(45,212,191,0.9)]" },
    PENDING: { bg: "bg-amber-50 ring-amber-600/20 dark:bg-amber-500/10 dark:ring-amber-400/20", text: "text-amber-700 dark:text-amber-300", dot: "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]" },
    EXPIRED: { bg: "bg-slate-100 ring-slate-600/15 dark:bg-white/[0.05] dark:ring-white/[0.08]", text: "text-slate-600 dark:text-slate-400", dot: "bg-slate-400" },
    FAILED: { bg: "bg-rose-50 ring-rose-600/15 dark:bg-rose-500/10 dark:ring-rose-400/20", text: "text-rose-700 dark:text-rose-400", dot: "bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.9)]" },
    CANCELLED: { bg: "bg-slate-100 ring-slate-600/15 dark:bg-white/[0.05] dark:ring-white/[0.08]", text: "text-slate-500 dark:text-slate-400", dot: "bg-slate-400" },
  };
  const c = configs[status] || configs.EXPIRED;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-light ring-1 ring-inset ${c.bg} ${c.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {status}
    </span>
  );
}

function ProductBadge({ product }: { product: string }) {
  const styles: Record<string, string> = {
    NameTune: "bg-purple-50 text-purple-700 ring-purple-600/15 dark:bg-purple-500/10 dark:text-purple-300 dark:ring-purple-400/20",
    SmartBiz: "bg-indigo-50 text-indigo-700 ring-indigo-600/15 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20",
    BdayHype: "bg-pink-50 text-pink-700 ring-pink-600/15 dark:bg-pink-500/10 dark:text-pink-300 dark:ring-pink-400/20",
  };
  const style = styles[product] || "bg-slate-100 text-slate-700 ring-slate-600/15 dark:bg-white/[0.05] dark:text-slate-300 dark:ring-white/[0.08]";
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${style}`}>{product}</span>;
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
      onClick={async (e) => {
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          window.setTimeout(() => setDone(false), 1300);
        } catch {
          /* clipboard blocked */
        }
      }}
      className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.08] dark:hover:text-slate-200 ${ring}`}
    >
      {done ? <Check className="h-3.5 w-3.5 text-teal-500" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

/** Shared shell for both dialogs: backdrop, Escape to close, scroll lock. */
function Dialog({ labelledBy, size, onClose, children }: { labelledBy: string; size: string; onClose: () => void; children: ReactNode }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = prev;
    };
  }, []);
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <style>{CSS}</style>
      <div className="sb-fade fixed inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => closeRef.current()} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`sb-pop relative flex max-h-[90vh] w-full ${size} flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

const closeBtn = `grid cursor-pointer h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200 ${ring}`;

/* ────────────────────────────── Subscription Entitlement (detail dialog) ────────────────────────────── */

function SubscriptionDrawer({
  sub,
  onClose,
  onActivate,
  onSubmitContent,
  isActivating,
  isSubmitting,
}: {
  sub: Subscription;
  onClose: () => void;
  onActivate: () => void;
  onSubmitContent: () => void;
  isActivating: boolean;
  isSubmitting: boolean;
}) {
  const start = new Date(sub.createdAt).getTime();
  const end = new Date(sub.renewAt).getTime();
  const validWindow = !Number.isNaN(start) && !Number.isNaN(end) && end > start;
  const progress = validWindow ? Math.min(1, Math.max(0, (Date.now() - start) / (end - start))) : 0;
  const renews = sub.autoRenew && sub.status === "ACTIVE";
  const rel = relativeDays(sub.renewAt);

  const tiles: { icon: typeof Clock; label: string; value: string }[] = [
    { icon: Clock, label: "Validity window", value: sub.duration },
    { icon: RefreshCw, label: "Auto-renewal", value: sub.autoRenew ? "Enabled (BR-010)" : "One-time pass" },
    { icon: Smartphone, label: "Operator", value: sub.operator },
    { icon: Building2, label: "Tenant", value: sub.tenantCode },
  ];

  const facts: { label: string; value: ReactNode; copy?: string; icon: typeof Clock }[] = [
    { icon: Radio, label: "Opt-in channel", value: <span className="font-medium">{sub.channel}</span> },
    { icon: Calendar, label: "Consent timestamp", value: <span className={mono}>{new Date(sub.consentTimestamp).toUTCString()}</span> },
    { icon: Info, label: "Terms version", value: <span className={mono}>{sub.termsVersion}</span> },
    { icon: CreditCard, label: "Charge transaction ref", value: <span className={`text-indigo-600 dark:text-indigo-400 ${mono}`}>{sub.chargeRef}</span>, copy: sub.chargeRef },
    { icon: Hash, label: "Idempotency key", value: <span className={`text-slate-500 dark:text-slate-400 ${mono}`}>{sub.idempotencyKey}</span>, copy: sub.idempotencyKey },
  ];

  return (
    <Dialog labelledBy="sub-detail-title" size="max-w-xl" onClose={onClose}>
      {/* Header */}
      <div className="relative border-b border-slate-100 px-6 pb-4 pt-5 dark:border-white/[0.06]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,0.12),transparent_70%)]" />
        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={sub.status} />
              <span className={`inline-flex min-w-0 items-center gap-1 rounded-md bg-slate-100 py-0.5 pl-2 pr-0.5 text-[11px] text-slate-500 dark:bg-white/[0.05] dark:text-slate-400 ${mono}`}>
                <span className="max-w-[210px] truncate">{sub.id}</span>
                <CopyButton text={sub.id} label="subscription ID" />
              </span>
            </div>
            <h3 id="sub-detail-title" className="mt-2.5 text-lg font-light tracking-tight text-slate-900 dark:text-white">Subscription Entitlement</h3>
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-400">Correlated charging and subscriber consent record (CHG-FR-001/002)</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}><X className="h-4 w-4" /></button>
        </div>
      </div>

      {/* Body */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs">
        {/* Hero */}
        <div className="sb-rise rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 to-white p-4 dark:border-indigo-400/15 dark:from-indigo-500/[0.07] dark:to-transparent">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-indigo-600 shadow-sm ring-1 ring-inset ring-indigo-200/70 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/20"><Smartphone className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Subscriber line</p>
                <p className={`truncate text-[17px] font-medium tracking-tight text-slate-900 dark:text-white ${mono}`}>{sub.msisdn}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <ProductBadge product={sub.product} />
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">{sub.planName}</span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Tariff price</p>
              <p className="text-[22px] font-light leading-tight tracking-tight tabular-nums text-slate-900 dark:text-white">{money(sub.amount, sub.currency)}</p>
              <p className="text-[11px] text-slate-400">per {sub.duration}</p>
            </div>
          </div>

          {validWindow && (
            <div className="mt-4">
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200/70 dark:bg-white/[0.08]">
                <div className="sb-bar h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500" style={{ width: `${Math.max(3, progress * 100)}%` }} />
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 text-[11px] tabular-nums text-slate-400 dark:text-slate-400" suppressHydrationWarning>
                <span>Started {shortDate(sub.createdAt)}</span>
                <span className="text-right">
                  {renews ? "Renews" : "Expires"} {shortDate(sub.renewAt)}
                  {rel.label && <span className={`ml-1.5 ${REL_TONE[rel.tone]}`}>({rel.label})</span>}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Facts */}
        <div className="sb-rise grid grid-cols-2 gap-2.5 sm:grid-cols-4" style={{ animationDelay: "60ms" }}>
          {tiles.map(({ icon: I, label, value }) => (
            <div key={label} className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <p className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500"><I className="h-3 w-3" />{label}</p>
              <p className="mt-1.5 truncate text-[13px] font-medium text-slate-800 dark:text-slate-100" title={value}>{value}</p>
            </div>
          ))}
        </div>

        {/* Compliance */}
        <section className="sb-rise rounded-xl border border-slate-200/80 dark:border-white/[0.06] dark:bg-white/[0.01]" style={{ animationDelay: "120ms" }}>
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-white/[0.06]">
            <ShieldCheck className="h-4 w-4 text-teal-500" />
            <h4 className="text-[13px] font-medium text-slate-500 dark:text-slate-200">Consent &amp; Charging Verification (BR-002)</h4>
          </div>
          <dl className="divide-y divide-slate-100 px-4 dark:divide-white/[0.05]">
            {facts.map(({ icon: I, label, value, copy }) => (
              <div key={label} className="flex items-center justify-between gap-4 py-2.5">
                <dt className="flex shrink-0 items-center gap-2 text-slate-400"><I className="h-3.5 w-3.5" />{label}</dt>
                <dd className="flex min-w-0 items-center gap-1 text-right text-[11.5px] text-slate-700 dark:text-slate-300">
                  <span className="min-w-0 truncate">{value}</span>
                  {copy && <CopyButton text={copy} label={label.toLowerCase()} />}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-6 py-3.5 dark:border-white/[0.06] dark:bg-white/[0.015]">
        <div className="flex gap-2">
          {sub.status === "PENDING" && (
            <button type="button" onClick={onActivate} disabled={isActivating} className={btnPrimary}>
              {isActivating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isActivating ? "Activating…" : "Activate"}
            </button>
          )}
          {sub.status === "ACTIVE" && (
            <button type="button" onClick={onSubmitContent} disabled={isSubmitting} className={btnGhost}>
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isSubmitting ? "Submitting…" : "Submit Content"}
            </button>
          )}
        </div>
        <button type="button" onClick={onClose} className={btnGhost}>Close Details</button>
      </div>
    </Dialog>
  );
}

/* ────────────────────────────── Create Subscription Modal ────────────────────────────── */

function FormField({ id, label, hint, icon: Icon, children }: { id?: string; label: string; hint?: string; icon?: typeof User; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
        {Icon && <Icon className="h-3.5 w-3.5 text-slate-400" />}
        {label}
        <span className="text-rose-500" aria-hidden="true">*</span>
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">{hint}</p>}
    </div>
  );
}

function CreateSubscriptionModal({
  tenants,
  onClose,
  onCreate,
  isCreating,
}: {
  tenants: { id: string; name: string; tenantCode: string }[];
  onClose: () => void;
  onCreate: (tenantId: string, subscriberId: string, payload: { productId: string; tenantOperatorId: string; subscriptionSource: string; metadata?: Record<string, unknown> }) => void;
  isCreating: boolean;
}) {
  const [tenantId, setTenantId] = useState("");
  const [subscriberId, setSubscriberId] = useState("");
  const [productId, setProductId] = useState("");
  const [tenantOperatorId, setTenantOperatorId] = useState("");

  const ready = Boolean(tenantId && subscriberId && productId && tenantOperatorId);
  const remaining = [tenantId, subscriberId, productId, tenantOperatorId].filter((v) => !v).length;

  const submit = () => {
    if (!ready) return;
    onCreate(tenantId, subscriberId, {
      productId,
      tenantOperatorId,
      subscriptionSource: "ADMIN",
      metadata: { channel: "WEB", campaign: "ADMIN_CREATE" },
    });
  };

  const field = `${control} w-full pl-9 pr-3 text-[13px] ${mono}`;

  return (
    <Dialog labelledBy="create-sub-title" size="max-w-md" onClose={onClose}>
      <div className="relative border-b border-slate-100 px-6 pb-4 pt-5 dark:border-white/[0.06]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-[radial-gradient(ellipse_at_top_left,rgba(99,102,241,0.12),transparent_70%)]" />
        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-500/15 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/20"><Plus className="h-5 w-5" /></span>
            <div>
              <h3 id="create-sub-title" className="text-lg font-light tracking-tight text-slate-900 dark:text-white">Create Subscription</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Create a new subscription for a subscriber</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}><X className="h-4 w-4" /></button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          <FormField label="Tenant" icon={Building2}>
            <SelectMenu
              label="Tenant"
              value={tenantId}
              onChange={setTenantId}
              options={tenants.map((t) => ({ value: t.id, label: t.name, hint: t.tenantCode }))}
              placeholder="Select tenant…"
            />
          </FormField>

          <FormField id="cs-subscriber" label="Subscriber ID" icon={User}>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input id="cs-subscriber" type="text" value={subscriberId} onChange={(e) => setSubscriberId(e.target.value)} placeholder="Enter subscriber ID" autoComplete="off" className={field} />
            </div>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="cs-product" label="Product ID" icon={Package}>
              <div className="relative">
                <Package className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input id="cs-product" type="text" value={productId} onChange={(e) => setProductId(e.target.value)} placeholder="Enter product ID" autoComplete="off" className={field} />
              </div>
            </FormField>
            <FormField id="cs-operator" label="Tenant Operator ID" icon={Radio}>
              <div className="relative">
                <Radio className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input id="cs-operator" type="text" value={tenantOperatorId} onChange={(e) => setTenantOperatorId(e.target.value)} placeholder="Enter operator ID" autoComplete="off" className={field} />
              </div>
            </FormField>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg bg-slate-50 px-3.5 py-3 text-[11px] leading-relaxed text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <p>
              Created from the admin portal with source <span className={`rounded bg-white px-1 py-px text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-white/[0.06] dark:text-slate-200 dark:ring-white/[0.08] ${mono}`}>ADMIN</span> on channel{" "}
              <span className={`rounded bg-white px-1 py-px text-slate-700 ring-1 ring-inset ring-slate-200 dark:bg-white/[0.06] dark:text-slate-200 dark:ring-white/[0.08] ${mono}`}>WEB</span>.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-3.5 dark:border-white/[0.06] dark:bg-white/[0.015]">
          <p className="text-[11px] text-slate-400" aria-live="polite">
            {ready ? "Ready to create" : `${remaining} ${remaining === 1 ? "field" : "fields"} left`}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={btnGhost}>Cancel</button>
            <button type="submit" disabled={!ready || isCreating} className={btnPrimary}>
              {isCreating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {isCreating ? "Creating…" : "Create"}
            </button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

/* ────────────────────────────── Main Page Component ────────────────────────────── */

const GRID = "xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1.4fr)_88px_112px_minmax(0,1fr)_minmax(0,1fr)_44px]";

function KpiCard({
  icon: Icon, label, value, hint, hintClass, tone, onClick, active, delay,
}: {
  icon: typeof Clock; label: string; value: string; hint: string; hintClass: string; tone: string;
  onClick?: () => void; active?: boolean; delay: number;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-light text-slate-500 dark:text-slate-400">{label}</span>
        <span className={`grid h-9 w-9 place-items-center rounded-lg transition-transform duration-300 group-hover:scale-105 ${tone}`}><Icon className="h-4 w-4" /></span>
      </div>
      <p className="mt-3 text-[28px] font-light leading-none tracking-tight tabular-nums text-slate-900 dark:text-white">{value}</p>
      <p className={`mt-2.5 text-[11px] font-light ${hintClass}`}>{hint}</p>
    </>
  );
  const cls = `${card} sb-rise group p-4 text-left transition duration-300 ${onClick ? `cursor-pointer hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-white/[0.16] ${ring}` : ""} ${active ? "!border-indigo-300 ring-1 ring-indigo-300/60 dark:!border-indigo-400/40 dark:ring-indigo-400/30" : ""}`;
  return onClick ? (
    <button type="button" onClick={onClick} aria-pressed={active} className={cls} style={{ animationDelay: `${delay}ms` }}>{body}</button>
  ) : (
    <div className={cls} style={{ animationDelay: `${delay}ms` }}>{body}</div>
  );
}

export default function SubscriptionsPage() {
  const { data: tenants } = useTenants();
  const { subscriptions: apiSubscriptions, isLoading } = useAllSubscriptions(tenants);
  const { mutate: activateSub, isPending: isActivating } = useActivateSubscription();
  const { mutate: submitContent, isPending: isSubmitting } = useSubmitContent();
  const { mutate: createSub, isPending: isCreating } = useCreateSubscription();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [productFilter, setProductFilter] = useState<string>("ALL");
  const [selectedSub, setSelectedSub] = useState<Subscription | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [page, setPage] = useState(1);

  const subscriptions = useMemo(() => {
    const tenantMap = new Map((tenants ?? []).map((t) => [t.id, t.tenantCode]));
    return apiSubscriptions.map((api) => mapApiSubscription(api, tenantMap.get(api.tenantId) || "—"));
  }, [apiSubscriptions, tenants]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subscriptions.filter((sub) => {
      if (statusFilter !== "ALL" && sub.status !== statusFilter) return false;
      if (productFilter !== "ALL" && sub.product !== productFilter) return false;
      if (!q) return true;
      return (
        sub.msisdn.toLowerCase().includes(q) ||
        sub.chargeRef.toLowerCase().includes(q) ||
        sub.id.toLowerCase().includes(q) ||
        sub.operator.toLowerCase().includes(q)
      );
    });
  }, [subscriptions, query, statusFilter, productFilter]);

  const total = filtered.length;

  const activeSubs = subscriptions.filter((s) => s.status === "ACTIVE");
  const autoRenewPct = activeSubs.length ? Math.round((activeSubs.filter((s) => s.autoRenew).length / activeSubs.length) * 100) : 0;
  const pendingCount = subscriptions.filter((s) => s.status === "PENDING").length;
  const bdayhypeCount = activeSubs.filter((s) => s.product === "BdayHype").length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages);
  const startIdx = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(startIdx, startIdx + PAGE_SIZE);
  const hasFilters = Boolean(query) || statusFilter !== "ALL" || productFilter !== "ALL";

  const clearFilters = () => {
    setQuery("");
    setStatusFilter("ALL");
    setProductFilter("ALL");
    setPage(1);
  };
  const quick = (status: string, product: string) => {
    setQuery("");
    setStatusFilter(status);
    setProductFilter(product);
    setPage(1);
  };

  if (isLoading) {
    return (
      <div className="relative grid min-h-[600px] place-items-center">
        <MusicLoader label="Loading subscriptions" />
      </div>
    );
  }

  const pageNumbers = Array.from({ length: Math.min(5, pages) }, (_, k) => Math.max(1, Math.min(current - 2, pages - 4)) + k);

  return (
    <div className="relative min-h-full">
      <style>{CSS}</style>

      {/* Atmosphere Glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-[520px] w-[520px] bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.18),transparent_65%)]" />
        <div className="absolute right-0 top-32 h-[450px] w-[450px] bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.04),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.08),transparent_65%)]" />
      </div>

      <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`text-[10px] uppercase tracking-[0.28em] text-slate-400 dark:text-slate-500 ${mono}`}>Commerce &amp; Charging Engine</p>
            <h2 className="mt-2 text-[26px] font-light tracking-tight text-slate-900 dark:text-white">
              Subscription <span className="text-indigo-600 dark:text-indigo-400">Management</span>
            </h2>
            <p className="mt-1 max-w-[64ch] text-[13px] font-light text-slate-500 dark:text-slate-400">
              Monitor active service passes, recurring subscriber debits, and consent audit logs (CHG-FR-001/007).
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setShowCreateModal(true)} className={`group ${btnPrimary} ${ring}`}>
              <Plus className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-90" />
              Create Subscription
            </button>
            <button type="button" className={`${btnGhost} ${ring}`}>
              <Download className="h-3.5 w-3.5 text-slate-400" />
              Export Records
            </button>
          </div>
        </header>

        {/* KPI cards */}
        <section aria-label="Subscription summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiCard icon={CreditCard} label="Active Subscriptions" value={activeSubs.length.toLocaleString()} hint={`${autoRenewPct}% auto-renewing`} hintClass="text-teal-600 dark:text-teal-400" tone="bg-teal-500/10 text-teal-500" onClick={() => quick("ACTIVE", "ALL")} active={!query && statusFilter === "ACTIVE" && productFilter === "ALL"} delay={0} />
          <KpiCard icon={Sparkles} label="Today's Debits" value="—" hint="Billing feed not connected" hintClass="text-slate-400" tone="bg-indigo-500/10 text-indigo-500" delay={50} />
          <KpiCard icon={Clock} label="Pending Charging" value={pendingCount.toLocaleString()} hint="Awaiting activation" hintClass="text-amber-600 dark:text-amber-400" tone="bg-amber-500/10 text-amber-500" onClick={() => quick("PENDING", "ALL")} active={!query && statusFilter === "PENDING" && productFilter === "ALL"} delay={100} />
          <KpiCard icon={Calendar} label="BdayHype Passes" value={bdayhypeCount.toLocaleString()} hint="Active 24h & 72h passes" hintClass="text-slate-400" tone="bg-pink-500/10 text-pink-500" onClick={() => quick("ACTIVE", "BdayHype")} active={!query && statusFilter === "ACTIVE" && productFilter === "BdayHype"} delay={150} />
        </section>

        {/* Table card */}
        <section className={`${card} sb-rise`} style={{ animationDelay: "200ms" }} aria-label="Subscriptions">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4 dark:border-white/[0.06]">
            <div className="relative min-w-[260px] flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by MSISDN, charge ref, or subscription ID…"
                aria-label="Search subscriptions"
                className={`${control} w-full pl-10 pr-3.5`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-[170px]">
                <SelectMenu
                  label="Product"
                  value={productFilter}
                  onChange={(v) => {
                    setProductFilter(v);
                    setPage(1);
                  }}
                  options={[
                    { value: "ALL", label: "All Products" },
                    { value: "NameTune", label: "NameTune" },
                    { value: "SmartBiz", label: "SmartBiz" },
                    { value: "BdayHype", label: "BdayHype" },
                  ]}
                />
              </div>
              <div className="w-[150px]">
                <SelectMenu
                  label="Status"
                  value={statusFilter}
                  onChange={(v) => {
                    setStatusFilter(v);
                    setPage(1);
                  }}
                  options={[
                    { value: "ALL", label: "All Statuses" },
                    { value: "ACTIVE", label: "Active" },
                    { value: "PENDING", label: "Pending" },
                    { value: "EXPIRED", label: "Expired" },
                    { value: "FAILED", label: "Failed" },
                  ]}
                />
              </div>
              {hasFilters && (
                <button type="button" onClick={clearFilters} className={`sb-fade inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.04] ${ring}`}>
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Column headings (xl and up) */}
          <div className={`hidden items-center gap-x-4 border-b border-slate-100 bg-slate-50/80 px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-slate-400 xl:grid ${GRID}`}>
            <span>Subscriber</span>
            <span>Plan &amp; Tariff</span>
            <span>Operator</span>
            <span>Status</span>
            <span>Charge Ref</span>
            <span>Renew / Expiry</span>
            <span className="text-right"><span className="sr-only">Actions</span></span>
          </div>

          {rows.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-14 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-500 dark:bg-indigo-500/10 dark:text-indigo-300">
                {hasFilters ? <Search className="h-5 w-5" /> : <Smartphone className="h-5 w-5" />}
              </span>
              <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">No subscriptions found</p>
              <p className="mt-1 max-w-[40ch] text-xs text-slate-500 dark:text-slate-400">
                {hasFilters ? "Nothing matches the current filters. Try widening them." : "Create the first subscription to see it here."}
              </p>
              <div className="mt-4 flex gap-2">
                {hasFilters && <button type="button" onClick={clearFilters} className={`${btnGhost} ${ring}`}>Clear filters</button>}
                <button type="button" onClick={() => setShowCreateModal(true)} className={`${btnPrimary} ${ring}`}><Plus className="h-3.5 w-3.5" />Create Subscription</button>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-white/[0.05]">
              {rows.map((s, idx) => {
                const rel = relativeDays(s.renewAt);
                const renewLabel = s.autoRenew && s.status === "ACTIVE" ? "Renews" : "Expires";
                const identity = (
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-indigo-500/10 to-violet-500/10 text-indigo-600 ring-1 ring-inset ring-indigo-500/20 dark:from-indigo-500/20 dark:to-violet-500/20 dark:text-indigo-300 dark:ring-indigo-400/20">
                      <Smartphone className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className={`truncate text-sm font-medium text-slate-900 dark:text-white ${mono}`}>{s.msisdn}</p>
                      <p className="truncate text-[11px] text-slate-400">Via {s.channel}</p>
                    </div>
                  </div>
                );
                const plan = (
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ProductBadge product={s.product} />
                      {s.autoRenew && (
                        <span title="Auto-renewal enabled" className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-white/[0.06] dark:text-slate-400">
                          <RefreshCw className="h-2.5 w-2.5" />Auto
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-[11.5px] text-slate-500 dark:text-slate-400">
                      <span className="font-medium tabular-nums text-slate-800 dark:text-slate-200">{money(s.amount, s.currency)}</span> / {s.duration}
                    </p>
                  </div>
                );
                const op = <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-white/[0.05] dark:text-slate-300">{s.operator}</span>;
                const ref = (
                  <span className="group/ref inline-flex max-w-full items-center gap-0.5">
                    <span title={s.chargeRef} className={`truncate text-xs text-slate-500 dark:text-slate-400 ${mono}`}>{s.chargeRef}</span>
                    <span className="opacity-0 transition-opacity focus-within:opacity-100 group-hover/ref:opacity-100"><CopyButton text={s.chargeRef} label="charge reference" /></span>
                  </span>
                );
                const renew = (
                  <div className="text-xs leading-snug" suppressHydrationWarning>
                    <span className="block text-slate-700 dark:text-slate-300"><span className="text-slate-400">{renewLabel} </span>{shortDate(s.renewAt)}</span>
                    {rel.label && <span className={`block text-[11px] ${REL_TONE[rel.tone]}`}>{rel.label}</span>}
                  </div>
                );
                const view = (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSub(s);
                    }}
                    className={`grid h-8 w-8 place-items-center rounded-lg border border-transparent text-slate-400 transition-all hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:border-indigo-400/20 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300 ${ring}`}
                    title="View subscription details"
                    aria-label={`View details for ${s.msisdn}`}
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                );
                return (
                  <li
                    key={s.id}
                    onClick={() => setSelectedSub(s)}
                    className={`sb-rise group relative grid cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2.5 px-5 py-3.5 transition-colors duration-200 before:absolute before:bottom-3 before:left-0 before:top-3 before:w-[3px] before:origin-center before:scale-y-0 before:rounded-r-full before:bg-indigo-500 before:transition-transform before:duration-300 hover:bg-indigo-50/40 hover:before:scale-y-100 dark:hover:bg-white/[0.025] ${GRID}`}
                    style={{ animationDelay: `${Math.min(idx, 8) * 35}ms` }}
                  >
                    {/* Compact layout (below xl) */}
                    <div className="min-w-0 space-y-2.5 xl:hidden">
                      {identity}
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-12">
                        {plan}
                        {op}
                        {renew}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2 xl:hidden">
                      <StatusPill status={s.status} />
                      {view}
                    </div>

                    {/* Table cells (xl and up) */}
                    <div className="hidden min-w-0 xl:block">{identity}</div>
                    <div className="hidden min-w-0 xl:block">{plan}</div>
                    <div className="hidden xl:block">{op}</div>
                    <div className="hidden xl:block"><StatusPill status={s.status} /></div>
                    <div className="hidden min-w-0 xl:block">{ref}</div>
                    <div className="hidden xl:block">{renew}</div>
                    <div className="hidden justify-end xl:flex">{view}</div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3 dark:border-white/[0.06] dark:bg-white/[0.015]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {total === 0 ? (
                "No subscriptions"
              ) : (
                <>
                  Showing <span className="font-medium text-slate-700 dark:text-slate-200">{startIdx + 1}</span> to{" "}
                  <span className="font-medium text-slate-700 dark:text-slate-200">{Math.min(startIdx + rows.length, total)}</span> of{" "}
                  <span className="font-medium text-slate-700 dark:text-slate-200">{total}</span> subscriptions
                </>
              )}
            </p>

            {pages > 1 && (
              <div className="flex items-center gap-1.5">
                <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => setPage(current - 1)} className={`grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-500 dark:border-white/[0.08] dark:text-slate-300 dark:hover:border-indigo-400/30 dark:hover:text-indigo-300 ${ring}`}>
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {pageNumbers.map((p) => (
                  <button key={p} type="button" aria-current={p === current ? "page" : undefined} onClick={() => setPage(p)} className={`h-8 min-w-8 rounded-lg px-2 text-xs font-medium tabular-nums transition-colors ${ring} ${p === current ? "bg-indigo-600 text-white shadow-sm dark:bg-indigo-500" : "text-slate-600 hover:bg-white dark:text-slate-400 dark:hover:bg-white/[0.05]"}`}>
                    {p}
                  </button>
                ))}
                <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => setPage(current + 1)} className={`grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-500 dark:border-white/[0.08] dark:text-slate-300 dark:hover:border-indigo-400/30 dark:hover:text-indigo-300 ${ring}`}>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Create Subscription Modal */}
      {showCreateModal && (
        <CreateSubscriptionModal
          tenants={tenants ?? []}
          onClose={() => setShowCreateModal(false)}
          onCreate={(tenantId, subscriberId, payload) => {
            createSub(
              { tenantId, subscriberId, payload },
              {
                onSuccess: () => {
                  setShowCreateModal(false);
                },
              }
            );
          }}
          isCreating={isCreating}
        />
      )}

      {/* Details Drawer */}
      {selectedSub && (
        <SubscriptionDrawer
          sub={selectedSub}
          onClose={() => setSelectedSub(null)}
          onActivate={() => {
            activateSub(
              {
                tenantId: selectedSub.tenantId,
                subscriberId: selectedSub.subscriberId,
                subscriptionId: selectedSub.id,
                payload: {
                  expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
                  externalSubscriptionReference: `SIM-ACTIVATE-${selectedSub.id.slice(0, 8)}`,
                },
              },
              { onSuccess: () => setSelectedSub(null) }
            );
          }}
          onSubmitContent={() => {
            submitContent(
              {
                tenantId: selectedSub.tenantId,
                subscriberId: selectedSub.subscriberId,
                subscriptionId: selectedSub.id,
                payload: {
                  audioAssetId: "8d731e40-18d4-4bb9-9b9b-efaa13c7f310",
                },
              },
              { onSuccess: () => setSelectedSub(null) }
            );
          }}
          isActivating={isActivating}
          isSubmitting={isSubmitting}
        />
      )}
    </div>
  );
}