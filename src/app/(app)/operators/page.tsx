"use client";

import { Icon, type IconName } from "@/components/Icon";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  Hash,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Wallet,
  X
} from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  useCreateOperator,
  useOperators,
  useConfigureOperatorCapability,
  useTenantOperators,
  useTenantOperatorCapabilities,
  useAssignOperatorToTenant
} from "@/hooks/use-operators";
import { useTenants } from "@/hooks/use-tenants";
import type { Operator } from "@/types/operator";

/* ────────────────────────────── Styles & Config ────────────────────────────── */

const PAGE_SIZE = 8;
const FILTERS = ["All", "Active", "Inactive"] as const;
type Filter = (typeof FILTERS)[number];

const TILES = [
  "bg-indigo-50 text-indigo-600 ring-indigo-600/10 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20",
  "bg-teal-50 text-teal-600 ring-teal-600/10 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-400/20",
  "bg-sky-50 text-sky-600 ring-sky-600/10 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/20"
];

const card =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";

const control =
  "h-10 rounded-md border border-slate-200 bg-slate-50/80 text-sm text-slate-700 outline-none transition-all duration-200 " +
  "hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-indigo-500 dark:focus:bg-white/[0.05]";

const mono = "font-mono";

const fmtDate = (dStr: string) => {
  try {
    const d = new Date(dStr);
    if (isNaN(d.getTime())) return dStr;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  } catch {
    return dStr;
  }
};

/* ────────────────────────────── Small Pieces ────────────────────────────── */

function StatusPill({ status }: { status: string }) {
  const active = status?.toUpperCase() === "ACTIVE";
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-light ring-1 ring-inset " +
        (active
          ? "bg-teal-50 text-teal-700 ring-teal-600/15 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-400/20"
          : "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20")
      }
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${active
          ? "bg-teal-400 shadow-[0_0_6px_rgba(45,212,191,0.9)]"
          : "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]"
          }`}
      />
      {status}
    </span>
  );
}

function StatCard({
  label,
  value,
  tone = "indigo",
  icon,
  index
}: {
  label: string;
  value: number;
  tone?: "indigo" | "teal";
  icon: ReactNode;
  index: number;
}) {
  return (
    <div className={`sv-rise ${card} flex items-center gap-4 p-5`} style={{ animationDelay: `${index * 70}ms` }}>
      <span
        className={
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset " +
          (tone === "teal"
            ? "bg-teal-50 text-teal-600 ring-teal-500/20 dark:bg-teal-400/10 dark:text-teal-300 dark:ring-teal-300/20 shadow-[0_0_16px_-4px_rgba(45,212,191,0.4)]"
            : "bg-indigo-50 text-indigo-600 ring-indigo-500/20 dark:bg-indigo-500/20 dark:text-indigo-200 dark:ring-indigo-300/25 shadow-[0_0_16px_-4px_rgba(129,140,248,0.5)]")
        }
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-[12px] font-light text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-0.5 text-[28px] font-light leading-none tabular-nums text-slate-900 dark:text-white">
          {value}
        </p>
      </div>
    </div>
  );
}

function TableSkeleton({ th }: { th: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <th scope="col" className={th}>Operator</th>
            <th scope="col" className={th}>Operator Code</th>
            <th scope="col" className={th}>Country</th>
            <th scope="col" className={th}>Status</th>
            <th scope="col" className={th}>Created</th>
            <th scope="col" className={`${th} text-right`}>Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
          {Array.from({ length: 5 }).map((_, i) => (
            <tr key={i} className="animate-pulse">
              <td className="px-5 py-4">
                <div className="flex items-center gap-3.5">
                  <div className="h-10 w-10 shrink-0 rounded-xl bg-slate-200/70 dark:bg-white/[0.06]" />
                  <div className="space-y-2">
                    <div className="h-3.5 w-36 rounded-md bg-slate-200/80 dark:bg-white/[0.08]" />
                    <div className="h-2.5 w-24 rounded-md bg-slate-100 dark:bg-white/[0.04]" />
                  </div>
                </div>
              </td>
              <td className="px-5 py-4">
                <div className="h-6 w-24 rounded-md bg-slate-100 dark:bg-white/[0.05]" />
              </td>
              <td className="px-5 py-4">
                <div className="h-6 w-14 rounded-md bg-slate-100 dark:bg-white/[0.05]" />
              </td>
              <td className="px-5 py-4">
                <div className="h-5 w-16 rounded-full bg-slate-100 dark:bg-white/[0.05]" />
              </td>
              <td className="px-5 py-4">
                <div className="h-3.5 w-24 rounded-md bg-slate-100 dark:bg-white/[0.04]" />
              </td>
              <td className="px-5 py-4 text-right">
                <div className="ml-auto h-7 w-7 rounded-lg bg-slate-100 dark:bg-white/[0.04]" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EmptyOperatorsIllustration({ isSearch = false }: { isSearch?: boolean }) {
  if (isSearch) {
    return (
      <div className="relative mb-4 flex h-20 w-20 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-indigo-500/10 blur-xl dark:bg-indigo-500/20" />
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/60 dark:border-indigo-400/20 dark:bg-indigo-500/10">
          <svg
            className="h-7 w-7 text-indigo-500 dark:text-indigo-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
            <path d="M8.5 11h5" strokeDasharray="1.5 1.5" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mb-5 flex h-24 w-24 items-center justify-center">
      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-indigo-500/25 via-indigo-400/15 to-teal-400/20 blur-xl" />
      <div className="absolute inset-0 rounded-3xl border border-dashed border-indigo-200/70 bg-gradient-to-b from-indigo-50/30 to-transparent dark:border-white/[0.08] dark:from-white/[0.02] dark:to-transparent" />
      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-100/80 bg-white shadow-[0_8px_20px_-6px_rgba(99,102,241,0.22)] dark:border-white/[0.1] dark:bg-[#060A17] dark:shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
        <svg
          className="h-7 w-7 text-indigo-600 dark:text-indigo-400"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2a10 10 0 0 0-7.07 17.07l1.42-1.42A8 8 0 1 1 12 4v-2z" />
          <path d="M12 6a6 6 0 0 0-4.24 10.24l1.42-1.42A4 4 0 1 1 12 8V6z" />
          <circle cx="12" cy="12" r="2" />
          <path d="M12 14v8M8 22h8" />
        </svg>
      </div>
      <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-teal-400 text-slate-900 shadow-sm ring-2 ring-white dark:ring-[#060A17]">
        <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
      </div>
    </div>
  );
}

/* ────────────────────────────── Row Menu ────────────────────────────── */

function RowMenu({
  operator,
  onConfigureCapability,
  onViewDetails
}: {
  operator: Operator;
  onConfigureCapability: (op: Operator) => void;
  onViewDetails: (op: Operator) => void;
}) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const open = pos !== null;

  const close = () => setPos(null);

  const toggle = () => {
    if (open) return close();
    const r = btnRef.current!.getBoundingClientRect();
    setPos({ top: r.bottom + 6, right: window.innerWidth - r.right });
  };

  const item =
    "flex w-full items-center gap-2.5 font-light cursor-pointer rounded-md px-3 py-2 text-sm transition-colors duration-150";

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${operator.name}`}
        className={
          "flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-400 transition-all duration-200 " +
          "hover:border-slate-200 hover:bg-white hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 " +
          "dark:hover:border-white/[0.08] dark:hover:bg-white/[0.04] dark:hover:text-slate-200 " +
          (open ? "border-slate-200 bg-white text-slate-700 dark:border-white/[0.08] dark:bg-white/[0.05]" : "")
        }
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ position: "fixed", top: pos.top, right: pos.right }}
            className="sv-rise z-50 w-52 rounded-md border border-slate-200 bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.3)] dark:border-white/[0.08] dark:bg-[#060A17]"
          >
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                close();
                onConfigureCapability(operator);
              }}
              className={`${item} text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300`}
            >
              <Settings2 className="h-4 w-4 text-indigo-500" />
              Configure Capability
            </button>
            <div className="my-1 h-px bg-slate-100 dark:bg-white/[0.06]" />
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                close();
                onViewDetails(operator);
              }}
              className={`${item} text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.04] dark:hover:text-white`}
            >
              <Eye className="h-4 w-4" />
              View details
            </button>
          </div>,
          document.body
        )}
    </>
  );
}

/* ────────────────────────────── Add Operator Modal ────────────────────────────── */

function CreateOperatorModal({
  onClose
}: {
  onClose: () => void;
}) {
  const [operatorCode, setOperatorCode] = useState("");
  const [name, setName] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const createMutation = useCreateOperator();

  const handleClose = () => {
    setValidationError(null);
    setOperatorCode("");
    setName("");
    setCountryCode("");
    createMutation.reset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = operatorCode.trim().toUpperCase();
    const cleanName = name.trim();
    const cleanCountry = countryCode.trim().toUpperCase();

    if (!cleanCode) {
      setValidationError("Operator code is required.");
      return;
    }
    if (!cleanName) {
      setValidationError("Operator name is required.");
      return;
    }
    if (!cleanCountry) {
      setValidationError("Country code is required (e.g. NG).");
      return;
    }

    setValidationError(null);
    try {
      await createMutation.mutateAsync({
        operatorCode: cleanCode,
        name: cleanName,
        countryCode: cleanCountry
      });
      handleClose();
    } catch {
      // Handled via createMutation.error
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-operator-title"
        className="relative w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl transition-all dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 id="create-operator-title" className="text-lg font-medium text-slate-900 dark:text-white">
              Add New Operator
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Register a new mobile network operator integration on the platform.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Operator Code
            </label>
            <input
              type="text"
              value={operatorCode}
              onChange={(e) => setOperatorCode(e.target.value.toUpperCase())}
              placeholder="e.g. MTN_NG"
              className={`${control} mt-1 w-full px-3.5 uppercase font-mono text-sm`}
              disabled={createMutation.isPending}
            />
            <p className={`mt-1 text-[11px] text-slate-400 dark:text-slate-500 ${mono}`}>
              Standard operator code identifier (e.g. MTN_NG, AIRTEL_NG).
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Operator Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. MTN Nigeria"
              className={`${control} mt-1 w-full px-3.5 text-sm`}
              disabled={createMutation.isPending}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Country Code
            </label>
            <input
              type="text"
              maxLength={4}
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
              placeholder="e.g. NG"
              className={`${control} mt-1 w-full px-3.5 uppercase font-mono text-sm`}
              disabled={createMutation.isPending}
            />
            <p className={`mt-1 text-[11px] text-slate-400 dark:text-slate-500 ${mono}`}>
              2-letter ISO country code (e.g. NG, GH, KE).
            </p>
          </div>

          {(validationError || createMutation.isError) && (
            <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              {validationError ||
                (createMutation.error instanceof Error
                  ? createMutation.error.message
                  : "Failed to register operator. Please check endpoint connectivity.")}
            </div>
          )}

          <div className="mt-6 flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={createMutation.isPending}
              className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white shadow-sm transition-all hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-50"
            >
              {createMutation.isPending ? "Adding…" : "Add Operator"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Configure Capability Modal ────────────────────────────── */

const CAPABILITIES = [
  { id: "USSD", label: "USSD", hint: "Menu sessions", icon: Hash },
  { id: "SMS", label: "SMS", hint: "Text messages", icon: MessageSquare },
  { id: "VOICE", label: "Voice", hint: "Calls", icon: Phone },
  { id: "CHARGING", label: "Charging", hint: "Billing", icon: Wallet }
] as const;

const codeChip =
  "rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:bg-white/[0.06] dark:text-slate-300";

type SelectOption = { value: string; label: string; badge?: string };

/** Dropdown used for the tenant picker: styled list, optional search, full keyboard support. */
function TenantSelect({
  id,
  value,
  onChange,
  options,
  searchable,
  disabled
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  searchable: boolean;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? options.filter((o) => o.label.toLowerCase().includes(q) || (o.badge ?? "").toLowerCase().includes(q))
      : options;
  }, [options, query]);

  const selected = options.find((o) => o.value === value);

  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const choose = (o: SelectOption) => {
    onChange(o.value);
    close();
  };
  const openList = () => {
    setActive(Math.max(options.findIndex((o) => o.value === value), 0));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open && searchable) searchRef.current?.focus();
  }, [open, searchable]);

  useEffect(() => {
    if (open) listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation(); // close the list, not the whole modal
      close();
      triggerRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, list.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (list[active]) choose(list[active]);
    } else if (e.key === "Tab") {
      close();
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => (open ? close() : openList())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className={`${control} flex w-full items-center justify-between gap-2 px-3.5 text-left disabled:opacity-60`}
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-2.5">
            {selected.badge && <span className={codeChip}>{selected.badge}</span>}
            <span className="truncate">{selected.label}</span>
          </span>
        ) : (
          <span className="text-slate-400 dark:text-slate-500">Choose a tenant</span>
        )}
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="sv-pop absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_20px_40px_-12px_rgba(15,23,42,0.3)] dark:border-white/[0.1] dark:bg-[#0B1224] dark:shadow-[0_20px_40px_rgba(0,0,0,0.6)]">
          {searchable && (
            <div className="flex items-center gap-2 border-b border-slate-100 px-3 dark:border-white/[0.06]">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                placeholder="Search tenants"
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                className="h-10 w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          )}
          <ul ref={listRef} id={listId} role="listbox" className="max-h-56 overflow-y-auto p-1">
            {list.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-slate-500 dark:text-slate-400">No matching tenants</li>
            ) : (
              list.map((o, i) => (
                <li
                  key={o.value}
                  role="option"
                  aria-selected={o.value === value}
                  data-active={i === active}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o)}
                  className={
                    "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm " +
                    (i === active
                      ? "bg-indigo-50 text-indigo-900 dark:bg-indigo-500/10 dark:text-white"
                      : "text-slate-700 dark:text-slate-200")
                  }
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {o.badge && <span className={codeChip}>{o.badge}</span>}
                    <span className="truncate">{o.label}</span>
                  </span>
                  {o.value === value && <Check className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-300" />}
                </li>
              ))
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

function ConfigureCapabilityModal({
  operator,
  onClose
}: {
  operator: Operator;
  onClose: () => void;
}) {
  const { data: tenants = [] } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const [capability, setCapability] = useState("USSD");
  const [enabled, setEnabled] = useState(true);
  const [callbackSecretRef, setCallbackSecretRef] = useState("env:Available247?");
  const [successMsg, setSuccessMsg] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const cleanTenantId = selectedTenantId.trim() || tenants[0]?.id || "";
  const selectedTenant = tenants.find((t) => t.id === cleanTenantId) || tenants[0];

  // Live lookup of tenant-operator assignment
  const {
    data: tenantOperators = [],
    isLoading: checkingAssignment,
    refetch: refetchTenantOperators
  } = useTenantOperators(cleanTenantId);

  const assignMutation = useAssignOperatorToTenant();
  const configureMutation = useConfigureOperatorCapability();

  const assigned = useMemo(
    () => tenantOperators.find((to) => to.operatorId === operator.id),
    [tenantOperators, operator.id]
  );

  const busy = configureMutation.isPending || assignMutation.isPending || successMsg;

  const cardRef = useRef<HTMLDivElement>(null);

  const tenantOptions = useMemo<SelectOption[]>(
    () => tenants.map((t) => ({ value: t.id, label: t.name, badge: t.tenantCode })),
    [tenants]
  );

  const handleClose = useCallback(() => {
    setValidationError(null);
    setSuccessMsg(false);
    configureMutation.reset();
    assignMutation.reset();
    onClose();
  }, [configureMutation, assignMutation, onClose]);

  // Escape closes the modal; page scroll is locked while it is open; first field gets focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cardRef.current?.querySelector<HTMLElement>("form input:not([disabled]), form button[aria-haspopup]")?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const handleAssignNow = async () => {
    if (!cleanTenantId) {
      setValidationError("Choose the tenant first.");
      return;
    }
    setValidationError(null);
    try {
      await assignMutation.mutateAsync({
        tenantId: cleanTenantId,
        payload: {
          operatorId: operator.id,
          configuration: {
            whatsappProvider: "TWILIO",
            whatsappTwilio: {
              mode: "SANDBOX",
              from: "whatsapp:+14155238886",
              authTokenSecretRef: "env:7d398c133454d20ce8a7ef2496a30af2",
            },
          },
        },
      });
      refetchTenantOperators();
    } catch (err: unknown) {
      setValidationError(err instanceof Error ? err.message : "Failed to assign operator to tenant.");
    }
  };

  const handleConfigure = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!cleanTenantId) {
      setValidationError("Choose the tenant this applies to.");
      return;
    }

    setValidationError(null);
    try {
      let tenantOpId = assigned?.id;

      // If not yet assigned, automatically assign to tenant first!
      if (!tenantOpId) {
        const newAssignment = await assignMutation.mutateAsync({
          tenantId: cleanTenantId,
          payload: {
            operatorId: operator.id,
            configuration: {
              whatsappProvider: "TWILIO",
              whatsappTwilio: {
                mode: "SANDBOX",
                from: "whatsapp:+14155238886",
                authTokenSecretRef: "env:7d398c133454d20ce8a7ef2496a30af2",
              },
            },
          },
        });
        tenantOpId = newAssignment.id;
        refetchTenantOperators();
      }

      // Configure capability using the valid assignment ID (tenantOperatorId)
      await configureMutation.mutateAsync({
        tenantId: cleanTenantId,
        operatorTenantId: tenantOpId,
        capability,
        payload: {
          enabled,
          configuration: {
            callbackSecretRef: callbackSecretRef.trim() || undefined,
          },
        },
      });
      setSuccessMsg(true);
      setTimeout(() => {
        handleClose();
      }, 1200);
    } catch (err: unknown) {
      setValidationError(err instanceof Error ? err.message : "Couldn’t save the configuration. Try again.");
    }
  };

  const errorText =
    validationError ||
    (configureMutation.isError
      ? configureMutation.error instanceof Error
        ? configureMutation.error.message
        : "Couldn’t save the configuration. Try again."
      : null);

  const label = "text-sm font-light text-slate-800 dark:text-slate-200";

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <style>{`
        @keyframes sv-pop { from { opacity: 0; transform: translateY(6px) scale(.98); } to { opacity: 1; transform: none; } }
        .sv-pop { animation: sv-pop .16s cubic-bezier(.22,1,.36,1); }
        @media (prefers-reduced-motion: reduce) { .sv-pop { animation: none; } }
      `}</style>

      <div
        className="flex min-h-full items-center justify-center p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) handleClose();
        }}
      >
        <div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="configure-cap-title"
          className="sv-pop relative w-full max-w-md rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
        >
          {/* Header */}
          <div className="flex items-start gap-3.5 px-6 pt-6">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/10 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/20">
              <Settings2 className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 id="configure-cap-title" className="text-[18px] font-light text-slate-900 dark:text-white">
                Configure Capability
              </h3>
              <p className=" text-[13px] font-light leading-6 text-slate-500">
                Set up a service for{" "}
                <span className="font-light text-indigo-400">{operator.name}</span>{" "}
                <span className={codeChip}>{operator.operatorCode}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close"
              className="-mr-2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleConfigure} noValidate>
            <div className="mt-5 space-y-5 px-6">
              {/* Tenant */}
              <div>
                <label htmlFor="cap-tenant" className={label}>
                  Tenant
                </label>
                <div className="mt-1.5">
                  {tenants.length > 0 ? (
                    <TenantSelect
                      id="cap-tenant"
                      value={cleanTenantId}
                      onChange={setSelectedTenantId}
                      options={tenantOptions}
                      searchable={tenants.length > 6}
                      disabled={busy}
                    />
                  ) : (
                    <input
                      id="cap-tenant"
                      type="text"
                      value={cleanTenantId}
                      onChange={(e) => setSelectedTenantId(e.target.value)}
                      placeholder="Paste the tenant ID"
                      className={`${control} w-full px-3.5 font-mono`}
                      disabled={busy}
                    />
                  )}
                </div>

                {/* Tenant-Operator Assignment Status Feedback */}
                {cleanTenantId && (
                  <div className="mt-2.5">
                    {checkingAssignment ? (
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Checking tenant-operator assignment…</span>
                      </div>
                    ) : assigned ? (
                      <div className="flex items-center gap-1.5  p-2 text-xs text-teal-600 dark:text-teal-300">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-500" />
                        <span>
                          Assigned to <strong>{selectedTenant?.name}</strong> (Assignment ID:{" "}
                          <code className="font-mono text-[11px]">{assigned.id.slice(0, 8)}…</code>)
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-amber-200/80 bg-amber-50/80 p-2.5 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
                        <div className="flex items-center justify-between gap-2">
                          <span>Not yet assigned to {"this tenant"}.</span>
                          <button
                            type="button"
                            onClick={handleAssignNow}
                            disabled={busy}
                            className="shrink-0 rounded bg-amber-600 px-2 py-1 text-[11px] font-light text-white hover:bg-amber-500 disabled:opacity-50"
                          >
                            {assignMutation.isPending ? "Assigning…" : "Assign to Tenant"}
                          </button>
                        </div>
                        <p className="mt-1 text-[11px] text-amber-600 font-light dark:text-amber-400">
                          Saving capability will also automatically create the assignment.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Capability */}
              <div>
                <span id="cap-label" className={label}>
                  Capability
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="cap-label"
                  className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4"
                >
                  {CAPABILITIES.map(({ id, label: capLabel, hint, icon: CapIcon }) => {
                    const on = capability === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        disabled={busy}
                        onClick={() => setCapability(id)}
                        className={
                          "flex flex-col cursor-pointer items-start gap-1 rounded-md border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-60 " +
                          (on
                            ? "border-indigo-500 bg-indigo-50 text-indigo-800 dark:border-indigo-400/70 dark:bg-indigo-500/10 dark:text-indigo-100"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-white/20")
                        }
                      >
                        <CapIcon
                          className={`h-4 w-4 ${on ? "text-indigo-600 dark:text-indigo-300" : "text-slate-400"}`}
                        />
                        <span className="text-[13px] font-medium">{capLabel}</span>
                        <span className="text-[11px] leading-4 text-slate-500 dark:text-slate-400">{hint}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Enabled toggle */}
              <div>
                <span className={label}>Status</span>
                <div className="mt-1.5 flex items-center gap-3">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => setEnabled((v) => !v)}
                    disabled={busy}
                    className={
                      "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-50 " +
                      (enabled ? "bg-indigo-600" : "bg-slate-200 dark:bg-white/[0.1]")
                    }
                  >
                    <span
                      className={
                        "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out " +
                        (enabled ? "translate-x-5" : "translate-x-0")
                      }
                    />
                  </button>
                  <span className="text-sm text-slate-600 dark:text-slate-300">
                    {enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
              </div>

              {/* Callback secret ref */}
              <div>
                <label htmlFor="cap-secret" className={`${label} flex items-baseline justify-between`}>
                  Callback Secret Reference
                  <span className="text-xs font-normal text-slate-400 dark:text-slate-500">Optional</span>
                </label>
                <input
                  id="cap-secret"
                  type="text"
                  value={callbackSecretRef}
                  onChange={(e) => setCallbackSecretRef(e.target.value)}
                  placeholder="env:MY_SECRET or arn:aws:..."
                  className={`${control} mt-1.5 w-full px-3.5 font-mono text-sm`}
                  disabled={busy}
                />
                <p className="mt-1.5 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  Reference to a secret for webhook callback verification (e.g. <code className="font-mono">env:VAR_NAME</code>).
                </p>
              </div>

              {errorText && (
                <div
                  role="alert"
                  className="rounded-lg bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  {errorText}
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg bg-teal-50 px-3.5 py-3 text-sm font-medium text-teal-700 dark:bg-teal-500/10 dark:text-teal-300"
                >
                  <Check className="h-4 w-4" />
                  Capability saved.
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="mt-6 flex items-center justify-end gap-3 rounded-b-2xl border-t border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
              <button
                type="button"
                onClick={handleClose}
                disabled={busy}
                className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm transition-all hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-50"
              >
                {configureMutation.isPending ? "Saving…" : successMsg ? "Saved" : "Save capability"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Operator Details Modal ────────────────────────────── */

function OperatorDetailsModal({
  operator,
  onClose,
  onConfigureCapability
}: {
  operator: Operator;
  onClose: () => void;
  onConfigureCapability: (op: Operator) => void;
}) {
  const { data: tenants = [] } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const cleanTenantId = selectedTenantId.trim() || tenants[0]?.id || "";
  const selectedTenant = tenants.find((t) => t.id === cleanTenantId) || tenants[0];

  const { data: tenantOperators = [], isLoading: loadingAssignment } = useTenantOperators(cleanTenantId);
  const assignment = useMemo(
    () => tenantOperators.find((to) => to.operatorId === operator.id),
    [tenantOperators, operator.id]
  );

  const { data: capabilities = [], isLoading: loadingCapabilities } = useTenantOperatorCapabilities(
    cleanTenantId,
    assignment?.id
  );

  const tenantOptions = useMemo<SelectOption[]>(
    () => tenants.map((t) => ({ value: t.id, label: t.name, badge: t.tenantCode })),
    [tenants]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const fmtDateTime = (dStr: string) => {
    try {
      const d = new Date(dStr);
      if (isNaN(d.getTime())) return dStr;
      return d.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return dStr;
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <style>{`
        @keyframes sv-pop { from { opacity: 0; transform: translateY(6px) scale(.98); } to { opacity: 1; transform: none; } }
        .sv-pop { animation: sv-pop .16s cubic-bezier(.22,1,.36,1); }
        @media (prefers-reduced-motion: reduce) { .sv-pop { animation: none; } }
      `}</style>

      <div
        className="flex min-h-full items-center justify-center p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="operator-details-title"
          className="sv-pop relative w-full max-w-2xl rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 dark:border-white/[0.06]">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/10 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-400/20">
                <Eye className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 id="operator-details-title" className="text-base font-medium text-slate-900 dark:text-white">
                    {operator.name}
                  </h3>
                  <StatusPill status={operator.status} />
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className={codeChip}>{operator.operatorCode}</span>
                  <span className={`rounded bg-slate-100 px-2 py-0.5 text-[11px] dark:bg-white/[0.05] ${mono}`}>
                    {operator.countryCode}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-2 flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5 text-xs">
            {/* Core Identity */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-white/[0.06] dark:bg-white/[0.015]">
              <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Operator Identity & Metadata
              </h4>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="text-slate-400">Operator ID</span>
                  <p className={`mt-0.5 break-all text-slate-800 dark:text-slate-200 ${mono}`}>{operator.id}</p>
                </div>
                <div>
                  <span className="text-slate-400">Operator Code</span>
                  <p className={`mt-0.5 text-slate-800 dark:text-slate-200 ${mono}`}>{operator.operatorCode}</p>
                </div>
                <div>
                  <span className="text-slate-400">Country Code</span>
                  <p className={`mt-0.5 text-slate-800 dark:text-slate-200 ${mono}`}>{operator.countryCode}</p>
                </div>
                <div>
                  <span className="text-slate-400">Status</span>
                  <p className="mt-0.5 text-slate-800 dark:text-slate-200">{operator.status}</p>
                </div>
                <div>
                  <span className="text-slate-400">Created At</span>
                  <p className="mt-0.5 text-slate-700 dark:text-slate-300">{fmtDateTime(operator.createdAt)}</p>
                </div>
                <div>
                  <span className="text-slate-400">Last Updated</span>
                  <p className="mt-0.5 text-slate-700 dark:text-slate-300">{fmtDateTime(operator.updatedAt)}</p>
                </div>
              </div>
            </div>

            {/* Tenant Assignment & Capabilities */}
            <div className="rounded-xl border border-slate-200/80 p-4 dark:border-white/[0.06] dark:bg-white/[0.01]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-[11px] font-mono uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Tenant Assignment & Capabilities
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Inspect how this operator is bound and configured for a tenant.
                  </p>
                </div>
                {tenants.length > 0 && (
                  <div className="w-full sm:w-64">
                    <TenantSelect
                      id="details-tenant"
                      value={cleanTenantId}
                      onChange={setSelectedTenantId}
                      options={tenantOptions}
                      searchable={tenants.length > 6}
                      disabled={false}
                    />
                  </div>
                )}
              </div>

              {!cleanTenantId ? (
                <p className="mt-4 text-slate-400">No tenants available to inspect.</p>
              ) : loadingAssignment ? (
                <div className="mt-4 flex items-center gap-2 text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
                  <span>Loading tenant assignment…</span>
                </div>
              ) : !assignment ? (
                <div className="mt-4 rounded-lg border border-dashed border-slate-200 p-4 text-center dark:border-white/[0.08]">
                  <p className="text-slate-600 dark:text-slate-300">
                    {operator.name} is not assigned to{" "}
                    <span className="font-medium">{selectedTenant?.name || "this tenant"}</span> yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onConfigureCapability(operator);
                    }}
                    className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white hover:bg-indigo-500"
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    Assign & Configure Capability
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  {/* Assignment Details */}
                  <div className="grid grid-cols-1 gap-3 rounded-lg bg-slate-50/80 p-3 sm:grid-cols-3 dark:bg-white/[0.02]">
                    <div>
                      <span className="text-[11px] text-slate-400">Assignment ID</span>
                      <p className={`mt-0.5 truncate text-slate-700 dark:text-slate-300 ${mono}`} title={assignment.id}>
                        {assignment.id}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400">Assignment Status</span>
                      <p className="mt-0.5 font-medium text-teal-600 dark:text-teal-400">{assignment.status}</p>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400">Assigned At</span>
                      <p className="mt-0.5 text-slate-700 dark:text-slate-300">{fmtDateTime(assignment.createdAt)}</p>
                    </div>
                  </div>

                  {/* Integration Configuration */}
                  {assignment.configuration && Object.keys(assignment.configuration).length > 0 && (
                    <div>
                      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        Integration Configuration
                      </span>
                      <pre className={`mt-1.5 overflow-x-auto rounded-lg bg-slate-900 p-3 text-[11px] text-slate-200 dark:bg-black/50 ${mono}`}>
                        {JSON.stringify(assignment.configuration, null, 2)}
                      </pre>
                    </div>
                  )}

                  {/* Configured Capabilities */}
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        Configured Capabilities
                      </span>
                      {loadingCapabilities && <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />}
                    </div>
                    {!loadingCapabilities && capabilities.length === 0 ? (
                      <p className="mt-2 text-[11px] text-slate-400">
                        No capabilities configured yet for this assignment.
                      </p>
                    ) : (
                      <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {capabilities.map((cap) => (
                          <div
                            key={cap.id}
                            className="rounded-lg border border-slate-200/80 p-3 dark:border-white/[0.06] dark:bg-white/[0.015]"
                          >
                            <div className="flex items-center justify-between">
                              <span className={`font-medium text-slate-800 dark:text-slate-200 ${mono}`}>
                                {cap.capabilityCode}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                  cap.enabled
                                    ? "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300"
                                    : "bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400"
                                }`}
                              >
                                {cap.enabled ? "Enabled" : "Disabled"}
                              </span>
                            </div>
                            {cap.configuration && Object.keys(cap.configuration).length > 0 && (
                              <pre className={`mt-2 overflow-x-auto rounded bg-slate-50 p-2 text-[10px] text-slate-600 dark:bg-black/30 dark:text-slate-400 ${mono}`}>
                                {JSON.stringify(cap.configuration, null, 2)}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 rounded-b-2xl border-t border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <button
              type="button"
              onClick={() => {
                onClose();
                onConfigureCapability(operator);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300 dark:hover:bg-indigo-500/20"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Configure Capability
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Main Page ────────────────────────────── */

export default function OperatorHubPage() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [page, setPage] = useState(1);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [activeCapabilityOp, setActiveCapabilityOp] = useState<Operator | null>(null);
  const [viewingDetailsOp, setViewingDetailsOp] = useState<Operator | null>(null);

  // TanStack Query for Operators
  const { data: operators = [], isLoading, isError, error, refetch, isFetching } = useOperators();

  // Summary Metrics calculated dynamically from live data
  const stats = useMemo(() => {
    const totalOps = operators.length;
    const activeOps = operators.filter((o) => o.status?.toUpperCase() === "ACTIVE").length;
    const countries = new Set(operators.map((o) => o.countryCode)).size;
    const inactive = totalOps - activeOps;
    return {
      total: totalOps,
      active: activeOps,
      countries,
      inactive
    };
  }, [operators]);

  // Filtering
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return operators.filter((o) => {
      if (filter !== "All" && o.status?.toUpperCase() !== filter.toUpperCase()) return false;
      if (!q) return true;
      return (
        o.name.toLowerCase().includes(q) ||
        o.operatorCode.toLowerCase().includes(q) ||
        o.countryCode.toLowerCase().includes(q)
      );
    });
  }, [operators, query, filter]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const startIdx = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  const hasFilters = query || filter !== "All";

  const resetFilters = () => {
    setQuery("");
    setFilter("All");
    setPage(1);
  };

  const exportCsv = () => {
    const head = ["Operator Name", "Operator Code", "Country Code", "Status", "Created At"];
    const body = filtered.map((o) =>
      [o.name, o.operatorCode, o.countryCode, o.status, o.createdAt]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
    const blob = new Blob([[head.join(","), ...body].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "operators.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const th =
    "px-5 py-3.5 text-left text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500 font-mono";

  return (
    <div className="relative min-h-full">
      {/* ── Atmosphere ── */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-[520px] w-[520px] bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.18),transparent_65%)]" />
        <div className="absolute right-0 top-32 h-[450px] w-[450px] bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.04),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.08),transparent_65%)]" />
      </div>

      <style>{`
        @keyframes sv-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .sv-rise { opacity: 0; animation: sv-rise .6s cubic-bezier(.22,1,.36,1) forwards; }
        @media (prefers-reduced-motion: reduce) { .sv-rise { animation: none; opacity: 1; } }
      `}</style>

      <div className="relative mx-auto flex flex-col gap-6 p-5 sm:p-8">
        {/* Header */}
        <header className="sv-rise flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`text-[10px] uppercase tracking-[0.28em] text-slate-400 dark:text-slate-500 ${mono}`}>
              Network Infrastructure
            </p>
            <h2 className="mt-2 text-[28px] font-light tracking-tight text-slate-900 dark:text-white">
              Operator <span className="text-indigo-600 dark:text-indigo-400 font-medium">Hub</span>
            </h2>
            <p className="mt-1 text-[13px] font-light text-slate-500 dark:text-slate-400">
              Manage telecommunications operator integrations, routing codes, and core network capabilities.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-600 shadow-sm transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-white/15 dark:hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-md bg-indigo-600 px-4 text-xs font-medium text-white shadow-sm transition-all hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-400 active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              Add New Operator
            </button>
          </div>
        </header>

        {/* Stats */}
        <section aria-label="Summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            index={0}
            label="Total operators"
            value={stats.total}
            icon={<Icon name={"operators" as IconName} className="h-5 w-5" strokeWidth={1.7} />}
          />
          <StatCard
            index={1}
            label="Active operators"
            value={stats.active}
            tone="teal"
            icon={<Check className="h-5 w-5" />}
          />
          <StatCard
            index={2}
            label="Countries covered"
            value={stats.countries}
            icon={<Icon name={"globe" as IconName} className="h-5 w-5" strokeWidth={1.7} />}
          />
          <StatCard
            index={3}
            label="Inactive / Onboarding"
            value={stats.inactive}
            icon={<Icon name={"check" as IconName} className="h-5 w-5" strokeWidth={1.7} />}
          />
        </section>

        {/* Table Card */}
        <section className={`sv-rise ${card} overflow-hidden`} style={{ animationDelay: "260ms" }}>
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-slate-100 dark:border-white/[0.06]">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
              <label className="relative block w-full max-w-[280px]">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <Icon name={"search" as IconName} className="h-4 w-4" />
                </span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search by operator or code…"
                  aria-label="Filter operators"
                  className={`${control} w-full pl-9 pr-3 text-xs placeholder:text-slate-400 dark:placeholder:text-slate-500 [&::-webkit-search-cancel-button]:appearance-none`}
                />
              </label>

              <div role="tablist" aria-label="Status filter" className="inline-flex  rounded-lg bg-slate-100 p-0.5 dark:bg-white/[0.04] dark:ring-1 dark:ring-inset dark:ring-white/[0.06]">
                {FILTERS.map((f) => {
                  const on = filter === f;
                  return (
                    <button
                      key={f}
                      role="tab"
                      type="button"
                      aria-selected={on}
                      onClick={() => {
                        setFilter(f);
                        setPage(1);
                      }}
                      className={
                        `h-7 rounded-md px-3 cursor-pointer text-[11px] font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${mono} ` +
                        (on
                          ? "bg-indigo-600 text-white shadow-sm dark:bg-indigo-500"
                          : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100")
                      }
                    >
                      {f}
                    </button>
                  );
                })}
              </div>

              {/* {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.04]"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear filters
                </button>
              )} */}
            </div>

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs text-indigo-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/40 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-indigo-300 dark:hover:border-indigo-400/30 dark:hover:bg-indigo-400/10"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          </div>

          {/* Table Body / Loading / Error */}
          {isLoading ? (
            <TableSkeleton th={th} />
          ) : isError ? (
            <div className="flex flex-col items-center py-16 px-4 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 dark:bg-rose-500/10">
                <Icon name={"alert" as IconName} className="h-5 w-5" />
              </span>
              <p className="mt-4 text-sm font-medium text-slate-900 dark:text-white">
                Failed to load operators
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                {error instanceof Error ? error.message : "Unable to reach the operator service endpoint."}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-white/[0.06] dark:bg-white/[0.02]">
                      <th scope="col" className={th}>Operator</th>
                      <th scope="col" className={th}>Operator Code</th>
                      <th scope="col" className={th}>Country</th>
                      <th scope="col" className={th}>Status</th>
                      <th scope="col" className={th}>Created</th>
                      <th scope="col" className={`${th} text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {rows.map((o, i) => (
                      <tr
                        key={o.id}
                        className="transition-colors duration-150 hover:bg-indigo-50/25 dark:hover:bg-white/[0.025]"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3.5">
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-light ring-1 ring-inset ${TILES[i % TILES.length]
                                }`}
                            >
                              {o.name
                                .split(" ")
                                .slice(0, 2)
                                .map((w) => w[0])
                                .join("")
                                .toUpperCase()}
                            </span>
                            <div className="min-w-0 leading-tight">
                              <p className="text-[14px] font-light text-slate-800 dark:text-white truncate">
                                {o.name}
                              </p>
                              <p className={`mt-0.5 text-xs text-slate-400 dark:text-slate-500 ${mono}`}>
                                {o.id}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-block rounded-md  bg-slate-100 px-2.5 py-1 text-xs font-light text-slate-700 dark:bg-white/[0.04] dark:text-indigo-300 dark:ring-1 dark:ring-inset dark:ring-white/[0.06] ${mono}`}>
                            {o.operatorCode}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-flex items-center font-light rounded bg-slate-100 px-2 py-0.5 text-xs font-light text-slate-600 dark:bg-white/[0.05] dark:text-slate-300 dark:ring-1 dark:ring-inset dark:ring-white/[0.06] ${mono}`}>
                            {o.countryCode}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <StatusPill status={o.status} />
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-light text-[13px] text-slate-500 dark:text-slate-400">
                          {fmtDate(o.createdAt)}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setActiveCapabilityOp(o)}
                              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 text-[14px] font-light text-indigo-600 hover:bg-indigo-50/50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-indigo-300 dark:hover:bg-white/[0.06]"
                            >
                              <Settings2 className="h-3.5 w-3.5" />
                              Capability
                            </button>
                            <RowMenu
                              operator={o}
                              onConfigureCapability={setActiveCapabilityOp}
                              onViewDetails={setViewingDetailsOp}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {rows.length === 0 && (
                  <div className="flex flex-col items-center py-16 px-4 text-center">
                    <EmptyOperatorsIllustration isSearch={Boolean(hasFilters)} />
                    <p className="text-base font-medium text-slate-900 dark:text-white">
                      {hasFilters ? "No matching operators found" : "No operators registered yet"}
                    </p>
                    <p className="mt-1.5 max-w-sm text-xs font-light leading-relaxed text-slate-500 dark:text-slate-400">
                      {hasFilters
                        ? "We couldn't find any operators matching your query or status filter."
                        : "Your platform currently has no configured operators. Register your first network operator to begin routing services."}
                    </p>
                    <div className="mt-5 flex items-center gap-3">
                      {hasFilters ? (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:bg-white/[0.06]"
                        >
                          Clear filters
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAddModalOpen(true)}
                          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white shadow-sm transition-all hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-400"
                        >
                          <Plus className="h-4 w-4" />
                          Add New Operator
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer / Pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 dark:border-white/[0.06] dark:bg-white/[0.015]">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {filtered.length === 0 ? (
                    "No results"
                  ) : (
                    <>
                      Showing <span className="font-medium text-slate-700 dark:text-slate-200">{startIdx + 1}</span> to{" "}
                      <span className="font-medium text-slate-700 dark:text-slate-200">{startIdx + rows.length}</span> of{" "}
                      <span className="font-medium text-slate-700 dark:text-slate-200">{filtered.length}</span> operators
                    </>
                  )}
                </p>

                {pages > 1 && (
                  <nav aria-label="Pagination" className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={current === 1}
                      onClick={() => setPage(current - 1)}
                      className="flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-600 disabled:opacity-40 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300"
                    >
                      Previous
                    </button>
                    {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPage(p)}
                        className={
                          "flex h-8 w-8 items-center justify-center rounded-lg text-xs " +
                          (p === current
                            ? "bg-indigo-600 font-medium text-white shadow-sm"
                            : "border border-slate-200 bg-white text-slate-600 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300")
                        }
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={current === pages}
                      onClick={() => setPage(current + 1)}
                      className="flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-600 disabled:opacity-40 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300"
                    >
                      Next
                    </button>
                  </nav>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Modals */}
      {addModalOpen && <CreateOperatorModal onClose={() => setAddModalOpen(false)} />}
      {activeCapabilityOp && (
        <ConfigureCapabilityModal
          operator={activeCapabilityOp}
          onClose={() => setActiveCapabilityOp(null)}
        />
      )}
      {viewingDetailsOp && (
        <OperatorDetailsModal
          operator={viewingDetailsOp}
          onClose={() => setViewingDetailsOp(null)}
          onConfigureCapability={setActiveCapabilityOp}
        />
      )}
    </div>
  );
}