"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Hash,
  Layers,
  Loader2,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Settings2,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import {
  useAssignOperatorToTenant,
  useConfigureOperatorCapability,
  useOperators,
  useTenantOperatorCapabilities,
  useTenantOperators,
} from "@/hooks/use-operators";
import { useToast } from "@/components/toast";
import type {
  ConfigureOperatorCapabilityPayload,
  TenantOperator,
} from "@/types/operator";
import type { Tenant } from "@/types/tenant";

const mono = "font-mono";
const card =
  "rounded-md border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";

const control =
  "h-10 rounded-md border border-slate-200 bg-slate-50/80 text-sm text-slate-700 outline-none transition-all duration-200 " +
  "hover:border-slate-300 focus:border-indigo-400 focus:bg-white focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-indigo-500 dark:focus:bg-white/[0.05]";

const btnCancel =
  "h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98] disabled:opacity-40 " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]";
const btnPrimary =
  "inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white shadow-sm transition-all hover:bg-indigo-500 active:scale-[0.98] disabled:opacity-50 " +
  "dark:bg-indigo-500 dark:hover:bg-indigo-400";
const closeBtn =
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200";

const CAPABILITY_DEFINITIONS = [
  { id: "USSD", label: "USSD Gateway", icon: Hash, desc: "Interactive USSD menu sessions (*410#)" },
  { id: "SMS", label: "SMS Notifications", icon: MessageSquare, desc: "Transactional & handoff text messages" },
  { id: "CHARGING", label: "Billing & Charging", icon: Wallet, desc: "Direct operator billing (Prepaid/Postpaid)" },
  { id: "CRBT_PROVISIONING", label: "CRBT Provisioning", icon: Phone, desc: "Ringback tune CMS sync & profile lifecycle" },
  { id: "VOICE", label: "Interactive Voice", icon: Smartphone, desc: "Voice AI & automated call channels" },
];

type Option = { value: string; label: string };

const ENVIRONMENT_OPTIONS: Option[] = [
  { value: "SIMULATOR", label: "SIMULATOR (Sandbox)" },
  { value: "PRODUCTION", label: "PRODUCTION (Live Telco Gateway)" },
];
const CHARGING_MODEL_OPTIONS: Option[] = [
  { value: "PREPAID", label: "PREPAID" },
  { value: "POSTPAID", label: "POSTPAID" },
];
const WHATSAPP_PROVIDER_OPTIONS: Option[] = [
  { value: "TWILIO", label: "Twilio API" },
  { value: "INFOBIP", label: "Infobip API" },
  { value: "META_CLOUD", label: "Meta Cloud API" },
];
const TWILIO_MODE_OPTIONS: Option[] = [
  { value: "SANDBOX", label: "SANDBOX" },
  { value: "PRODUCTION", label: "PRODUCTION" },
];

/* ────────────────────────────── Dropdown (lucide icons) ────────────────────────────── */

function Select({
  id,
  value,
  onChange,
  options,
  placeholder = "Select…",
  disabled = false,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder?: string;
  disabled?: boolean;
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
  const choose = (o: Option) => {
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
      e.stopPropagation(); // close the list, not the surrounding modal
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
      if (options[active]) choose(options[active]);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className={`${control} flex w-full cursor-pointer items-center justify-between gap-2 px-3 text-left text-xs disabled:opacity-60`}
      >
        <span className={`truncate ${selected ? "" : "text-slate-400 dark:text-slate-500"}`}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className="sv-pop absolute left-0 top-full z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.3)] dark:border-white/[0.08] dark:bg-[#060A17]"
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

/* ────────────────────────────── Modal shell ────────────────────────────── */

// Only the top-most modal reacts to Escape, so closing a sub-modal never closes the drawer behind it.
const modalStack: symbol[] = [];
let scrollLocks = 0;
let savedOverflow = "";

function ModalShell({
  labelledBy,
  size = "max-w-md",
  z = "z-50",
  padded = false,
  className = "",
  onClose,
  children,
}: {
  labelledBy?: string;
  size?: string;
  z?: string;
  padded?: boolean;
  className?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const [id] = useState(() => Symbol("modal"));
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    modalStack.push(id);
    if (scrollLocks++ === 0) {
      savedOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    cardRef.current?.querySelector<HTMLElement>("form input:not([disabled]), form textarea, form button[aria-haspopup]")?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modalStack[modalStack.length - 1] === id) closeRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      modalStack.splice(modalStack.indexOf(id), 1);
      if (--scrollLocks === 0) document.body.style.overflow = savedOverflow;
    };
  }, [id]);

  return createPortal(
    <div className={`sv-fade fixed inset-0 ${z} overflow-y-auto bg-slate-900/60 backdrop-blur-sm`}>
      <style>{`
        @keyframes sv-fade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes sv-pop { from { opacity: 0; transform: translateY(8px) scale(.98); } to { opacity: 1; transform: none; } }
        .sv-fade { animation: sv-fade .18s ease-out both; }
        .sv-pop { animation: sv-pop .22s cubic-bezier(.22,1,.36,1) both; }
        @media (prefers-reduced-motion: reduce) { .sv-fade, .sv-pop { animation: none; } }
      `}</style>
      <div
        className={`flex min-h-full items-center justify-center ${padded ? "p-4" : "p-3 sm:p-5"}`}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) closeRef.current();
        }}
      >
        <div
          ref={cardRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={labelledBy}
          className={`sv-pop relative w-full ${size} rounded-xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_60px_rgba(0,0,0,0.85)] ${className}`}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Sub-Modal: Configure Capability ────────────────────────────── */

interface ConfigureCapabilitySubModalProps {
  tenant: Tenant;
  tenantOperator: TenantOperator;
  onClose: () => void;
}

function ConfigureCapabilitySubModal({ tenant, tenantOperator, onClose }: ConfigureCapabilitySubModalProps) {
  const { toast } = useToast();
  const [selectedCap, setSelectedCap] = useState("USSD");
  const [enabled, setEnabled] = useState(true);
  const [callbackSecretRef, setCallbackSecretRef] = useState("env:Available247?");
  const [currency, setCurrency] = useState("NGN");
  const [environment, setEnvironment] = useState("SIMULATOR");
  const [chargingModel, setChargingModel] = useState("PREPAID");
  const [validationError, setValidationError] = useState<string | null>(null);

  const {
    data: capabilities = [],
    refetch: refetchCaps,
  } = useTenantOperatorCapabilities(tenant.id, tenantOperator.id);

  const configureMutation = useConfigureOperatorCapability();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const payload: ConfigureOperatorCapabilityPayload = {
      enabled,
      configuration: {
        environment,
        callbackSecretRef: callbackSecretRef.trim() || undefined,
        ...(selectedCap === "CHARGING" ? { currency, chargingModel } : {}),
        ...(selectedCap === "USSD" ? { protocol: "HTTP", maxConcurrentSessions: 1000, sessionTimeoutSeconds: 120 } : {}),
        ...(selectedCap === "CRBT_PROVISIONING" ? { supportsExpiry: true, supportsActivation: true, supportsDeactivation: true } : {}),
        ...(selectedCap === "SMS" ? { provider: "SIMULATED_SMS", deliveryReceiptEnabled: true } : {}),
      },
    };

    try {
      await configureMutation.mutateAsync({
        tenantId: tenant.id,
        operatorTenantId: tenantOperator.id,
        capability: selectedCap,
        payload,
      });

      toast({
        variant: "success",
        title: "Capability Configured",
        description: `${selectedCap} capability for ${tenantOperator.operatorName} has been updated.`,
      });
      refetchCaps();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to configure capability.";
      setValidationError(msg);
      toast({
        variant: "error",
        title: "Configuration Failed",
        description: msg,
      });
    }
  };

  const lbl = "mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300";

  return (
    <ModalShell labelledBy="configure-capabilities-title" size="max-w-xl" z="z-[70]" onClose={onClose}>
      <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Settings2 className="h-5 w-5" />
          </span>
          <div>
            <h3 id="configure-capabilities-title" className="text-base font-light text-slate-900 dark:text-white">
              Configure Operator Capabilities
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {tenantOperator.operatorName} &bull; <span className={mono}>{tenant.tenantCode}</span>
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-4 p-5">
        {validationError && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Capability Selector */}
        <div>
          <span id="cap-select-label" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Select Capability
          </span>
          <div role="radiogroup" aria-labelledby="cap-select-label" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {CAPABILITY_DEFINITIONS.map((def) => {
              const isSelected = selectedCap === def.id;
              const isConfigured = capabilities.some((c) => c.capabilityCode === def.id && c.enabled);
              const IconComponent = def.icon;
              return (
                <button
                  key={def.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  title={def.desc}
                  onClick={() => {
                    setSelectedCap(def.id);
                    const existing = capabilities.find((c) => c.capabilityCode === def.id);
                    if (existing) {
                      setEnabled(existing.enabled);
                    }
                  }}
                  className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${isSelected
                    ? "border-indigo-500 bg-indigo-50/50 dark:border-indigo-400 dark:bg-indigo-500/10"
                    : "border-slate-200 hover:border-slate-300 dark:border-white/[0.08] dark:hover:border-white/20"
                    }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <IconComponent
                      className={`h-4 w-4 transition-colors ${isSelected ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400"
                        }`}
                    />
                    {isConfigured && (
                      <span
                        className="flex h-2 w-2 rounded-full bg-teal-400 shadow-[0_0_6px_rgba(45,212,191,0.9)]"
                        title="Configured and enabled"
                      />
                    )}
                  </div>
                  <span className="mt-1.5 text-xs font-medium text-slate-800 dark:text-slate-200">{def.label}</span>
                  <span className="text-[10px] text-slate-400 line-clamp-1">{def.id}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Status & Active Config */}
        <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.01]">
          <div className="flex items-center justify-between">
            <div>
              <span id="cap-status-label" className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Capability Status
              </span>
              <p className="text-[11px] text-slate-400">
                {enabled ? "Capability is active for this tenant" : "Capability is disabled"}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-labelledby="cap-status-label"
              onClick={() => setEnabled(!enabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${enabled ? "bg-teal-500" : "bg-slate-300 dark:bg-slate-700"
                }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${enabled ? "translate-x-6" : "translate-x-1"
                  }`}
              />
            </button>
          </div>
        </div>

        {/* Config details */}
        <div className="space-y-3">
          <div>
            <label htmlFor="cap-environment" className={lbl}>
              Environment
            </label>
            <Select id="cap-environment" value={environment} onChange={setEnvironment} options={ENVIRONMENT_OPTIONS} />
          </div>

          <div>
            <label htmlFor="cap-secret" className={lbl}>
              Callback Secret Reference
            </label>
            <input
              id="cap-secret"
              type="text"
              value={callbackSecretRef}
              onChange={(e) => setCallbackSecretRef(e.target.value)}
              placeholder="e.g. env:Available247?"
              className={`${control} w-full px-3 text-xs ${mono}`}
            />
            <p className="mt-1 text-[11px] text-slate-400">
              Secret ref used to authenticate inbound operator webhook events.
            </p>
          </div>

          {selectedCap === "CHARGING" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="cap-currency" className={lbl}>
                  Currency
                </label>
                <input
                  id="cap-currency"
                  type="text"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className={`${control} w-full px-3 text-xs ${mono}`}
                />
              </div>
              <div>
                <label htmlFor="cap-model" className={lbl}>
                  Charging Model
                </label>
                <Select id="cap-model" value={chargingModel} onChange={setChargingModel} options={CHARGING_MODEL_OPTIONS} />
              </div>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
          <button type="button" onClick={onClose} disabled={configureMutation.isPending} className={btnCancel}>
            Close
          </button>
          <button type="submit" disabled={configureMutation.isPending} className={btnPrimary}>
            {configureMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Save {selectedCap} Capability
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ────────────────────────────── Sub-Modal: Assign Operator to Tenant ────────────────────────────── */

interface AssignOperatorSubModalProps {
  tenant: Tenant;
  assignedOperatorIds: string[];
  onClose: () => void;
  onSuccess: () => void;
}

function AssignOperatorSubModal({
  tenant,
  assignedOperatorIds,
  onClose,
  onSuccess,
}: AssignOperatorSubModalProps) {
  const { toast } = useToast();
  const { data: allOperators = [], isLoading: operatorsLoading } = useOperators();
  const assignMutation = useAssignOperatorToTenant();

  // Filter operators that are not yet assigned to this tenant
  const availableOperators = useMemo(
    () => allOperators.filter((op) => !assignedOperatorIds.includes(op.id)),
    [allOperators, assignedOperatorIds]
  );

  const operatorOptions = useMemo<Option[]>(
    () => availableOperators.map((op) => ({ value: op.id, label: `${op.name} (${op.operatorCode}) - ${op.countryCode}` })),
    [availableOperators]
  );

  const [selectedOperatorId, setSelectedOperatorId] = useState("");
  const operatorId = selectedOperatorId || availableOperators[0]?.id || "";
  const [whatsappProvider, setWhatsappProvider] = useState("TWILIO");
  const [twilioMode, setTwilioMode] = useState("SANDBOX");
  const [twilioFrom, setTwilioFrom] = useState("whatsapp:+14155238886");
  const [authTokenSecretRef, setAuthTokenSecretRef] = useState(
    "env:7d398c133454d20ce8a7ef2496a30af2"
  );
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!operatorId) {
      setError("Please select an operator to assign.");
      return;
    }
    setError(null);

    try {
      await assignMutation.mutateAsync({
        tenantId: tenant.id,
        payload: {
          operatorId,
          configuration: {
            whatsappProvider,
            whatsappTwilio: {
              mode: twilioMode,
              from: twilioFrom,
              authTokenSecretRef,
            },
          },
        },
      });

      toast({
        variant: "success",
        title: "Operator Assigned",
        description: `Operator assigned to ${tenant.name} successfully.`,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to assign operator.";
      setError(msg);
      toast({
        variant: "error",
        title: "Assignment Failed",
        description: msg,
      });
    }
  };

  return (
    <ModalShell labelledBy="assign-operator-title" z="z-[70]" onClose={onClose}>
      <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Plus className="h-5 w-5" />
          </span>
          <div>
            <h3 id="assign-operator-title" className="text-base font-light text-slate-900 dark:text-white">
              Assign Operator to Tenant
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tenant: <span className="font-medium text-slate-700 dark:text-slate-200">{tenant.name}</span>
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="assign-operator" className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Select Operator *
          </label>
          {operatorsLoading ? (
            <div className="flex h-10 items-center gap-2 text-xs text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading operators…
            </div>
          ) : availableOperators.length === 0 ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-400">
              All available operators are already assigned to this tenant.
            </div>
          ) : (
            <Select
              id="assign-operator"
              value={operatorId}
              onChange={setSelectedOperatorId}
              options={operatorOptions}
              placeholder="Choose operator"
              disabled={assignMutation.isPending}
            />
          )}
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.01]">
          <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
            WhatsApp Integration Settings
          </span>

          <div>
            <label htmlFor="assign-provider" className="mb-1 block text-[11px] text-slate-400">Provider</label>
            <Select id="assign-provider" value={whatsappProvider} onChange={setWhatsappProvider} options={WHATSAPP_PROVIDER_OPTIONS} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="assign-mode" className="mb-1 block text-[11px] text-slate-400">Mode</label>
              <Select id="assign-mode" value={twilioMode} onChange={setTwilioMode} options={TWILIO_MODE_OPTIONS} />
            </div>
            <div>
              <label htmlFor="assign-from" className="mb-1 block text-[11px] text-slate-400">From Address</label>
              <input
                id="assign-from"
                type="text"
                value={twilioFrom}
                onChange={(e) => setTwilioFrom(e.target.value)}
                className={`${control} w-full px-3 text-xs ${mono}`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="assign-token" className="mb-1 block text-[11px] text-slate-400">Auth Token Secret Ref</label>
            <input
              id="assign-token"
              type="text"
              value={authTokenSecretRef}
              onChange={(e) => setAuthTokenSecretRef(e.target.value)}
              className={`${control} w-full px-3 text-xs ${mono}`}
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
          <button type="button" onClick={onClose} disabled={assignMutation.isPending} className={btnCancel}>
            Cancel
          </button>
          <button type="submit" disabled={assignMutation.isPending || !operatorId} className={btnPrimary}>
            {assignMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Assign Operator
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ────────────────────────────── Main Drawer: Tenant Operator Management ────────────────────────────── */

export interface TenantOperatorsModalProps {
  tenant: Tenant;
  onClose: () => void;
}

export function TenantOperatorsModal({ tenant, onClose }: TenantOperatorsModalProps) {
  const {
    data: tenantOperators = [],
    isLoading,
    isFetching,
    refetch,
  } = useTenantOperators(tenant.id);

  const [configuringOperator, setConfiguringOperator] = useState<TenantOperator | null>(null);
  const [showAssignModal, setShowAssignModal] = useState(false);

  const assignedOperatorIds = useMemo(
    () => tenantOperators.map((to) => to.operatorId),
    [tenantOperators]
  );

  return (
    <ModalShell
      labelledBy="tenant-operators-title"
      size="max-w-4xl"
      className="flex h-[85vh] flex-col overflow-hidden"
      onClose={onClose}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4 dark:border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Layers className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 id="tenant-operators-title" className="text-base font-light text-slate-900 dark:text-white">
                Tenant Operator Management
              </h3>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                {tenantOperators.length} Assigned
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-0.5">
              TENANT: <strong className="text-slate-500 dark:text-slate-400 font-light uppercase dark:text-slate-300">{tenant.name}</strong> &bull;{" "}
              <span className={mono}>{tenant.tenantCode}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            title="Refresh"
            aria-label="Refresh operators"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => setShowAssignModal(true)}
            className="inline-flex h-8 cursor-pointer text-xs items-center gap-1.5 rounded-md bg-indigo-600 px-3 text-xs font-medium text-white transition-all hover:bg-indigo-500 active:scale-[0.98] dark:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Assign Operator
          </button>

          <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}>
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 text-xs">
        {isLoading ? (
            <div className="flex h-72 flex-col items-center justify-center p-8 text-center">
              {/* Concentric Ambient Glow & Spinner */}
              <div className="relative flex items-center justify-center">
                {/* Soft Pulsing Ambient Glow */}
                <div
                  aria-hidden="true"
                  className="absolute -inset-4 animate-pulse rounded-full bg-gradient-to-tr from-indigo-500/20 via-purple-500/10 to-teal-500/20 blur-xl dark:from-indigo-500/30 dark:to-teal-500/30"
                />

                {/* Outer Subtle Dashed Orbit */}
                <div className="absolute h-20 w-20 animate-[spin_12s_linear_infinite] rounded-full border border-dashed border-indigo-500/20 dark:border-indigo-400/20" />

                {/* Main Elegant Dual-Track Spinner Ring */}
                <div className="relative h-16 w-16">
                  {/* Background Ring Track */}
                  <div className="absolute inset-0 rounded-full border-[2.5px] border-slate-200/80 dark:border-white/[0.08]" />

                  {/* Foreground Rotating Gradient Ring */}
                  <div className="absolute inset-0 animate-spin rounded-full border-[2.5px] border-transparent border-t-indigo-600 border-r-indigo-400 dark:border-t-indigo-400 dark:border-r-teal-400" />
                </div>

                {/* Center Icon with Gentle Pulse */}
                <div className="absolute flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200/60 dark:bg-[#060A17] dark:ring-white/[0.08]">
                  <Layers className="h-4 w-4 animate-pulse text-indigo-600 dark:text-indigo-400" />
                </div>
              </div>

              {/* Typography */}
              <h4 className="mt-5 text-sm font-medium tracking-tight text-slate-800 dark:text-slate-200">
                Loading Assigned Operators
              </h4>
              <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                Retrieving telco carrier bindings and capability states…
              </p>
            </div>
            ) : tenantOperators.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400 dark:border-white/[0.08]">
              <Layers className="h-10 w-10 text-slate-300 dark:text-slate-600" />
              <h4 className="mt-4 text-base font-medium text-slate-700 dark:text-slate-300">
                No Operators Assigned Yet
              </h4>
              <p className="mt-1.5 max-w-md text-sm font-light text-slate-500 dark:text-slate-400">
                Assign a telco operator line to enable USSD, SMS, Charging, and CRBT capabilities for {tenant.name}.
              </p>
              <button
                type="button"
                onClick={() => setShowAssignModal(true)}
                className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 text-xs font-medium text-white shadow-sm transition-all hover:bg-indigo-500 active:scale-[0.98] dark:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                Assign First Operator
              </button>
            </div>
            ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {tenantOperators.map((to: TenantOperator) => (
                <div
                  key={to.id}
                  className={`flex flex-col justify-between p-4 ${card} transition-all hover:border-indigo-500/40`}
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-white/[0.05] dark:text-indigo-400">
                          <Smartphone className="h-4 w-4" />
                        </span>
                        <div>
                          <h4 className="text-sm font-medium text-slate-900 dark:text-white">{to.operatorName}</h4>
                          <span className={`text-[11px] text-slate-400 ${mono}`}>
                            {to.operatorCode} &bull; {to.countryCode}
                          </span>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-700 dark:bg-teal-500/10 dark:text-teal-300">
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-400 shadow-[0_0_6px_rgba(45,212,191,0.9)]" />
                        {to.status || "ACTIVE"}
                      </span>
                    </div>

                    <div className="mt-3.5 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 dark:border-white/[0.04] dark:bg-white/[0.015]">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400">Assignment ID:</span>
                        <span className={`text-slate-600 dark:text-slate-400 ${mono}`} title={to.id}>
                          {to.id.slice(0, 12)}…
                        </span>
                      </div>
                      {to.configuration?.whatsappProvider && (
                        <div className="mt-1 flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">WhatsApp Gateway:</span>
                          <span className="font-medium text-indigo-600 dark:text-indigo-400">
                            {to.configuration.whatsappProvider}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-white/[0.04]">
                    <span className="text-[11px] text-slate-400" suppressHydrationWarning>
                      Assigned {new Date(to.createdAt).toLocaleDateString()}
                    </span>

                    <button
                      type="button"
                      onClick={() => setConfiguringOperator(to)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 active:scale-[0.98] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
                    >
                      <Settings2 className="h-3.5 w-3.5 text-indigo-500" />
                      Configure Capabilities
                    </button>
                  </div>
                </div>
              ))}
            </div>
        )}
          </div>

      {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 bg-slate-50/60 px-6 py-3 dark:border-white/[0.06] dark:bg-white/[0.015]">
          <p className="text-xs font-light text-slate-500 dark:text-slate-400">
            Tenant Operator bindings govern capability routing, USSD channels, and line subscriptions.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="h-8 shrink-0 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
          >
            Close
          </button>
        </div>

        {/* Sub-modals */}
        {configuringOperator && (
          <ConfigureCapabilitySubModal
            tenant={tenant}
            tenantOperator={configuringOperator}
            onClose={() => setConfiguringOperator(null)}
          />
        )}

        {showAssignModal && (
          <AssignOperatorSubModal
            tenant={tenant}
            assignedOperatorIds={assignedOperatorIds}
            onClose={() => setShowAssignModal(false)}
            onSuccess={() => refetch()}
          />
        )}
    </ModalShell>
  );
}