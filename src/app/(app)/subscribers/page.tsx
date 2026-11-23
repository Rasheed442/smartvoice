"use client";

import { useMemo, useState } from "react";
import {
  Download,
  Eye,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  X
} from "lucide-react";
import { createPortal } from "react-dom";

/* ────────────────────────────── Types & Mock Data ────────────────────────────── */

export type CRBTProfileState = "ACTIVE_DEFAULT" | "BDAYHYPE_OVERRIDE" | "SMARTBIZ_GREETING" | "DEACTIVATED";

export interface Subscriber {
  id: string;
  msisdn: string;
  alias?: string;
  operator: string;
  tenantCode: string;
  crbtState: CRBTProfileState;
  activeProducts: string[];
  discoveryChannel: "USSD *410#" | "WhatsApp" | "SMS Handoff";
  optInStatus: "EXPLICIT_CONFIRMED" | "PENDING_VERIFICATION";
  lastActive: string;
  registeredAt: string;
  defaultProfileId?: string;
  currentTuneName?: string;
}

const MOCK_SUBSCRIBERS: Subscriber[] = [
  {
    id: "sub_user_001",
    msisdn: "+234 803 192 8840",
    alias: "Tunde Bakare",
    operator: "MTN Nigeria",
    tenantCode: "TELEMAGIC",
    crbtState: "ACTIVE_DEFAULT",
    activeProducts: ["NameTune"],
    discoveryChannel: "WhatsApp",
    optInStatus: "EXPLICIT_CONFIRMED",
    lastActive: "2026-11-22T17:40:00Z",
    registeredAt: "2026-10-31T11:00:00Z",
    defaultProfileId: "prof_def_9918",
    currentTuneName: "Festive Afrobeat NameTune"
  },
  {
    id: "sub_user_002",
    msisdn: "+234 802 883 1092",
    alias: "Kemi Logistics Ltd",
    operator: "Airtel Nigeria",
    tenantCode: "TELEMAGIC",
    crbtState: "SMARTBIZ_GREETING",
    activeProducts: ["SmartBiz"],
    discoveryChannel: "USSD *410#",
    optInStatus: "EXPLICIT_CONFIRMED",
    lastActive: "2026-11-22T19:12:00Z",
    registeredAt: "2026-11-04T14:30:00Z",
    defaultProfileId: "prof_def_1120",
    currentTuneName: "SmartBiz Business Hours Greeting"
  },
  {
    id: "sub_user_003",
    msisdn: "+234 805 441 9021",
    alias: "Chinedu Eze",
    operator: "Glo Mobile",
    tenantCode: "TELEMAGIC",
    crbtState: "BDAYHYPE_OVERRIDE",
    activeProducts: ["BdayHype", "NameTune"],
    discoveryChannel: "WhatsApp",
    optInStatus: "EXPLICIT_CONFIRMED",
    lastActive: "2026-11-22T16:10:00Z",
    registeredAt: "2026-11-20T09:15:00Z",
    defaultProfileId: "prof_def_4091",
    currentTuneName: "Chinedu Birthday Hype (72h Override)"
  },
  {
    id: "sub_user_004",
    msisdn: "+234 809 112 4099",
    alias: "Fatima Aliyu",
    operator: "9mobile",
    tenantCode: "TELEMAGIC",
    crbtState: "ACTIVE_DEFAULT",
    activeProducts: ["NameTune"],
    discoveryChannel: "SMS Handoff",
    optInStatus: "EXPLICIT_CONFIRMED",
    lastActive: "2026-11-21T11:22:00Z",
    registeredAt: "2026-11-12T13:45:00Z",
    defaultProfileId: "prof_def_8821",
    currentTuneName: "Highlife Signature Tune"
  },
  {
    id: "sub_user_005",
    msisdn: "+234 703 551 8820",
    operator: "MTN Nigeria",
    tenantCode: "TELEMAGIC",
    crbtState: "DEACTIVATED",
    activeProducts: [],
    discoveryChannel: "USSD *410#",
    optInStatus: "PENDING_VERIFICATION",
    lastActive: "2026-11-19T08:00:00Z",
    registeredAt: "2026-11-19T07:55:00Z"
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

function CRBTPill({ state }: { state: CRBTProfileState }) {
  const configs: Record<CRBTProfileState, { label: string; bg: string; text: string; dot: string }> = {
    ACTIVE_DEFAULT: {
      label: "Active CRBT",
      bg: "bg-teal-50 ring-teal-600/15 dark:bg-teal-500/10 dark:ring-teal-400/20",
      text: "text-teal-700 dark:text-teal-300",
      dot: "bg-teal-400 shadow-[0_0_6px_rgba(45,212,191,0.9)]"
    },
    BDAYHYPE_OVERRIDE: {
      label: "BdayHype Override",
      bg: "bg-pink-50 ring-pink-600/15 dark:bg-pink-500/10 dark:ring-pink-400/20",
      text: "text-pink-700 dark:text-pink-300",
      dot: "bg-pink-400 shadow-[0_0_6px_rgba(244,114,182,0.9)]"
    },
    SMARTBIZ_GREETING: {
      label: "SmartBiz Greeting",
      bg: "bg-indigo-50 ring-indigo-600/15 dark:bg-indigo-500/10 dark:ring-indigo-400/20",
      text: "text-indigo-700 dark:text-indigo-300",
      dot: "bg-indigo-400 shadow-[0_0_6px_rgba(129,140,248,0.9)]"
    },
    DEACTIVATED: {
      label: "Deactivated",
      bg: "bg-slate-100 ring-slate-600/15 dark:bg-white/[0.05] dark:ring-white/[0.08]",
      text: "text-slate-500 dark:text-slate-400",
      dot: "bg-slate-400"
    }
  };

  const c = configs[state] || configs.DEACTIVATED;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-light ring-1 ring-inset ${c.bg} ${c.text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
}

/* ────────────────────────────── Subscriber Detail Modal ────────────────────────────── */

function SubscriberModal({
  sub,
  onClose
}: {
  sub: Subscriber;
  onClose: () => void;
}) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscriber-modal-title"
        className="relative w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl transition-all dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-white/[0.06]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
              <Smartphone className="h-5 w-5" />
            </span>
            <div>
              <h3 id="subscriber-modal-title" className="text-base font-light text-slate-900 dark:text-white">
                {sub.alias || sub.msisdn}
              </h3>
              <p className={`text-xs text-slate-500 dark:text-slate-400 ${mono}`}>{sub.msisdn}</p>
            </div>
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
          {/* CRBT Provisioning & Profile Fallback (PROV-FR-005) */}
          <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.01]">
            <p className="font-medium text-slate-800 dark:text-slate-200">Operator CRBT State & Fallback Binding</p>
            <div className="mt-2 space-y-1.5 text-[11px]">
              <div className="flex justify-between">
                <span className="text-slate-400">Current Ringback Tune:</span>
                <span className="font-medium text-slate-700 dark:text-slate-300">{sub.currentTuneName || "None"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Default Profile ID:</span>
                <span className={`text-slate-600 dark:text-slate-400 ${mono}`}>{sub.defaultProfileId || "N/A"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Temporary Expiry Fallback:</span>
                <span className="font-medium text-teal-600 dark:text-teal-400">Preserved for Auto-Restoration (BR-007)</span>
              </div>
            </div>
          </div>

          {/* Discovery & Consent Attributes */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <p className="text-slate-400 dark:text-slate-500">Discovery Entry Point</p>
              <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">{sub.discoveryChannel}</p>
            </div>
            <div className="rounded-xl border border-slate-200/80 p-3 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <p className="text-slate-400 dark:text-slate-500">Consent Validation</p>
              <p className="mt-1 font-medium text-teal-600 dark:text-teal-400">Recorded Opt-In</p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Main Page Component ────────────────────────────── */

export default function SubscribersPage() {
  const [query, setQuery] = useState("");
  const [operatorFilter, setOperatorFilter] = useState("ALL");
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [selectedSub, setSelectedSub] = useState<Subscriber | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOCK_SUBSCRIBERS.filter((sub) => {
      if (operatorFilter !== "ALL" && !sub.operator.toLowerCase().includes(operatorFilter.toLowerCase())) return false;
      if (channelFilter !== "ALL" && !sub.discoveryChannel.toLowerCase().includes(channelFilter.toLowerCase())) return false;
      if (!q) return true;
      return (
        sub.msisdn.toLowerCase().includes(q) ||
        (sub.alias && sub.alias.toLowerCase().includes(q)) ||
        sub.operator.toLowerCase().includes(q)
      );
    });
  }, [query, operatorFilter, channelFilter]);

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
              Directory & Profiles
            </p>
            <h2 className="mt-2 text-[26px] font-light tracking-tight text-slate-900 dark:text-white">
              Subscriber <span className="text-indigo-600 dark:text-indigo-400">Directory</span>
            </h2>
            <p className="mt-1 text-[14px] font-light text-slate-500 dark:text-slate-400">
              Manage MSISDN customer line associations, discovery channel handoffs, and CRBT provisioning state.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              Export Directory
            </button>
          </div>
        </header>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Registered Lines</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">842,120</p>
            <p className="mt-1 text-[11px] text-teal-500">+12.4% festive traffic growth</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">WhatsApp Onboarding</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
                <MessageSquare className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">618,450</p>
            <p className="mt-1 text-[11px] text-slate-400">73.4% conversational engagement</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">USSD *410# Entry</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400">
                <Phone className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">223,670</p>
            <p className="mt-1 text-[11px] text-slate-400">Handoff with deep link SMS</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">CRBT Provisioned</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
                <Sparkles className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">794,200</p>
            <p className="mt-1 text-[11px] text-teal-500">94.3% active on operator CMS</p>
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
                placeholder="Search by MSISDN or customer name…"
                className={`${control} w-full pl-10 pr-3.5`}
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={operatorFilter}
                onChange={(e) => {
                  setOperatorFilter(e.target.value);
                  setPage(1);
                }}
                className={`${control} px-3 text-xs`}
              >
                <option value="ALL">All Operators</option>
                <option value="MTN">MTN Nigeria</option>
                <option value="Airtel">Airtel Nigeria</option>
                <option value="Glo">Glo Mobile</option>
                <option value="9mobile">9mobile</option>
              </select>

              <select
                value={channelFilter}
                onChange={(e) => {
                  setChannelFilter(e.target.value);
                  setPage(1);
                }}
                className={`${control} px-3 text-xs`}
              >
                <option value="ALL">All Channels</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="USSD">USSD *410#</option>
                <option value="SMS">SMS Handoff</option>
              </select>
            </div>
          </div>
        </section>

        {/* Table */}
        <section className={`overflow-hidden ${card}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <th scope="col" className={th}>Subscriber Line</th>
                  <th scope="col" className={th}>Operator</th>
                  <th scope="col" className={th}>CRBT Status</th>
                  <th scope="col" className={th}>Active Products</th>
                  <th scope="col" className={th}>Discovery Entry</th>
                  <th scope="col" className={th}>Consent (BR-002)</th>
                  <th scope="col" className={th}>Last Active</th>
                  <th scope="col" className={`${th} text-right`}>Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {rows.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-indigo-50/40 dark:hover:bg-white/[0.02]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-white/[0.05] dark:text-indigo-400">
                          <Smartphone className="h-4 w-4" />
                        </span>
                        <div>
                          <p className={`text-sm font-medium text-slate-900 dark:text-white ${mono}`}>{s.msisdn}</p>
                          {s.alias && <p className="text-[11px] text-slate-400">{s.alias}</p>}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs text-slate-600 dark:text-slate-300">{s.operator}</span>
                    </td>

                    <td className="px-5 py-4">
                      <CRBTPill state={s.crbtState} />
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1">
                        {s.activeProducts.length > 0 ? (
                          s.activeProducts.map((p) => (
                            <span key={p} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-white/[0.05] dark:text-slate-300">
                              {p}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">None</span>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs text-slate-600 dark:text-slate-300">{s.discoveryChannel}</span>
                    </td>

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-1 text-xs text-teal-600 dark:text-teal-400">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verified
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                      {new Date(s.lastActive).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedSub(s)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-400 hover:border-slate-200 hover:bg-white hover:text-slate-700 dark:hover:border-white/[0.08] dark:hover:bg-white/[0.04] dark:hover:text-slate-200"
                        title="View profile & fallback state"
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
              <span className="font-medium text-slate-700 dark:text-slate-200">{total}</span> subscribers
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

      {/* Profile Modal */}
      {selectedSub && <SubscriberModal sub={selectedSub} onClose={() => setSelectedSub(null)} />}
    </div>
  );
}
