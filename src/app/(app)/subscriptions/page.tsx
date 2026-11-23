"use client";

import { useMemo, useState } from "react";
import {
  Download,
  Eye,
  Search,
  X,
  CreditCard,
  Calendar,
  Clock,
  Sparkles,
  Smartphone
} from "lucide-react";
import { createPortal } from "react-dom";

/* ────────────────────────────── Types & Mock Data ────────────────────────────── */

export type SubscriptionStatus = "ACTIVE" | "PENDING" | "EXPIRED" | "FAILED" | "CANCELLED";

export interface Subscription {
  id: string;
  msisdn: string;
  product: "NameTune" | "SmartBiz" | "BdayHype";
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
  channel: "USSD" | "WhatsApp" | "SMS_Handoff";
  consentTimestamp: string;
  termsVersion: string;
  createdAt: string;
  renewAt: string;
}

const MOCK_SUBSCRIPTIONS: Subscription[] = [
  {
    id: "sub_98a71f01",
    msisdn: "+234 803 451 8920",
    product: "NameTune",
    planName: "Monthly Auto-Renew",
    duration: "30 Days",
    amount: 500,
    currency: "NGN",
    autoRenew: true,
    operator: "MTN Nigeria",
    tenantCode: "TELEMAGIC",
    status: "ACTIVE",
    chargeRef: "chg_mtn_991823102",
    idempotencyKey: "idem_nt_8034518920_20261101",
    channel: "WhatsApp",
    consentTimestamp: "2026-11-01T09:14:22Z",
    termsVersion: "v1.2-festive",
    createdAt: "2026-11-01T09:15:00Z",
    renewAt: "2026-12-01T09:15:00Z"
  },
  {
    id: "sub_98a71f02",
    msisdn: "+234 802 119 4432",
    product: "SmartBiz",
    planName: "Business Pro Tier",
    duration: "30 Days",
    amount: 1500,
    currency: "NGN",
    autoRenew: true,
    operator: "Airtel Nigeria",
    tenantCode: "TELEMAGIC",
    status: "ACTIVE",
    chargeRef: "chg_airtel_5521094",
    idempotencyKey: "idem_sb_8021194432_20261102",
    channel: "USSD",
    consentTimestamp: "2026-11-02T14:20:10Z",
    termsVersion: "v1.2-festive",
    createdAt: "2026-11-02T14:21:00Z",
    renewAt: "2026-12-02T14:21:00Z"
  },
  {
    id: "sub_98a71f03",
    msisdn: "+234 805 772 3019",
    product: "BdayHype",
    planName: "Celebrant 72-Hour Pass",
    duration: "72 Hours",
    amount: 350,
    currency: "NGN",
    autoRenew: false,
    operator: "Glo Mobile",
    tenantCode: "TELEMAGIC",
    status: "ACTIVE",
    chargeRef: "chg_glo_4102981",
    idempotencyKey: "idem_bh_8057723019_20261120",
    channel: "WhatsApp",
    consentTimestamp: "2026-11-20T18:45:00Z",
    termsVersion: "v1.2-festive",
    createdAt: "2026-11-20T18:46:12Z",
    renewAt: "2026-11-23T18:46:12Z"
  },
  {
    id: "sub_98a71f04",
    msisdn: "+234 809 332 1109",
    product: "BdayHype",
    planName: "Birthday 24-Hour Pass",
    duration: "24 Hours",
    amount: 150,
    currency: "NGN",
    autoRenew: false,
    operator: "9mobile",
    tenantCode: "TELEMAGIC",
    status: "EXPIRED",
    chargeRef: "chg_9mob_1092831",
    idempotencyKey: "idem_bh_8093321109_20261118",
    channel: "USSD",
    consentTimestamp: "2026-11-18T08:12:00Z",
    termsVersion: "v1.2-festive",
    createdAt: "2026-11-18T08:13:05Z",
    renewAt: "2026-11-19T08:13:05Z"
  },
  {
    id: "sub_98a71f05",
    msisdn: "+234 814 661 9081",
    product: "NameTune",
    planName: "Weekly Tune Pass",
    duration: "7 Days",
    amount: 200,
    currency: "NGN",
    autoRenew: true,
    operator: "MTN Nigeria",
    tenantCode: "TELEMAGIC",
    status: "PENDING",
    chargeRef: "chg_mtn_pending_001",
    idempotencyKey: "idem_nt_8146619081_20261122",
    channel: "WhatsApp",
    consentTimestamp: "2026-11-22T12:01:00Z",
    termsVersion: "v1.2-festive",
    createdAt: "2026-11-22T12:02:18Z",
    renewAt: "2026-11-29T12:02:18Z"
  },
  {
    id: "sub_98a71f06",
    msisdn: "+234 703 881 2290",
    product: "SmartBiz",
    planName: "Business Pro Tier",
    duration: "30 Days",
    amount: 1500,
    currency: "NGN",
    autoRenew: true,
    operator: "MTN Nigeria",
    tenantCode: "TELEMAGIC",
    status: "FAILED",
    chargeRef: "chg_mtn_insufficient_bal",
    idempotencyKey: "idem_sb_7038812290_20261121",
    channel: "USSD",
    consentTimestamp: "2026-11-21T10:11:00Z",
    termsVersion: "v1.2-festive",
    createdAt: "2026-11-21T10:12:30Z",
    renewAt: "2026-12-21T10:12:30Z"
  }
];

const PAGE_SIZE = 8;
const mono = "font-mono";
const card =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";

const control =
  "h-10 rounded-md border border-slate-200 bg-slate-50/80 text-sm text-slate-700 outline-none transition-all duration-200 " +
  "hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-indigo-500 dark:focus:bg-white/[0.05]";

/* ────────────────────────────── Status Pill ────────────────────────────── */

function StatusPill({ status }: { status: SubscriptionStatus }) {
  const configs: Record<SubscriptionStatus, { bg: string; text: string; dot: string }> = {
    ACTIVE: {
      bg: "bg-teal-50 ring-teal-600/15 dark:bg-teal-500/10 dark:ring-teal-400/20",
      text: "text-teal-700 dark:text-teal-300",
      dot: "bg-teal-400 shadow-[0_0_6px_rgba(45,212,191,0.9)]"
    },
    PENDING: {
      bg: "bg-amber-50 ring-amber-600/20 dark:bg-amber-500/10 dark:ring-amber-400/20",
      text: "text-amber-700 dark:text-amber-300",
      dot: "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]"
    },
    EXPIRED: {
      bg: "bg-slate-100 ring-slate-600/15 dark:bg-white/[0.05] dark:ring-white/[0.08]",
      text: "text-slate-600 dark:text-slate-400",
      dot: "bg-slate-400"
    },
    FAILED: {
      bg: "bg-rose-50 ring-rose-600/15 dark:bg-rose-500/10 dark:ring-rose-400/20",
      text: "text-rose-700 dark:text-rose-400",
      dot: "bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.9)]"
    },
    CANCELLED: {
      bg: "bg-slate-100 ring-slate-600/15 dark:bg-white/[0.05] dark:ring-white/[0.08]",
      text: "text-slate-500 dark:text-slate-400",
      dot: "bg-slate-400"
    }
  };

  const c = configs[status] || configs.EXPIRED;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-light ring-1 ring-inset ${c.bg} ${c.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {status}
    </span>
  );
}

function ProductBadge({ product }: { product: Subscription["product"] }) {
  const styles: Record<Subscription["product"], string> = {
    NameTune: "bg-purple-50 text-purple-700 ring-purple-600/15 dark:bg-purple-500/10 dark:text-purple-300 dark:ring-purple-400/20",
    SmartBiz: "bg-indigo-50 text-indigo-700 ring-indigo-600/15 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20",
    BdayHype: "bg-pink-50 text-pink-700 ring-pink-600/15 dark:bg-pink-500/10 dark:text-pink-300 dark:ring-pink-400/20"
  };

  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[product]}`}>
      {product}
    </span>
  );
}

/* ────────────────────────────── Detail Drawer Modal ────────────────────────────── */

function SubscriptionDrawer({
  sub,
  onClose
}: {
  sub: Subscription;
  onClose: () => void;
}) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sub-detail-title"
        className="relative w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl transition-all dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-white/[0.06]">
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-xs ${mono} text-slate-400 dark:text-slate-500`}>{sub.id}</span>
              <StatusPill status={sub.status} />
            </div>
            <h3 id="sub-detail-title" className="mt-1 text-lg font-light text-slate-900 dark:text-white">
              Subscription Entitlement
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Correlated charging and subscriber consent record (CHG-FR-001/002)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-xs">
          {/* Subscriber & Plan */}
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 dark:bg-white/[0.02] dark:ring-1 dark:ring-white/[0.04]">
            <div>
              <p className="text-slate-400 dark:text-slate-500">Subscriber Line</p>
              <p className={`mt-0.5 text-sm font-medium text-slate-900 dark:text-white ${mono}`}>{sub.msisdn}</p>
            </div>
            <div>
              <p className="text-slate-400 dark:text-slate-500">Service Product</p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <ProductBadge product={sub.product} />
                <span className="text-slate-700 dark:text-slate-300">{sub.planName}</span>
              </div>
            </div>
          </div>

          {/* Pricing & Duration */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <p className="text-slate-400 dark:text-slate-500">Tariff Price</p>
              <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">₦{sub.amount.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <p className="text-slate-400 dark:text-slate-500">Validity Window</p>
              <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">{sub.duration}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <p className="text-slate-400 dark:text-slate-500">Auto-Renewal</p>
              <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">{sub.autoRenew ? "Enabled (BR-010)" : "One-time Pass"}</p>
            </div>
          </div>

          {/* Compliance & Consent */}
          <div className="space-y-2 rounded-xl border border-slate-200/80 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.01]">
            <p className="font-medium text-slate-800 dark:text-slate-200">Consent & Charging Verification (BR-002)</p>
            <div className="space-y-1.5 pt-1 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Opt-In Channel:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{sub.channel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Consent Timestamp:</span>
                <span className={`text-slate-700 dark:text-slate-300 ${mono}`}>{new Date(sub.consentTimestamp).toUTCString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Terms Version:</span>
                <span className={`text-slate-700 dark:text-slate-300 ${mono}`}>{sub.termsVersion}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Charge Transaction Ref:</span>
                <span className={`text-indigo-600 dark:text-indigo-400 ${mono}`}>{sub.chargeRef}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Idempotency Key:</span>
                <span className={`text-slate-500 dark:text-slate-400 ${mono}`}>{sub.idempotencyKey}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Main Page Component ────────────────────────────── */

export default function SubscriptionsPage() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [productFilter, setProductFilter] = useState<string>("ALL");
  const [selectedSub, setSelectedSub] = useState<Subscription | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOCK_SUBSCRIPTIONS.filter((sub) => {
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
  }, [query, statusFilter, productFilter]);

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages);
  const startIdx = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  const th = "px-5 py-3 text-left text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400";

  return (
    <div className="relative min-h-full">
      {/* Atmosphere Glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-[520px] w-[520px] bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.18),transparent_65%)]" />
        <div className="absolute right-0 top-32 h-[450px] w-[450px] bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.04),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.08),transparent_65%)]" />
      </div>

      <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`text-[10px] uppercase tracking-[0.28em] text-slate-400 dark:text-slate-500 ${mono}`}>
              Commerce & Charging Engine
            </p>
            <h2 className="mt-2 text-[26px] font-light tracking-tight text-slate-900 dark:text-white">
              Subscription <span className="text-indigo-600 dark:text-indigo-400">Management</span>
            </h2>
            <p className="mt-1 text-[14px] font-light text-slate-500 dark:text-slate-400">
              Monitor active service passes, recurring subscriber debits, and consent audit logs (CHG-FR-001/007).
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              Export Records
            </button>
          </div>
        </header>

        {/* Top KPI Metric Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Subscriptions</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
                <CreditCard className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">412,890</p>
            <p className="mt-1 text-[11px] text-teal-500">84.6% Auto-renewing</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Today&apos;s Debits</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
                <Sparkles className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">₦14.2M</p>
            <p className="mt-1 text-[11px] text-slate-400">98.4% SDP Confirmation</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending Charging</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">1,420</p>
            <p className="mt-1 text-[11px] text-amber-500">In SDP Settlement Queue</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">BdayHype Passes</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pink-500/10 text-pink-400">
                <Calendar className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">840</p>
            <p className="mt-1 text-[11px] text-slate-400">Active 24h & 72h overrides</p>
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
                placeholder="Search by MSISDN, charge ref, or subscription ID…"
                className={`${control} w-full pl-10 pr-3.5`}
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={productFilter}
                onChange={(e) => {
                  setProductFilter(e.target.value);
                  setPage(1);
                }}
                className={`${control} px-3 text-xs`}
              >
                <option value="ALL">All Products</option>
                <option value="NameTune">NameTune</option>
                <option value="SmartBiz">SmartBiz</option>
                <option value="BdayHype">BdayHype</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className={`${control} px-3 text-xs`}
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="PENDING">Pending</option>
                <option value="EXPIRED">Expired</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>
          </div>
        </section>

        {/* Data Table */}
        <section className={`overflow-hidden ${card}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <th scope="col" className={th}>Subscriber</th>
                  <th scope="col" className={th}>Product</th>
                  <th scope="col" className={th}>Plan & Tariff</th>
                  <th scope="col" className={th}>Operator</th>
                  <th scope="col" className={th}>Status</th>
                  <th scope="col" className={th}>Charge Ref</th>
                  <th scope="col" className={th}>Renew / Expiry</th>
                  <th scope="col" className={`${th} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {rows.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-indigo-50/40 dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-white/[0.05] dark:text-slate-300">
                          <Smartphone className="h-4 w-4" />
                        </span>
                        <div>
                          <p className={`text-sm font-medium text-slate-900 dark:text-white ${mono}`}>{s.msisdn}</p>
                          <p className="text-[11px] text-slate-400">Via {s.channel}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <ProductBadge product={s.product} />
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200">{s.planName}</p>
                      <p className="text-[11px] text-slate-400">₦{s.amount.toLocaleString()} / {s.duration}</p>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs text-slate-600 dark:text-slate-300">{s.operator}</span>
                    </td>

                    <td className="px-5 py-4">
                      <StatusPill status={s.status} />
                    </td>

                    <td className="px-5 py-4">
                      <span className={`text-xs text-slate-500 dark:text-slate-400 ${mono}`}>{s.chargeRef}</span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                      {new Date(s.renewAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedSub(s)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-400 hover:border-slate-200 hover:bg-white hover:text-slate-700 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.04] dark:hover:text-slate-200"
                        title="View subscription details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 dark:border-white/[0.06] dark:bg-white/[0.015]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing <span className="font-medium text-slate-700 dark:text-slate-200">{startIdx + 1}</span> to{" "}
              <span className="font-medium text-slate-700 dark:text-slate-200">{Math.min(startIdx + rows.length, total)}</span> of{" "}
              <span className="font-medium text-slate-700 dark:text-slate-200">{total}</span> subscriptions
            </p>

            {pages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={current === 1}
                  onClick={() => setPage(current - 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1 text-xs text-slate-600 disabled:opacity-40 dark:border-white/[0.08] dark:text-slate-300"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={current === pages}
                  onClick={() => setPage(current + 1)}
                  className="rounded-lg border border-slate-200 px-3 py-1 text-xs text-slate-600 disabled:opacity-40 dark:border-white/[0.08] dark:text-slate-300"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Details Drawer */}
      {selectedSub && <SubscriptionDrawer sub={selectedSub} onClose={() => setSelectedSub(null)} />}
    </div>
  );
}
