"use client";

import { Icon } from "@/components/Icon";
import { Check, ChevronDown, Layers, Plus, RefreshCw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useCreateTenant, useTenants, useUpdateTenant, useUpdateTenantStatus } from "@/hooks/use-tenants";
import { useToast } from "@/components/toast";
import { TenantOperatorsModal } from "@/components/tenant-operators-modal";
import type { Tenant } from "@/types/tenant";

/* ────────────────────────────── Styles & Config ────────────────────────────── */

const PAGE_SIZE = 10;

const TILES = [
  "bg-indigo-50 text-indigo-600 ring-indigo-600/10 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-400/20",
  "bg-teal-50 text-teal-600 ring-teal-600/10 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-400/20",
  "bg-sky-50 text-sky-600 ring-sky-600/10 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/20"
];

const card =
  "rounded-md border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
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

/* ────────────────────────────── Small pieces ────────────────────────────── */

function StatusPill({ status }: { status: string }) {
  const upper = status?.toUpperCase();
  const active = upper === "ACTIVE";
  const suspended = upper === "SUSPENDED";
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-light ring-1 ring-inset " +
        (active
          ? "bg-teal-50 text-teal-700 ring-teal-600/15 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-400/20"
          : suspended
            ? "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20"
            : "bg-slate-100 text-slate-700 ring-slate-600/15 dark:bg-white/[0.05] dark:text-slate-300 dark:ring-white/[0.08]")
      }
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${active
          ? "bg-teal-400 shadow-[0_0_6px_rgba(45,212,191,0.9)]"
          : suspended
            ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]"
            : "bg-slate-400"
          }`}
      />
      {status}
    </span>
  );
}

function FilterSelect({
  value,
  onChange,
  options,
  label
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className={`${control} flex w-full cursor-pointer items-center justify-between gap-2 pl-3.5 pr-2 text-left`}
      >
        <span className="truncate text-[14px] font-light">{selected?.label}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-300 transition-transform duration-200 ${open ? "rotate-180 text-indigo-500" : ""
            }`}
        />
      </button>

      <div
        role="listbox"
        aria-label={label}
        className={
          "absolute left-0 top-[calc(100%+6px)] z-30 w-full min-w-[190px] origin-top-left overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.28)] transition-all duration-150 " +
          "dark:border-white/[0.08] dark:bg-[#060A17] " +
          (open
            ? "visible translate-y-0 scale-100 opacity-100"
            : "invisible -translate-y-1 scale-[0.98] opacity-0")
        }
      >
        {options.map((o) => {
          const isSelected = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
              className={
                "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors duration-100 " +
                (isSelected
                  ? "bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                  : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.04]")
              }
            >
              <span className="truncate">{o.label}</span>
              {isSelected && (
                <Check className="h-4 w-4 shrink-0 text-indigo-500 dark:text-indigo-400" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Row action menu, rendered in a portal */
function RowMenu({
  tenant,
  onEdit,
  onToggleStatus,
  onManageOperators,
}: {
  tenant: Tenant;
  onEdit: (tenant: Tenant) => void;
  onToggleStatus: (tenant: Tenant) => void;
  onManageOperators: (tenant: Tenant) => void;
}) {
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const open = pos !== null;

  useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menuRef.current?.contains(t) && !btnRef.current?.contains(t)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  const toggle = () => {
    if (open) return setPos(null);
    const r = btnRef.current!.getBoundingClientRect();
    setPos({ top: r.bottom + 6, right: window.innerWidth - r.right });
  };

  const item =
    "flex w-full items-center gap-2.5 cursor-pointer rounded-lg px-3 py-2 text-sm transition-colors duration-150";

  const isActive = tenant.status?.toUpperCase() === "ACTIVE";

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Actions for ${tenant.name}`}
        className={
          "flex h-8 w-8 items-center justify-center rounded-md border border-indigo-300 cursor-pointer text-slate-400 transition-all duration-200 " +
          "hover:border-slate-200 hover:bg-white  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 " +
          "dark:hover:border-white/[0.08] dark:hover:bg-white/[0.04] dark:hover:text-slate-200 " +
          (open ? "border-slate-200 bg-white text-slate-700 dark:border-white/[0.08] dark:bg-white/[0.05]" : "")
        }
      >
        <Icon name="more" strokeWidth={2.6} />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ position: "fixed", top: pos.top, right: pos.right }}
            className="tn-pop z-50 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.3)] dark:border-white/[0.08] dark:bg-[#060A17]"
          >
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                onManageOperators(tenant);
                setPos(null);
              }}
              className={`${item} text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.04] dark:hover:text-white`}
            >
              <Layers className="h-4 w-4 text-indigo-500" />
              Manage operators
            </button>
            <div className="my-1 h-px bg-slate-100 dark:bg-white/[0.06]" />
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                onEdit(tenant);
                setPos(null);
              }}
              className={`${item} text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/[0.04] dark:hover:text-white`}
            >
              <Icon name="edit" className="h-4 w-4" />
              Edit tenant
            </button>
            <div className="my-1 h-px bg-slate-100 dark:bg-white/[0.06]" />
            <button
              role="menuitem"
              type="button"
              onClick={() => {
                onToggleStatus(tenant);
                setPos(null);
              }}
              className={`${item} ${isActive
                ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                : "text-teal-600 hover:bg-teal-50 dark:text-teal-400 dark:hover:bg-teal-950/40"
                }`}
            >
              <Icon name="power" className="h-4 w-4" />
              {isActive ? "Suspend tenant" : "Activate tenant"}
            </button>
          </div>,
          document.body
        )}
    </>
  );
}

function PageButton({
  children,
  active,
  disabled,
  onClick,
  label
}: {
  children: ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={
        "flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-sm outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-indigo-500/40 " +
        (active
          ? "border-indigo-600 bg-indigo-600 font-medium text-white shadow-[0_6px_14px_-6px_rgba(79,70,229,0.7)]"
          : disabled
            ? "cursor-not-allowed border-slate-200 bg-white text-slate-300 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-slate-600"
            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-white/15 dark:hover:text-white")
      }
    >
      {children}
    </button>
  );
}

/* ────────────────────────────── Empty State & Skeleton ────────────────────────────── */

function EmptyTenantsIllustration({ isSearch = false }: { isSearch?: boolean }) {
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
      {/* Atmospheric ambient glow */}
      <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-indigo-500/25 via-indigo-400/15 to-teal-400/20 blur-xl" />

      {/* Decorative dashed outer boundary */}
      <div className="absolute inset-0 rounded-3xl border border-dashed border-indigo-200/70 bg-gradient-to-b from-indigo-50/30 to-transparent dark:border-white/[0.08] dark:from-white/[0.02] dark:to-transparent" />

      {/* Center elevated glass card */}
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
          <path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16" />
          <path d="M15 9h4a1 1 0 0 1 1 1v11" />
          <path d="M2 21h20" />
          <path d="M8 8h2" />
          <path d="M8 12h2" />
          <path d="M8 16h2" />
          <path d="M18 13h.01" />
          <path d="M18 17h.01" />
        </svg>
      </div>

      {/* Floating status beacon badge */}
      <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-teal-400 text-slate-900 shadow-sm ring-2 ring-white dark:ring-[#060A17]">
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 5v14M5 12h14" />
        </svg>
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
            <th scope="col" className={th}>Tenant</th>
            <th scope="col" className={th}>Tenant Code</th>
            <th scope="col" className={th}>Status</th>
            <th scope="col" className={th}>Created</th>
            <th scope="col" className={th}>Last Updated</th>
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
                <div className="h-6 w-20 rounded-md bg-slate-100 dark:bg-white/[0.05]" />
              </td>
              <td className="px-5 py-4">
                <div className="h-5 w-16 rounded-full bg-slate-100 dark:bg-white/[0.05]" />
              </td>
              <td className="px-5 py-4">
                <div className="h-3.5 w-24 rounded-md bg-slate-100 dark:bg-white/[0.04]" />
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

/* ────────────────────────────── Register Modal ────────────────────────────── */

function CreateTenantModal({
  onClose
}: {
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [tenantCode, setTenantCode] = useState("");
  const [name, setName] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  const createMutation = useCreateTenant();

  const handleClose = () => {
    setValidationError(null);
    setTenantCode("");
    setName("");
    createMutation.reset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = tenantCode.trim().toUpperCase();
    const cleanName = name.trim();

    if (!cleanCode) {
      setValidationError("Tenant code is required.");
      return;
    }
    if (!cleanName) {
      setValidationError("Tenant name is required.");
      return;
    }

    setValidationError(null);
    try {
      await createMutation.mutateAsync({
        tenantCode: cleanCode,
        name: cleanName
      });
      toast({
        variant: "success",
        title: "Tenant registered",
        description: `${cleanName} (${cleanCode}) has been registered successfully.`,
      });
      handleClose();
    } catch {
      // Error message is captured by createMutation.error
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-tenant-title"
        className="relative w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl transition-all dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 id="create-tenant-title" className="text-lg font-medium text-slate-900 dark:text-white">
              Register New Tenant
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Create a new platform tenant to manage service and subscriber allocations.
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
              Tenant Code
            </label>
            <input
              type="text"
              value={tenantCode}
              onChange={(e) => setTenantCode(e.target.value.toUpperCase())}
              placeholder="e.g. TELEMAGIC"
              className={`${control} mt-1 w-full px-3.5 uppercase font-mono text-sm`}
              disabled={createMutation.isPending}
            />
            <p className={`mt-1 text-[11px] text-slate-400 dark:text-slate-500 ${mono}`}>
              Unique uppercase code used for system identifiers and credentials.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Tenant Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Telemagic Communications Limited"
              className={`${control} mt-1 w-full px-3.5 text-sm`}
              disabled={createMutation.isPending}
            />
          </div>

          {(validationError || createMutation.isError) && (
            <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              {validationError ||
                (createMutation.error instanceof Error
                  ? createMutation.error.message
                  : "Failed to register tenant. Please check endpoint connectivity.")}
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
              {createMutation.isPending ? "Registering…" : "Register Tenant"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Edit Modal ────────────────────────────── */

function EditTenantModal({
  tenant,
  onClose,
}: {
  tenant: Tenant;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const [tenantCode, setTenantCode] = useState(() => tenant.tenantCode || "");
  const [name, setName] = useState(() => tenant.name || "");
  const [validationError, setValidationError] = useState<string | null>(null);

  const updateMutation = useUpdateTenant();

  const handleClose = () => {
    setValidationError(null);
    updateMutation.reset();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = tenantCode.trim().toUpperCase();
    const cleanName = name.trim();

    if (!cleanCode) {
      setValidationError("Tenant code is required.");
      return;
    }
    if (!cleanName) {
      setValidationError("Tenant name is required.");
      return;
    }

    setValidationError(null);
    try {
      await updateMutation.mutateAsync({
        id: tenant.id,
        payload: {
          tenantCode: cleanCode,
          name: cleanName,
        },
      });
      toast({
        variant: "success",
        title: "Tenant updated",
        description: `Successfully updated ${cleanName} (${cleanCode}).`,
      });
      handleClose();
    } catch {
      // Error captured in updateMutation.error
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={handleClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-tenant-title"
        className="relative w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl transition-all dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 id="edit-tenant-title" className="text-lg font-medium text-slate-900 dark:text-white">
              Edit Tenant
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Update tenant details and configuration identifiers.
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
              Tenant Code
            </label>
            <input
              type="text"
              value={tenantCode}
              onChange={(e) => setTenantCode(e.target.value.toUpperCase())}
              placeholder="e.g. TELEMAGIC"
              className={`${control} mt-1 w-full px-3.5 uppercase font-mono text-sm`}
              disabled={updateMutation.isPending}
            />
            <p className={`mt-1 text-[11px] text-slate-400 dark:text-slate-500 ${mono}`}>
              Unique uppercase code used for system identifiers and credentials.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Tenant Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Telemagic Communications Limited"
              className={`${control} mt-1 w-full px-3.5 text-sm`}
              disabled={updateMutation.isPending}
            />
          </div>

          {(validationError || updateMutation.isError) && (
            <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              {validationError ||
                (updateMutation.error instanceof Error
                  ? updateMutation.error.message
                  : "Failed to update tenant.")}
            </div>
          )}

          <div className="mt-6 flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={updateMutation.isPending}
              className="h-9 rounded-md cursor-pointer border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="inline-flex cursor-pointer h-9 items-center gap-2 rounded-md bg-indigo-600 px-4 text-xs font-medium text-white shadow-sm transition-all hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:opacity-50"
            >
              {updateMutation.isPending ? "Saving changes…" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Status Toggle Modal ────────────────────────────── */

function ToggleStatusModal({
  tenant,
  onClose,
}: {
  tenant: Tenant;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const statusMutation = useUpdateTenantStatus();
  const isActive = tenant.status?.toUpperCase() === "ACTIVE";
  const targetStatus = isActive ? "SUSPENDED" : "ACTIVE";

  const handleToggle = async () => {
    try {
      await statusMutation.mutateAsync({
        id: tenant.id,
        payload: { status: targetStatus },
      });
      toast({
        variant: "success",
        title: targetStatus === "ACTIVE" ? "Tenant activated" : "Tenant suspended",
        description: `${tenant.name} has been ${targetStatus === "ACTIVE" ? "activated" : "suspended"} successfully.`,
      });
      onClose();
    } catch {
      // Captured by statusMutation.error
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="toggle-status-title"
        className="relative w-full max-w-md rounded-md border border-slate-200/80 bg-white p-6 shadow-2xl transition-all dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isActive
                ? "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400"
                : "bg-teal-50 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400"
                }`}
            >
              <Icon name="power" className="h-5 w-5" />
            </span>
            <div>
              <h3 id="toggle-status-title" className="text-base font-medium text-slate-900 dark:text-white">
                {isActive ? "Suspend Tenant" : "Activate Tenant"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {tenant.name} ({tenant.tenantCode})
              </p>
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

        <p className="mt-4 text-[15px] font-light leading-relaxed text-slate-600 dark:text-slate-300">
          {isActive
            ? `Are you sure you want to suspend "${tenant.name}"? Suspended tenants will not be able to process requests until their status is set back to Active.`
            : `Are you sure you want to activate "${tenant.name}"? This will restore service operations and credentials for this tenant.`}
        </p>

        {statusMutation.isError && (
          <div className="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
            {statusMutation.error instanceof Error
              ? statusMutation.error.message
              : "Failed to update tenant status. Please try again."}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={statusMutation.isPending}
            className="h-9 rounded-md cursor-pointer border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleToggle}
            disabled={statusMutation.isPending}
            className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-md px-4 text-xs font-medium text-white shadow-sm transition-all focus-visible:ring-2 disabled:opacity-50 ${isActive
              ? "bg-rose-600 hover:bg-rose-500 focus-visible:ring-rose-400"
              : "bg-teal-600 hover:bg-teal-500 focus-visible:ring-teal-400"
              }`}
          >
            {statusMutation.isPending
              ? isActive
                ? "Suspending…"
                : "Activating…"
              : isActive
                ? "Suspend Tenant"
                : "Activate Tenant"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Page ────────────────────────────── */

export default function TenantsPage() {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [statusTenant, setStatusTenant] = useState<Tenant | null>(null);
  const [operatorsTenant, setOperatorsTenant] = useState<Tenant | null>(null);

  // TanStack Query consumer
  const { data: tenants = [], isLoading, isError, error, refetch, isFetching } = useTenants();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tenants.filter((t) => {
      if (status !== "all" && t.status?.toUpperCase() !== status.toUpperCase()) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.tenantCode.toLowerCase().includes(q)
      );
    });
  }, [tenants, query, status]);

  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages);
  const startIdx = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  const hasFilters = query || status !== "all";

  const reset = () => {
    setQuery("");
    setStatus("all");
    setPage(1);
  };

  const th =
    "px-5 py-3 text-left text-[12px] font-light uppercase tracking-wider text-slate-500 dark:text-slate-300 font-mono";

  return (
    <div className="relative min-h-full">
      {/* ── Atmosphere ── */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-[520px] w-[520px] bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.18),transparent_65%)]" />
        <div className="absolute right-0 top-32 h-[450px] w-[450px] bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.04),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(45,212,191,0.08),transparent_65%)]" />
      </div>

      <style>{`
        @keyframes tn-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes tn-row { from { opacity: 0; } to { opacity: 1; } }
        @keyframes tn-pop { from { opacity: 0; transform: translateY(-4px) scale(.97); } to { opacity: 1; transform: none; } }
        .tn-rise { animation: tn-rise .6s cubic-bezier(.22,1,.36,1) backwards; }
        .tn-row { animation: tn-row .3s ease-out backwards; }
        .tn-pop { animation: tn-pop .16s ease-out; transform-origin: top right; }
        @media (prefers-reduced-motion: reduce) { .tn-rise, .tn-row, .tn-pop { animation: none; } }
      `}</style>

      <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
        {/* Header */}
        <header className="tn-rise flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`text-[10px] uppercase tracking-[0.28em] text-slate-400 dark:text-slate-500 ${mono}`}>
              Platform Tenants
            </p>
            <h2 className="mt-2 text-[26px] font-light tracking-tight text-slate-900 dark:text-white">
              Tenant <span className="text-indigo-600 dark:text-indigo-400">Management</span>
            </h2>
            <p className="mt-1 text-[14px] font-light text-slate-500 dark:text-slate-400">
              Configure and monitor platform tenants and their service assignments.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="inline-flex h-9 items-center gap-1.5 cursor-pointer rounded border border-slate-200 bg-white px-3 text-xs text-slate-600 shadow-sm transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:border-white/15 dark:hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded bg-indigo-600 px-4 text-xs font-medium text-white shadow-sm transition-all duration-200 hover:bg-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-400 active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              Register New Tenant
            </button>
          </div>
        </header>

        {/* Filters */}
        <section className={`tn-rise ${card} p-4`} style={{ animationDelay: "80ms" }}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="group relative min-w-[240px] flex-1">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors duration-200 group-focus-within:text-indigo-500"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by tenant name or code…"
                aria-label="Search tenants"
                className={`${control} w-full pl-10 pr-3.5 placeholder:text-slate-400 dark:placeholder:text-slate-500 [&::-webkit-search-cancel-button]:appearance-none`}
              />
            </div>

            <div className="w-full sm:w-auto sm:min-w-[160px]">
              <FilterSelect
                label="Status"
                value={status}
                onChange={(v) => {
                  setStatus(v);
                  setPage(1);
                }}
                options={[
                  { value: "all", label: "Status: All" },
                  { value: "ACTIVE", label: "Status: Active" },
                  { value: "SUSPENDED", label: "Status: Suspended" },
                  { value: "INACTIVE", label: "Status: Inactive" }
                ]}
              />
            </div>

            {/* {hasFilters && (
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1.5 rounded px-2.5 py-2 text-xs font-medium text-slate-500 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 dark:text-slate-400 dark:hover:bg-white/[0.04] dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
                Clear filters
              </button>
            )} */}
          </div>
        </section>

        {/* Table */}
        <section className={`tn-rise ${card} overflow-hidden`} style={{ animationDelay: "160ms" }}>
          {isLoading ? (
            <TableSkeleton th={th} />
          ) : isError ? (
            <div className="flex flex-col items-center py-16 px-4 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 dark:bg-rose-500/10">
                <Icon name="alert" className="h-5 w-5" />
              </span>
              <p className="mt-4 text-[16px] font-light text-slate-900 dark:text-white">
                Failed to load tenants
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                {error instanceof Error ? error.message : "Unable to reach the tenant service endpoint."}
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
                <table className="w-full min-w-[760px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-white/[0.06] dark:bg-white/[0.02]">
                      <th scope="col" className={th}>Tenant</th>
                      <th scope="col" className={th}>Tenant Code</th>
                      <th scope="col" className={th}>Status</th>
                      <th scope="col" className={th}>Created</th>
                      <th scope="col" className={th}>Last Updated</th>
                      <th scope="col" className={`${th} text-right`}>Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                    {rows.map((t, i) => (
                      <tr
                        key={t.id}
                        className="tn-row transition-colors duration-150 hover:bg-indigo-50/40 dark:hover:bg-white/[0.02]"
                        style={{ animationDelay: `${i * 35}ms` }}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3.5">
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[13px] font-medium ring-1 ring-inset ${TILES[i % TILES.length]
                                }`}
                            >
                              {t.name
                                .split(" ")
                                .slice(0, 2)
                                .map((w) => w[0])
                                .join("")
                                .toUpperCase()}
                            </span>
                            <div className="min-w-0 leading-tight">
                              <p className="text-[14px] font-light text-slate-800 dark:text-white truncate">
                                {t.name}
                              </p>
                              <p className={`mt-0.5 text-xs text-slate-400 dark:text-slate-300 ${mono}`}>
                                {t.id}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span className={`inline-block rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 dark:bg-white/[0.04] dark:text-indigo-300 dark:ring-1 dark:ring-inset dark:ring-white/[0.06] ${mono}`}>
                            {t.tenantCode}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <StatusPill status={t.status} />
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-[13px] text-slate-500 dark:text-slate-400">
                          {fmtDate(t.createdAt)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-[13px] text-slate-500 dark:text-slate-500">
                          {fmtDate(t.updatedAt)}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setOperatorsTenant(t)}
                              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-indigo-300 bg-white px-2.5 text-[14px] font-light text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
                              title="Manage assigned operators & capabilities"
                            >
                              <Layers className="h-3.5 w-3.5 text-indigo-500" />
                              Operators
                            </button>
                            <RowMenu
                              tenant={t}
                              onEdit={(tenant) => setEditingTenant(tenant)}
                              onToggleStatus={(tenant) => setStatusTenant(tenant)}
                              onManageOperators={(tenant) => setOperatorsTenant(tenant)}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {rows.length === 0 && (
                  <div className="flex flex-col items-center py-16 px-4 text-center">
                    <EmptyTenantsIllustration isSearch={Boolean(hasFilters)} />
                    <p className="text-base font-medium text-slate-900 dark:text-white">
                      {hasFilters ? "No matching tenants found" : "No tenants registered yet"}
                    </p>
                    <p className="mt-1.5 max-w-sm text-xs font-light leading-relaxed text-slate-500 dark:text-slate-400">
                      {hasFilters
                        ? "We couldn't find any tenants matching your query or filter criteria."
                        : "Your platform currently has no active tenants. Register your first tenant to start managing services and credentials."}
                    </p>
                    <div className="mt-5 flex items-center gap-3">
                      {hasFilters ? (
                        <button
                          type="button"
                          onClick={reset}
                          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:bg-white/[0.06]"
                        >
                          Clear filters
                        </button>
                      ) : (
                        ""
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer / pagination */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3.5 dark:border-white/[0.06] dark:bg-white/[0.015]">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {total === 0 ? (
                    "No results"
                  ) : (
                    <>
                      Showing <span className="font-medium text-slate-700 dark:text-slate-200">{startIdx + 1}</span> to{" "}
                      <span className="font-medium text-slate-700 dark:text-slate-200">{startIdx + rows.length}</span> of{" "}
                      <span className="font-medium text-slate-700 dark:text-slate-200">{total}</span> tenants
                    </>
                  )}
                </p>

                {pages > 1 && (
                  <nav aria-label="Pagination" className="flex items-center gap-1.5">
                    <PageButton disabled={current === 1} onClick={() => setPage(current - 1)} label="Previous page">
                      Previous
                    </PageButton>
                    {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                      <PageButton key={n} active={n === current} onClick={() => setPage(n)} label={`Page ${n}`}>
                        {n}
                      </PageButton>
                    ))}
                    <PageButton disabled={current === pages} onClick={() => setPage(current + 1)} label="Next page">
                      Next
                    </PageButton>
                  </nav>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      {/* Modal for creating a tenant */}
      {modalOpen && <CreateTenantModal onClose={() => setModalOpen(false)} />}

      {/* Modal for editing a tenant */}
      {editingTenant && (
        <EditTenantModal
          tenant={editingTenant}
          onClose={() => setEditingTenant(null)}
        />
      )}

      {/* Modal for confirming status toggle */}
      {statusTenant && (
        <ToggleStatusModal
          tenant={statusTenant}
          onClose={() => setStatusTenant(null)}
        />
      )}

      {/* Modal for managing tenant operators and capabilities */}
      {operatorsTenant && (
        <TenantOperatorsModal
          tenant={operatorsTenant}
          onClose={() => setOperatorsTenant(null)}
        />
      )}
    </div>
  );
}
