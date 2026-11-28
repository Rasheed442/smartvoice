"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Building2,
  Check,
  ChevronDown,
  Download,
  Eye,
  History,
  KeyRound,
  Loader2,
  Phone,
  PhoneCall,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Trash2,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";

import { useTenants } from "@/hooks/use-tenants";
import {
  useAddSubscriberMsisdn,
  useCaptureSubscriberConsent,
  useChangePrimaryMsisdn,
  useDeactivateMsisdn,
  useDeactivateSubscriber,
  useReactivateSubscriber,
  useRegisterSubscriber,
  useRequestOtp,
  useSubscriberConsents,
  useSubscriberDetails,
  useSubscriberMsisdns,
  useSubscribers,
  useSubscriberStatusHistory,
  useSuspendSubscriber,
  useTenantOperators,
  useUpdateSubscriberDetails,
  useUpdateSubscriberProfile,
  useVerifyOtp,
} from "@/hooks/use-subscribers";
import { MusicLoader } from "@/components/MusicLoader";
import { useToast } from "@/components/toast";
import type {
  OtpChallengeData,
  SubscriberConsent,
  SubscriberItem,
  SubscriberMSISDN,
  SubscriberStatusHistory,
  TenantOperator,
} from "@/types/subscriber";

/* ────────────────────────────── Styles & Constants ────────────────────────────── */

const PAGE_SIZE = 8;
const mono = "font-mono";
const card =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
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
const btnTeal =
  "inline-flex h-9 items-center gap-1.5 rounded-lg bg-teal-600 px-4 text-xs font-medium text-white shadow-sm transition-all hover:bg-teal-500 active:scale-[0.98] disabled:opacity-50 " +
  "dark:bg-teal-500 dark:hover:bg-teal-400";
const errorNote =
  "rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400";
const labelCls = "mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300";

type Option = { value: string; label: string };

const LANGUAGE_OPTIONS: Option[] = [
  { value: "en", label: "English (en)" },
  { value: "pcm", label: "Nigerian Pidgin (pcm)" },
  { value: "yo", label: "Yorùbá (yo)" },
  { value: "ha", label: "Hausa (ha)" },
  { value: "ig", label: "Igbo (ig)" },
];
const REGISTER_CHANNEL_OPTIONS: Option[] = [
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "USSD", label: "USSD" },
  { value: "SMS", label: "SMS" },
  { value: "VOICE", label: "Voice" },
];
const PROFILE_CHANNEL_OPTIONS: Option[] = [
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "USSD", label: "USSD (*410#)" },
  { value: "SMS", label: "SMS Handoff" },
  { value: "VOICE", label: "Interactive Voice" },
];
const CONSENT_PURPOSE_OPTIONS: Option[] = [
  { value: "AI_PROCESSING", label: "AI Processing (BR-002)" },
  { value: "VOICE_RECORDING", label: "Voice Recording" },
];
const CONSENT_STATUS_OPTIONS: Option[] = [
  { value: "GRANTED", label: "GRANTED" },
  { value: "REVOKED", label: "REVOKED" },
];
const CONSENT_CHANNEL_OPTIONS: Option[] = [
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "USSD", label: "USSD" },
  { value: "SMS", label: "SMS" },
  { value: "PORTAL", label: "Admin Portal" },
];
const STATUS_FILTER_OPTIONS: Option[] = [
  { value: "ALL", label: "All Statuses" },
  { value: "ACTIVE", label: "Active" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "INACTIVE", label: "Inactive" },
];
const ONBOARDING_FILTER_OPTIONS: Option[] = [
  { value: "ALL", label: "All Onboarding" },
  { value: "COMPLETED", label: "Completed" },
  { value: "PENDING", label: "Pending Verification" },
];

const emptySubscribe = () => () => { };

/* ────────────────────────────── Dropdown (lucide icons) ────────────────────────────── */

function Select({
  id,
  value,
  onChange,
  options,
  ariaLabel,
  placeholder = "Select…",
  disabled = false,
  className = "",
  variant = "field",
  leftIcon,
  align = "left",
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  ariaLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  variant?: "field" | "inline";
  leftIcon?: ReactNode;
  align?: "left" | "right";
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

  const triggerCls =
    variant === "inline"
      ? "flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:bg-white/[0.06]"
      : `${control} flex w-full cursor-pointer items-center justify-between gap-2 px-3 text-left text-xs disabled:opacity-60`;

  return (
    <div ref={rootRef} className={`relative ${className}`} onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className={triggerCls}
      >
        {leftIcon}
        <span className={`truncate ${selected ? "" : "text-slate-400 dark:text-slate-500"}`}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""} ${variant === "field" ? "ml-auto" : ""
            }`}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className={`sv-pop absolute top-full z-30 mt-1.5 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.3)] dark:border-white/[0.08] dark:bg-[#060A17] ${align === "right" ? "right-0" : "left-0"
            } ${variant === "inline" ? "w-max min-w-[220px] max-w-[320px]" : "w-full"}`}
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
  padded = true,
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
  closeRef.current = onClose;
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
          className={`sv-pop relative w-full ${size} rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#060A17] dark:shadow-[0_20px_50px_rgba(0,0,0,0.8)] ${padded ? "p-6" : ""
            } ${className}`}
        >
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}

const closeBtn =
  "flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200";

/* ────────────────────────────── Status Pills ────────────────────────────── */

function StatusPill({ status }: { status: string }) {
  const normalized = (status || "").toUpperCase();
  if (normalized === "ACTIVE") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-light text-teal-700 ring-1 ring-inset ring-teal-600/15 dark:bg-teal-500/10 dark:text-teal-300 dark:ring-teal-400/20">
        <span className="h-1.5 w-1.5 rounded-full bg-teal-400 shadow-[0_0_6px_rgba(45,212,191,0.9)]" />
        Active
      </span>
    );
  }
  if (normalized === "SUSPENDED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-light text-amber-700 ring-1 ring-inset ring-amber-600/15 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]" />
        Suspended
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-light text-slate-500 ring-1 ring-inset ring-slate-600/15 dark:bg-white/[0.05] dark:text-slate-400 dark:ring-white/[0.08]">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      {normalized || "Inactive"}
    </span>
  );
}

function OnboardingPill({ status }: { status: string }) {
  const normalized = (status || "").toUpperCase();
  if (normalized === "COMPLETED" || normalized === "VERIFIED") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-light text-teal-600 dark:text-teal-400">
        <ShieldCheck className="h-3.5 w-3.5" />
        Completed
      </span>
    );
  }
  if (normalized.includes("PENDING")) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-light text-amber-600 dark:text-amber-400">
        <AlertCircle className="h-3.5 w-3.5" />
        Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-light text-slate-500 dark:text-slate-400">
      {status || "Unknown"}
    </span>
  );
}

/* ────────────────────────────── Register Subscriber Modal ────────────────────────────── */

interface RegisterModalProps {
  tenantId: string;
  operators: TenantOperator[];
  onClose: () => void;
  onSuccess: () => void;
}

function RegisterSubscriberModal({ tenantId, operators, onClose, onSuccess }: RegisterModalProps) {
  const { toast } = useToast();
  const registerMutation = useRegisterSubscriber();

  const [tenantOperatorId, setTenantOperatorId] = useState(operators[0]?.id || "");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [msisdn, setMsisdn] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState("en");
  const [preferredChannel, setPreferredChannel] = useState("WHATSAPP");
  const [formError, setFormError] = useState<string | null>(null);

  const operatorOptions = useMemo<Option[]>(
    () => operators.map((op) => ({ value: op.id, label: `${op.operatorName} (${op.operatorCode}) - ${op.countryCode}` })),
    [operators]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantOperatorId) {
      setFormError("Please select a tenant operator line.");
      return;
    }
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !msisdn.trim()) {
      setFormError("Please fill in all required fields.");
      return;
    }

    setFormError(null);
    try {
      await registerMutation.mutateAsync({
        tenantId,
        payload: {
          tenantOperatorId,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          msisdn: msisdn.trim(),
          preferredLanguage,
          preferredChannel,
        },
      });

      toast({
        variant: "success",
        title: "Subscriber Registered",
        description: `${firstName} ${lastName} has been enrolled successfully.`,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to register subscriber.";
      setFormError(msg);
      toast({
        variant: "error",
        title: "Registration Failed",
        description: msg,
      });
    }
  };

  return (
    <ModalShell labelledBy="register-subscriber-title" size="max-w-lg" onClose={onClose}>
      <div className="flex items-start justify-between border-b border-slate-100 pb-4 dark:border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            <UserPlus className="h-5 w-5" />
          </span>
          <div>
            <h3 id="register-subscriber-title" className="text-base font-light text-slate-900 dark:text-white">
              Register Subscriber
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enroll a new subscriber and associate primary MSISDN line
            </p>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {formError && (
          <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <div>
          <label htmlFor="reg-operator" className={labelCls}>
            Tenant Operator *
          </label>
          <Select
            id="reg-operator"
            value={tenantOperatorId}
            onChange={setTenantOperatorId}
            options={operatorOptions}
            placeholder="Select Operator"
            disabled={registerMutation.isPending}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="reg-first" className={labelCls}>
              First Name *
            </label>
            <input
              id="reg-first"
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g. Ade"
              required
              className={`${control} w-full px-3 text-xs`}
            />
          </div>
          <div>
            <label htmlFor="reg-last" className={labelCls}>
              Last Name *
            </label>
            <input
              id="reg-last"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="e.g. Adeleke"
              required
              className={`${control} w-full px-3 text-xs`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-email" className={labelCls}>
            Email Address *
          </label>
          <input
            id="reg-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="e.g. ade.adeleke@example.com"
            required
            className={`${control} w-full px-3 text-xs`}
          />
        </div>

        <div>
          <label htmlFor="reg-msisdn" className={labelCls}>
            MSISDN Phone Number *
          </label>
          <input
            id="reg-msisdn"
            type="text"
            value={msisdn}
            onChange={(e) => setMsisdn(e.target.value)}
            placeholder="e.g. +2348031234567"
            required
            className={`${control} w-full px-3 text-xs ${mono}`}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="reg-language" className={labelCls}>
              Preferred Language
            </label>
            <Select id="reg-language" value={preferredLanguage} onChange={setPreferredLanguage} options={LANGUAGE_OPTIONS} />
          </div>
          <div>
            <label htmlFor="reg-channel" className={labelCls}>
              Preferred Channel
            </label>
            <Select id="reg-channel" value={preferredChannel} onChange={setPreferredChannel} options={REGISTER_CHANNEL_OPTIONS} />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2 pt-3">
          <button type="button" onClick={onClose} disabled={registerMutation.isPending} className={btnCancel}>
            Cancel
          </button>
          <button type="submit" disabled={registerMutation.isPending} className={btnPrimary}>
            {registerMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {registerMutation.isPending ? "Registering…" : "Register Subscriber"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ────────────────────────────── Reason Prompt Modal (Status Actions) ────────────────────────────── */

interface StatusChangeModalProps {
  action: "suspend" | "reactivate" | "deactivate";
  subscriberName: string;
  onConfirm: (reason: string) => Promise<void>;
  onClose: () => void;
}

function StatusChangeModal({ action, subscriberName, onConfirm, onClose }: StatusChangeModalProps) {
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const titles = {
    suspend: "Suspend Subscriber",
    reactivate: "Reactivate Subscriber",
    deactivate: "Deactivate Subscriber",
  };

  const actionColors = {
    suspend: "bg-amber-600 hover:bg-amber-500 text-white",
    reactivate: "bg-teal-600 hover:bg-teal-500 text-white",
    deactivate: "bg-rose-600 hover:bg-rose-500 text-white",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Please provide a reason for this audit change.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await onConfirm(reason.trim());
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalShell labelledBy="status-change-title" z="z-[60]" onClose={onClose}>
      <h3 id="status-change-title" className="text-base font-light text-slate-900 dark:text-white">
        {titles[action]}
      </h3>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Target: <span className="font-medium text-slate-700 dark:text-slate-200">{subscriberName}</span>
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        {error && <p className={errorNote}>{error}</p>}

        <div>
          <label htmlFor="status-reason" className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Audit Reason *
          </label>
          <textarea
            id="status-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Line suspended due to customer SIM swap request"
            rows={3}
            required
            className="w-full rounded-lg border border-slate-200 bg-slate-50/80 p-2.5 text-xs text-slate-800 outline-none transition hover:border-slate-300 focus:border-indigo-400 focus:bg-white dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-indigo-500"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={loading} className={btnCancel}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-medium shadow-sm transition-all active:scale-[0.98] disabled:opacity-50 ${actionColors[action]}`}
          >
            {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Confirm {titles[action]}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ────────────────────────────── OTP Verification Modal ────────────────────────────── */

interface OtpModalProps {
  challenge: OtpChallengeData;
  subscriberId: string;
  tenantId: string;
  onClose: () => void;
  onSuccess: () => void;
}

function OtpVerificationModal({ challenge, subscriberId, tenantId, onClose, onSuccess }: OtpModalProps) {
  const { toast } = useToast();
  const verifyOtpMutation = useVerifyOtp();
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) {
      setError("Please enter the OTP verification code.");
      return;
    }
    setError(null);
    try {
      await verifyOtpMutation.mutateAsync({
        tenantId,
        subscriberId,
        payload: {
          challengeId: challenge.challengeId,
          otp: otp.trim(),
        },
      });

      toast({
        variant: "success",
        title: "Line Verified",
        description: `MSISDN verification completed successfully for ${challenge.destination}.`,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "OTP Verification failed.";
      setError(msg);
      toast({
        variant: "error",
        title: "Verification Failed",
        description: msg,
      });
    }
  };

  return (
    <ModalShell labelledBy="otp-title" z="z-[70]" onClose={onClose}>
      <div className="flex items-center gap-3 border-b border-slate-100 pb-3 dark:border-white/[0.06]">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300">
          <KeyRound className="h-5 w-5" />
        </span>
        <div>
          <h3 id="otp-title" className="text-base font-light text-slate-900 dark:text-white">
            Verify MSISDN OTP
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Code dispatched to <span className={mono}>{challenge.destination}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleVerify} className="mt-4 space-y-4">
        {error && <p className={errorNote}>{error}</p>}

        <div>
          <label htmlFor="otp-code" className={labelCls}>
            6-Digit OTP Code *
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="e.g. 123456"
            maxLength={8}
            required
            className={`${control} w-full text-center tracking-widest text-lg font-mono`}
          />
          <p className="mt-1 text-[11px] text-slate-400">
            Challenge ID: <span className={mono}>{challenge.challengeId.slice(0, 8)}…</span>
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={verifyOtpMutation.isPending} className={btnCancel}>
            Cancel
          </button>
          <button type="submit" disabled={verifyOtpMutation.isPending} className={btnTeal}>
            {verifyOtpMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Verify OTP
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ────────────────────────────── Add MSISDN Modal ────────────────────────────── */

interface AddMsisdnModalProps {
  tenantId: string;
  subscriberId: string;
  operators: TenantOperator[];
  onClose: () => void;
}

function AddMsisdnModal({ tenantId, subscriberId, operators, onClose }: AddMsisdnModalProps) {
  const { toast } = useToast();
  const addMsisdnMutation = useAddSubscriberMsisdn();
  const [tenantOperatorId, setTenantOperatorId] = useState(operators[0]?.id || "");
  const [msisdn, setMsisdn] = useState("");
  const [error, setError] = useState<string | null>(null);

  const operatorOptions = useMemo<Option[]>(
    () => operators.map((op) => ({ value: op.id, label: `${op.operatorName} (${op.operatorCode})` })),
    [operators]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantOperatorId || !msisdn.trim()) {
      setError("Please select an operator and enter an MSISDN.");
      return;
    }
    setError(null);
    try {
      await addMsisdnMutation.mutateAsync({
        tenantId,
        subscriberId,
        payload: {
          tenantOperatorId,
          msisdn: msisdn.trim(),
        },
      });
      toast({
        variant: "success",
        title: "Line Added",
        description: `MSISDN ${msisdn.trim()} attached successfully.`,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to add MSISDN.");
    }
  };

  return (
    <ModalShell labelledBy="add-msisdn-title" z="z-[60]" onClose={onClose}>
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/[0.06]">
        <h3 id="add-msisdn-title" className="text-base font-light text-slate-900 dark:text-white">
          Add Secondary Line (MSISDN)
        </h3>
        <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        {error && <p className={errorNote}>{error}</p>}

        <div>
          <label htmlFor="msisdn-operator" className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Operator Line *
          </label>
          <Select
            id="msisdn-operator"
            value={tenantOperatorId}
            onChange={setTenantOperatorId}
            options={operatorOptions}
            placeholder="Select Operator"
            disabled={addMsisdnMutation.isPending}
          />
        </div>

        <div>
          <label htmlFor="msisdn-number" className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
            Phone Number (MSISDN) *
          </label>
          <input
            id="msisdn-number"
            type="text"
            value={msisdn}
            onChange={(e) => setMsisdn(e.target.value)}
            placeholder="e.g. +2348099887766"
            required
            className={`${control} w-full px-3 text-xs ${mono}`}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={addMsisdnMutation.isPending} className={btnCancel}>
            Cancel
          </button>
          <button type="submit" disabled={addMsisdnMutation.isPending} className={btnPrimary}>
            {addMsisdnMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Add Line
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ────────────────────────────── Capture Consent Modal ────────────────────────────── */

interface CaptureConsentModalProps {
  tenantId: string;
  subscriberId: string;
  onClose: () => void;
}

function CaptureConsentModal({ tenantId, subscriberId, onClose }: CaptureConsentModalProps) {
  const { toast } = useToast();
  const consentMutation = useCaptureSubscriberConsent();
  const [purpose, setPurpose] = useState<"AI_PROCESSING" | "VOICE_RECORDING">("AI_PROCESSING");
  const [consentStatus, setConsentStatus] = useState<"GRANTED" | "REVOKED">("GRANTED");
  const [captureChannel, setCaptureChannel] = useState("WHATSAPP");
  const [policyVersion, setPolicyVersion] = useState("v1.0");
  const [promptCode, setPromptCode] = useState("CONSENT_AI_SYNTH_PROMPT_V1");
  const [responseVal, setResponseVal] = useState("1");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await consentMutation.mutateAsync({
        tenantId,
        subscriberId,
        payload: {
          purpose,
          consentStatus,
          captureChannel,
          policyVersion,
          evidence: {
            promptCode,
            subscriberResponse: responseVal,
            timestamp: new Date().toISOString(),
          },
        },
      });

      toast({
        variant: "success",
        title: "Consent Recorded",
        description: `${purpose} consent state has been updated to ${consentStatus}.`,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to record consent.");
    }
  };

  const lbl = "mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300";

  return (
    <ModalShell labelledBy="consent-title" z="z-[60]" onClose={onClose}>
      <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-white/[0.06]">
        <h3 id="consent-title" className="text-base font-light text-slate-900 dark:text-white">
          Record Compliance Consent
        </h3>
        <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}>
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        {error && <p className={errorNote}>{error}</p>}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="consent-purpose" className={lbl}>
              Purpose
            </label>
            <Select
              id="consent-purpose"
              value={purpose}
              onChange={(v) => setPurpose(v as "AI_PROCESSING" | "VOICE_RECORDING")}
              options={CONSENT_PURPOSE_OPTIONS}
            />
          </div>
          <div>
            <label htmlFor="consent-status" className={lbl}>
              Consent Status
            </label>
            <Select
              id="consent-status"
              value={consentStatus}
              onChange={(v) => setConsentStatus(v as "GRANTED" | "REVOKED")}
              options={CONSENT_STATUS_OPTIONS}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="consent-channel" className={lbl}>
              Channel
            </label>
            <Select id="consent-channel" value={captureChannel} onChange={setCaptureChannel} options={CONSENT_CHANNEL_OPTIONS} />
          </div>
          <div>
            <label htmlFor="consent-policy" className={lbl}>
              Policy Version
            </label>
            <input
              id="consent-policy"
              type="text"
              value={policyVersion}
              onChange={(e) => setPolicyVersion(e.target.value)}
              className={`${control} w-full px-3 text-xs`}
            />
          </div>
        </div>

        <div>
          <label htmlFor="consent-prompt" className={lbl}>
            Evidence Prompt Code
          </label>
          <input
            id="consent-prompt"
            type="text"
            value={promptCode}
            onChange={(e) => setPromptCode(e.target.value)}
            className={`${control} w-full px-3 text-xs ${mono}`}
          />
        </div>

        <div>
          <label htmlFor="consent-response" className={lbl}>
            Subscriber Response Key
          </label>
          <input
            id="consent-response"
            type="text"
            value={responseVal}
            onChange={(e) => setResponseVal(e.target.value)}
            className={`${control} w-full px-3 text-xs`}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={consentMutation.isPending} className={btnCancel}>
            Cancel
          </button>
          <button type="submit" disabled={consentMutation.isPending} className={btnTeal}>
            {consentMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Capture Consent
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ────────────────────────────── Subscriber Management Drawer / Modal ────────────────────────────── */

interface SubscriberDetailDrawerProps {
  subscriber: SubscriberItem;
  tenantId: string;
  operators: TenantOperator[];
  onClose: () => void;
}

type TabKey = "overview" | "lines" | "consents" | "history";

function SubscriberDetailDrawer({ subscriber, tenantId, operators, onClose }: SubscriberDetailDrawerProps) {
  const { toast } = useToast();
  const [tab, setTab] = useState<TabKey>("overview");

  // Live queries
  const { data: detailsData } = useSubscriberDetails(tenantId, subscriber.id);
  const { data: msisdns = [], isLoading: msisdnsLoading } = useSubscriberMsisdns(tenantId, subscriber.id);
  const { data: consents = [], isLoading: consentsLoading } = useSubscriberConsents(tenantId, subscriber.id);
  const { data: history = [], isLoading: historyLoading } = useSubscriberStatusHistory(tenantId, subscriber.id);

  // Mutations
  const updateDetailsMutation = useUpdateSubscriberDetails();
  const updateProfileMutation = useUpdateSubscriberProfile();
  const suspendMutation = useSuspendSubscriber();
  const reactivateMutation = useReactivateSubscriber();
  const deactivateMutation = useDeactivateSubscriber();
  const changePrimaryMutation = useChangePrimaryMsisdn();
  const deactivateMsisdnMutation = useDeactivateMsisdn();
  const requestOtpMutation = useRequestOtp();

  // Sub-modal states
  const [statusAction, setStatusAction] = useState<"suspend" | "reactivate" | "deactivate" | null>(null);
  const [otpChallenge, setOtpChallenge] = useState<OtpChallengeData | null>(null);
  const [showAddMsisdn, setShowAddMsisdn] = useState(false);
  const [showCaptureConsent, setShowCaptureConsent] = useState(false);

  // Editable forms
  const [editingDetails, setEditingDetails] = useState(false);
  const [firstName, setFirstName] = useState(subscriber.firstName);
  const [lastName, setLastName] = useState(subscriber.lastName);
  const [email, setEmail] = useState(subscriber.email);

  const savedLanguage = detailsData?.profile?.preferredLanguage;
  const savedChannel = detailsData?.profile?.preferredChannel;
  const [preferredLanguage, setPreferredLanguage] = useState(savedLanguage || "en");
  const [preferredChannel, setPreferredChannel] = useState(savedChannel || "WHATSAPP");

  // The profile loads after the drawer opens, so pick up the saved values once they arrive.
  useEffect(() => {
    if (savedLanguage) setPreferredLanguage(savedLanguage);
  }, [savedLanguage]);
  useEffect(() => {
    if (savedChannel) setPreferredChannel(savedChannel);
  }, [savedChannel]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateDetailsMutation.mutateAsync({
        tenantId,
        subscriberId: subscriber.id,
        payload: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
        },
      });
      toast({
        variant: "success",
        title: "Details Updated",
        description: "Subscriber identity details have been saved.",
      });
      setEditingDetails(false);
    } catch (err: unknown) {
      toast({
        variant: "error",
        title: "Update Failed",
        description: err instanceof Error ? err.message : "Failed to update subscriber details.",
      });
    }
  };

  const handleSaveProfile = async () => {
    try {
      await updateProfileMutation.mutateAsync({
        tenantId,
        subscriberId: subscriber.id,
        payload: {
          preferredLanguage,
          preferredChannel,
        },
      });
      toast({
        variant: "success",
        title: "Profile Saved",
        description: "Communication channels and language preferences saved.",
      });
    } catch (err: unknown) {
      toast({
        variant: "error",
        title: "Profile Update Failed",
        description: err instanceof Error ? err.message : "Failed to update profile.",
      });
    }
  };

  const handleStatusConfirm = async (reason: string) => {
    if (statusAction === "suspend") {
      await suspendMutation.mutateAsync({
        tenantId,
        subscriberId: subscriber.id,
        payload: { reason },
      });
      toast({
        variant: "warning",
        title: "Subscriber Suspended",
        description: `${subscriber.firstName} ${subscriber.lastName} is now suspended.`,
      });
    } else if (statusAction === "reactivate") {
      await reactivateMutation.mutateAsync({
        tenantId,
        subscriberId: subscriber.id,
        payload: { reason },
      });
      toast({
        variant: "success",
        title: "Subscriber Reactivated",
        description: `${subscriber.firstName} ${subscriber.lastName} has been reactivated.`,
      });
    } else if (statusAction === "deactivate") {
      await deactivateMutation.mutateAsync({
        tenantId,
        subscriberId: subscriber.id,
        payload: { reason },
      });
      toast({
        variant: "error",
        title: "Subscriber Deactivated",
        description: `${subscriber.firstName} ${subscriber.lastName} has been deactivated.`,
      });
    }
  };

  const handleRequestOtp = async (msisdnItem: SubscriberMSISDN) => {
    try {
      const challenge = await requestOtpMutation.mutateAsync({
        tenantId,
        subscriberId: subscriber.id,
        payload: { msisdnId: msisdnItem.id },
      });
      setOtpChallenge(challenge);
      toast({
        variant: "info",
        title: "OTP Dispatched",
        description: `Verification challenge created for ${msisdnItem.msisdn}.`,
      });
    } catch (err: unknown) {
      toast({
        variant: "error",
        title: "OTP Request Failed",
        description: err instanceof Error ? err.message : "Could not request OTP.",
      });
    }
  };

  const handleChangePrimary = async (msisdnId: string) => {
    try {
      await changePrimaryMutation.mutateAsync({
        tenantId,
        subscriberId: subscriber.id,
        msisdnId,
      });
      toast({
        variant: "success",
        title: "Primary Line Updated",
        description: "The line has been designated as the primary MSISDN.",
      });
    } catch (err: unknown) {
      toast({
        variant: "error",
        title: "Action Failed",
        description: err instanceof Error ? err.message : "Could not update primary line.",
      });
    }
  };

  const handleDeactivateMsisdn = async (msisdnId: string, number: string) => {
    if (!confirm(`Are you sure you want to deactivate line ${number}?`)) return;
    try {
      await deactivateMsisdnMutation.mutateAsync({
        tenantId,
        subscriberId: subscriber.id,
        msisdnId,
      });
      toast({
        variant: "warning",
        title: "MSISDN Deactivated",
        description: `Line ${number} has been deactivated.`,
      });
    } catch (err: unknown) {
      toast({
        variant: "error",
        title: "Action Failed",
        description: err instanceof Error ? err.message : "Could not deactivate MSISDN.",
      });
    }
  };

  const tabs: { id: TabKey; label: string; icon: typeof Users }[] = [
    { id: "overview", label: "Profile & Identity", icon: Users },
    { id: "lines", label: `MSISDN Lines (${msisdns.length})`, icon: PhoneCall },
    { id: "consents", label: `Consents (${consents.length})`, icon: ShieldCheck },
    { id: "history", label: "Status History", icon: History },
  ];

  return (
    <ModalShell
      labelledBy="subscriber-drawer-title"
      size="max-w-4xl"
      padded={false}
      className="flex h-[90vh] flex-col overflow-hidden"
      onClose={onClose}
    >
      {/* Drawer Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4 dark:border-white/[0.06]">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Smartphone className="h-5 w-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 id="subscriber-drawer-title" className="text-base font-light text-slate-900 dark:text-white">
                {subscriber.firstName} {subscriber.lastName}
              </h3>
              <StatusPill status={subscriber.status} />
            </div>
            <p className={`text-xs text-slate-500 dark:text-slate-400 ${mono}`}>
              Ref: {subscriber.subscriberReference}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {subscriber.status === "ACTIVE" ? (
            <button
              type="button"
              onClick={() => setStatusAction("suspend")}
              className="h-8 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-medium text-amber-700 transition-colors hover:bg-amber-100 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-400 dark:hover:bg-amber-950/40"
            >
              Suspend Line
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setStatusAction("reactivate")}
              className="h-8 rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-medium text-teal-700 transition-colors hover:bg-teal-100 dark:border-teal-900/40 dark:bg-teal-950/20 dark:text-teal-400 dark:hover:bg-teal-950/40"
            >
              Reactivate Line
            </button>
          )}
          <button
            type="button"
            onClick={() => setStatusAction("deactivate")}
            className="h-8 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400 dark:hover:bg-rose-950/40"
          >
            Deactivate
          </button>
          <button type="button" onClick={onClose} aria-label="Close" className={closeBtn}>
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div role="tablist" aria-label="Subscriber sections" className="flex overflow-x-auto border-b border-slate-100 px-6 dark:border-white/[0.06]">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-xs font-medium transition-colors ${tab === id
              ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
              : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Drawer Body */}
      <div className="flex-1 overflow-y-auto p-6 text-xs">
        <div key={tab} className="sv-fade">
          {tab === "overview" && (
            <div className="space-y-6">
              {/* Identity Form */}
              <div className="rounded-xl border border-slate-200/80 p-4 dark:border-white/[0.06] dark:bg-white/[0.01]">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">Subscriber Identity</h4>
                  {!editingDetails ? (
                    <button
                      type="button"
                      onClick={() => setEditingDetails(true)}
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.04]"
                    >
                      Edit Info
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingDetails(false)}
                      className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-400 transition-colors hover:bg-slate-50 dark:border-white/[0.08] dark:hover:bg-white/[0.04]"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                {editingDetails ? (
                  <form onSubmit={handleSaveDetails} className="mt-4 space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="edit-first" className="mb-1 block text-slate-400">First Name</label>
                        <input
                          id="edit-first"
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          className={`${control} w-full px-3 text-xs`}
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="edit-last" className="mb-1 block text-slate-400">Last Name</label>
                        <input
                          id="edit-last"
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          className={`${control} w-full px-3 text-xs`}
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="edit-email" className="mb-1 block text-slate-400">Email Address</label>
                      <input
                        id="edit-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`${control} w-full px-3 text-xs`}
                        required
                      />
                    </div>
                    <div className="flex justify-end pt-2">
                      <button
                        type="submit"
                        disabled={updateDetailsMutation.isPending}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white shadow-sm transition-all hover:bg-indigo-500 active:scale-[0.98] disabled:opacity-50 dark:bg-indigo-500"
                      >
                        {updateDetailsMutation.isPending && <Loader2 className="h-3 w-3 animate-spin" />}
                        Save Changes
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-slate-400">Full Name</span>
                      <p className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">
                        {subscriber.firstName} {subscriber.lastName}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">Email Address</span>
                      <p className="mt-0.5 font-medium text-slate-800 dark:text-slate-200">{subscriber.email}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Onboarding Status</span>
                      <div className="mt-1">
                        <OnboardingPill status={subscriber.onboardingStatus} />
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-400">Enrolled On</span>
                      <p className="mt-0.5 text-slate-600 dark:text-slate-400" suppressHydrationWarning>
                        {new Date(subscriber.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Profile & Communication Preferences */}
              <div className="rounded-xl border border-slate-200/80 p-4 dark:border-white/[0.06] dark:bg-white/[0.01]">
                <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Profile & Experience Preferences
                </h4>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Configure default interaction channels and voice/synthesis language
                </p>

                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pref-language" className="mb-1 block text-slate-400">Preferred Language</label>
                    <Select id="pref-language" value={preferredLanguage} onChange={setPreferredLanguage} options={LANGUAGE_OPTIONS} />
                  </div>
                  <div>
                    <label htmlFor="pref-channel" className="mb-1 block text-slate-400">Preferred Channel</label>
                    <Select id="pref-channel" value={preferredChannel} onChange={setPreferredChannel} options={PROFILE_CHANNEL_OPTIONS} />
                  </div>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={handleSaveProfile}
                    disabled={updateProfileMutation.isPending}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition-all hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
                  >
                    {updateProfileMutation.isPending && <Loader2 className="h-3 w-3 animate-spin" />}
                    Save Profile Preferences
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === "lines" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    MSISDN Line Associations
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Manage multiple telephone lines, primary routing line, and OTP verification.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddMsisdn(true)}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-medium text-white shadow-sm transition-all hover:bg-indigo-500 active:scale-[0.98] dark:bg-indigo-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add MSISDN
                </button>
              </div>

              {msisdnsLoading ? (
                <div className="flex h-32 items-center justify-center text-slate-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : msisdns.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400 dark:border-white/[0.08]">
                  <Phone className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                  <p className="mt-2 font-medium">No MSISDNs attached</p>
                  <p className="text-[11px]">Click &ldquo;Add MSISDN&rdquo; to attach a line to this subscriber.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-white/[0.06] dark:border-white/[0.06]">
                  {msisdns.map((m: SubscriberMSISDN) => (
                    <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-white/[0.05] dark:text-indigo-400">
                          <Smartphone className="h-4 w-4" />
                        </span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-medium text-slate-900 dark:text-white ${mono}`}>
                              {m.msisdn}
                            </span>
                            {m.primaryNumber && (
                              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                                Primary
                              </span>
                            )}
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-white/[0.05] dark:text-slate-400">
                              {m.operatorCode}
                            </span>
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[11px]">
                            {m.verificationStatus === "VERIFIED" ? (
                              <span className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400">
                                <ShieldCheck className="h-3 w-3" />
                                Verified {m.verifiedAt ? `on ${new Date(m.verifiedAt).toLocaleDateString()}` : ""}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                                <AlertCircle className="h-3 w-3" />
                                Unverified Line
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {m.verificationStatus !== "VERIFIED" && (
                          <button
                            type="button"
                            onClick={() => handleRequestOtp(m)}
                            disabled={requestOtpMutation.isPending}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-medium text-amber-700 transition-colors hover:bg-amber-100 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300"
                          >
                            <KeyRound className="h-3 w-3" />
                            Request OTP
                          </button>
                        )}
                        {!m.primaryNumber && (
                          <button
                            type="button"
                            onClick={() => handleChangePrimary(m.id)}
                            disabled={changePrimaryMutation.isPending}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-600 transition-colors hover:bg-slate-50 dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.04]"
                          >
                            Set Primary
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeactivateMsisdn(m.id, m.msisdn)}
                          disabled={deactivateMsisdnMutation.isPending}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-500 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/30"
                          title="Deactivate Line"
                          aria-label={`Deactivate line ${m.msisdn}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "consents" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Consent Audit Trail (BR-002)
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Explicit consent capture records for voice recording and AI synthesis.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCaptureConsent(true)}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-teal-600 px-3 text-xs font-medium text-white shadow-sm transition-all hover:bg-teal-500 active:scale-[0.98] dark:bg-teal-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Capture Consent
                </button>
              </div>

              {consentsLoading ? (
                <div className="flex h-32 items-center justify-center text-slate-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : consents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400 dark:border-white/[0.08]">
                  <ShieldCheck className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                  <p className="mt-2 font-medium">No recorded consents</p>
                  <p className="text-[11px]">Capture consent evidence to comply with regulatory standards.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 dark:divide-white/[0.06] dark:border-white/[0.06]">
                  {consents.map((c: SubscriberConsent) => (
                    <div key={c.id} className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${c.consentStatus === "GRANTED"
                              ? "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
                              }`}
                          >
                            {c.consentStatus}
                          </span>
                          <span className="font-medium text-slate-800 dark:text-slate-200">{c.purpose}</span>
                        </div>
                        <span className="text-[11px] text-slate-400" suppressHydrationWarning>
                          {new Date(c.capturedAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>Channel: <strong className="text-slate-700 dark:text-slate-300">{c.captureChannel}</strong></span>
                        <span>Policy: <strong className="text-slate-700 dark:text-slate-300">{c.policyVersion}</strong></span>
                      </div>
                      {c.evidence && Object.keys(c.evidence).length > 0 && (
                        <div className="mt-2 rounded bg-slate-50 p-2 dark:bg-white/[0.02]">
                          <span className="text-[10px] uppercase text-slate-400">Evidence Record</span>
                          <pre className={`mt-0.5 overflow-x-auto text-[10px] text-slate-600 dark:text-slate-400 ${mono}`}>
                            {JSON.stringify(c.evidence, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "history" && (
            <div className="space-y-4">
              <div>
                <h4 className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  Status Transition Audit Trail
                </h4>
                <p className="text-[11px] text-slate-400">
                  Complete audit log of operational state changes and suspension reasons.
                </p>
              </div>

              {historyLoading ? (
                <div className="flex h-32 items-center justify-center text-slate-400">
                  <Loader2 className="h-5 w-5 animate-spin" />
                </div>
              ) : history.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-400 dark:border-white/[0.08]">
                  <History className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                  <p className="mt-2 font-medium">No state transitions recorded</p>
                </div>
              ) : (
                <div className="relative pl-6 before:absolute before:bottom-0 before:left-2 before:top-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                  {history.map((h: SubscriberStatusHistory) => (
                    <div key={h.id} className="relative mb-6 last:mb-0">
                      <span className="absolute -left-6 top-1 h-3 w-3 rounded-full border-2 border-white bg-indigo-500 dark:border-[#060A17]" />
                      <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.01]">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                            {h.previousStatus} &rarr; <strong className="text-indigo-600 dark:text-indigo-400">{h.newStatus}</strong>
                          </span>
                          <span className="text-[10px] text-slate-400" suppressHydrationWarning>
                            {new Date(h.changedAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300">
                          Reason: {h.reason || "No explicit reason logged"}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          Changed By: <span className={mono}>{h.changedBy || "system"}</span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Sub-modals inside Drawer */}
      {statusAction && (
        <StatusChangeModal
          action={statusAction}
          subscriberName={`${subscriber.firstName} ${subscriber.lastName}`}
          onConfirm={handleStatusConfirm}
          onClose={() => setStatusAction(null)}
        />
      )}

      {otpChallenge && (
        <OtpVerificationModal
          challenge={otpChallenge}
          subscriberId={subscriber.id}
          tenantId={tenantId}
          onClose={() => setOtpChallenge(null)}
          onSuccess={() => { }}
        />
      )}

      {showAddMsisdn && (
        <AddMsisdnModal
          tenantId={tenantId}
          subscriberId={subscriber.id}
          operators={operators}
          onClose={() => setShowAddMsisdn(false)}
        />
      )}

      {showCaptureConsent && (
        <CaptureConsentModal
          tenantId={tenantId}
          subscriberId={subscriber.id}
          onClose={() => setShowCaptureConsent(false)}
        />
      )}
    </ModalShell>
  );
}

/* ────────────────────────────── Main Page Component ────────────────────────────── */

export default function SubscribersPage() {
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  // Tenant state
  const { data: tenants = [] } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState("");

  const effectiveTenantId = selectedTenantId || tenants[0]?.id || "";
  const activeTenant = tenants.find((t) => t.id === effectiveTenantId) || tenants[0];

  const tenantOptions = useMemo<Option[]>(
    () => tenants.map((t) => ({ value: t.id, label: `${t.name} (${t.tenantCode})` })),
    [tenants]
  );

  // Subscribers & Operators live queries
  const {
    data: subscribers = [],
    isLoading: subscribersLoading,
    isFetching: subscribersFetching,
    refetch: refetchSubscribers,
  } = useSubscribers(effectiveTenantId);

  const { data: tenantOperators = [] } = useTenantOperators(effectiveTenantId);

  // Filters & State
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [onboardingFilter, setOnboardingFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  // Modals
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [managingSubscriber, setManagingSubscriber] = useState<SubscriberItem | null>(null);

  // Quick Action Modal states for table rows
  const [quickStatusSubscriber, setQuickStatusSubscriber] = useState<{
    subscriber: SubscriberItem;
    action: "suspend" | "reactivate" | "deactivate";
  } | null>(null);

  const { toast } = useToast();
  const suspendMutation = useSuspendSubscriber();
  const reactivateMutation = useReactivateSubscriber();
  const deactivateMutation = useDeactivateSubscriber();

  const handleQuickStatusConfirm = async (reason: string) => {
    if (!quickStatusSubscriber) return;
    const { subscriber, action } = quickStatusSubscriber;
    if (action === "suspend") {
      await suspendMutation.mutateAsync({
        tenantId: effectiveTenantId,
        subscriberId: subscriber.id,
        payload: { reason },
      });
      toast({
        variant: "warning",
        title: "Subscriber Suspended",
        description: `${subscriber.firstName} ${subscriber.lastName} is now suspended.`,
      });
    } else if (action === "reactivate") {
      await reactivateMutation.mutateAsync({
        tenantId: effectiveTenantId,
        subscriberId: subscriber.id,
        payload: { reason },
      });
      toast({
        variant: "success",
        title: "Subscriber Reactivated",
        description: `${subscriber.firstName} ${subscriber.lastName} has been reactivated.`,
      });
    } else if (action === "deactivate") {
      await deactivateMutation.mutateAsync({
        tenantId: effectiveTenantId,
        subscriberId: subscriber.id,
        payload: { reason },
      });
      toast({
        variant: "error",
        title: "Subscriber Deactivated",
        description: `${subscriber.firstName} ${subscriber.lastName} has been deactivated.`,
      });
    }
  };

  // Filtered subscribers
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return subscribers.filter((sub) => {
      if (statusFilter !== "ALL" && (sub.status || "").toUpperCase() !== statusFilter) return false;
      if (
        onboardingFilter !== "ALL" &&
        !(sub.onboardingStatus || "").toUpperCase().includes(onboardingFilter)
      ) {
        return false;
      }
      if (!q) return true;
      const fullName = `${sub.firstName || ""} ${sub.lastName || ""}`.toLowerCase();
      const email = (sub.email || "").toLowerCase();
      const ref = (sub.subscriberReference || "").toLowerCase();
      return fullName.includes(q) || email.includes(q) || ref.includes(q);
    });
  }, [subscribers, query, statusFilter, onboardingFilter]);

  const hasFilters = Boolean(query) || statusFilter !== "ALL" || onboardingFilter !== "ALL";

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("ALL");
    setOnboardingFilter("ALL");
    setPage(1);
  };

  // Pagination
  const total = filtered.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages);
  const startIdx = (current - 1) * PAGE_SIZE;
  const rows = filtered.slice(startIdx, startIdx + PAGE_SIZE);

  // Metrics
  const activeCount = useMemo(
    () => subscribers.filter((s) => (s.status || "").toUpperCase() === "ACTIVE").length,
    [subscribers]
  );
  const pendingCount = useMemo(
    () =>
      subscribers.filter((s) => {
        const ob = (s.onboardingStatus || "").toUpperCase();
        return ob.includes("PENDING");
      }).length,
    [subscribers]
  );
  const suspendedCount = useMemo(
    () =>
      subscribers.filter(
        (s) =>
          (s.status || "").toUpperCase() === "SUSPENDED" ||
          (s.status || "").toUpperCase() === "INACTIVE"
      ).length,
    [subscribers]
  );

  const th = "px-5 py-3 text-left text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400";

  // CSV export handler (exports what the filters currently show)
  const handleExportCSV = () => {
    if (filtered.length === 0) return;
    const headers = ["Reference", "First Name", "Last Name", "Email", "Status", "Onboarding", "Enrolled At"];
    const csvContent = [
      headers.join(","),
      ...filtered.map((s) =>
        [s.subscriberReference, s.firstName, s.lastName, s.email, s.status, s.onboardingStatus, s.createdAt]
          .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `subscribers_${activeTenant?.tenantCode || "export"}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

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
              Directory & Profiles
            </p>
            <h2 className="mt-2 text-[26px] font-light tracking-tight text-slate-900 dark:text-white">
              Subscriber <span className="text-indigo-600 dark:text-indigo-400">Directory</span>
            </h2>
            <p className="mt-1 text-[14px] font-light text-slate-500 dark:text-slate-400">
              Manage MSISDN customer lines, consent verification, and multi-channel profile routing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Tenant Selector */}
            {tenants.length > 0 && (
              <Select
                variant="inline"
                align="right"
                value={effectiveTenantId}
                onChange={(v) => {
                  setSelectedTenantId(v);
                  setPage(1);
                }}
                options={tenantOptions}
                ariaLabel="Select tenant"
                leftIcon={<Building2 className="h-4 w-4 shrink-0 text-slate-400" />}
              />
            )}

            <button
              type="button"
              onClick={() => refetchSubscribers()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
              title="Refresh directory"
              aria-label="Refresh directory"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-slate-400 ${subscribersFetching ? "animate-spin" : ""}`} />
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filtered.length === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              <Download className="h-3.5 w-3.5 text-slate-400" />
              Export Directory
            </button>

            <button
              type="button"
              onClick={() => setShowRegisterModal(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 text-xs font-medium text-white shadow-sm transition-all hover:bg-indigo-500 active:scale-[0.98] dark:bg-indigo-500 dark:hover:bg-indigo-400"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Register Subscriber
            </button>
          </div>
        </header>

        {/* Metric Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Subscribers</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400">
                <Users className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">
              {subscribersLoading ? "…" : subscribers.length}
            </p>
            <p className="mt-1 text-[11px] text-teal-500">Live tenant directory</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Lines</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10 text-teal-400">
                <ShieldCheck className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">
              {subscribersLoading ? "…" : activeCount}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">Provisioned & active</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Onboarding In-Progress</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
                <AlertCircle className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">
              {subscribersLoading ? "…" : pendingCount}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">Pending line OTP verification</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Suspended / Inactive</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400">
                <UserX className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">
              {subscribersLoading ? "…" : suspendedCount}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">Require administrative action</p>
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
                placeholder="Search by subscriber name, email, or reference code…"
                aria-label="Search subscribers"
                className={`${control} w-full pl-10 pr-3.5`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={statusFilter}
                onChange={(v) => {
                  setStatusFilter(v);
                  setPage(1);
                }}
                options={STATUS_FILTER_OPTIONS}
                ariaLabel="Filter by status"
                className="min-w-[150px]"
              />

              <Select
                value={onboardingFilter}
                onChange={(v) => {
                  setOnboardingFilter(v);
                  setPage(1);
                }}
                options={ONBOARDING_FILTER_OPTIONS}
                ariaLabel="Filter by onboarding"
                className="min-w-[190px]"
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
                  <th scope="col" className={th}>Subscriber Details</th>
                  <th scope="col" className={th}>Reference Code</th>
                  <th scope="col" className={th}>Status</th>
                  <th scope="col" className={th}>Onboarding</th>
                  <th scope="col" className={th}>Registered</th>
                  <th scope="col" className={`${th} text-right`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {subscribersLoading ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-slate-400">
                      <MusicLoader label="" />
                      <p className="mt-2">Loading subscribers directory…</p>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-slate-400">
                      <Users className="mx-auto h-8 w-8 text-slate-300 dark:text-slate-600" />
                      <p className="mt-2 font-medium">No subscribers found</p>
                      <p className="text-[11px]">
                        {hasFilters ? "Try clearing your search query or filters." : "Enroll your first subscriber above."}
                      </p>
                      {hasFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:bg-white/[0.06]"
                        >
                          Clear filters
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  rows.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => setManagingSubscriber(s)}
                      className="cursor-pointer transition-colors hover:bg-indigo-50/40 dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-white/[0.05] dark:text-indigo-400">
                            <Smartphone className="h-4 w-4" />
                          </span>
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">
                              {s.firstName} {s.lastName}
                            </p>
                            <p className="text-[11px] text-slate-400">{s.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <span className={`rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-white/[0.05] dark:text-slate-300 ${mono}`}>
                          {s.subscriberReference}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <StatusPill status={s.status} />
                      </td>

                      <td className="px-5 py-4">
                        <OnboardingPill status={s.onboardingStatus} />
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500 dark:text-slate-400" suppressHydrationWarning>
                        {new Date(s.createdAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </td>

                      <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setManagingSubscriber(s)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
                            title="Manage subscriber profile, MSISDNs, and consents"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Manage
                          </button>

                          {s.status === "ACTIVE" ? (
                            <button
                              type="button"
                              onClick={() => setQuickStatusSubscriber({ subscriber: s, action: "suspend" })}
                              className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] font-medium text-amber-700 transition-colors hover:bg-amber-100 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-400"
                              title="Suspend subscriber"
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setQuickStatusSubscriber({ subscriber: s, action: "reactivate" })}
                              className="rounded-lg border border-teal-200 bg-teal-50 px-2 py-1.5 text-[11px] font-medium text-teal-700 transition-colors hover:bg-teal-100 dark:border-teal-900/40 dark:bg-teal-950/20 dark:text-teal-400"
                              title="Reactivate subscriber"
                            >
                              Reactivate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Table Footer */}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3 dark:border-white/[0.06] dark:bg-white/[0.015]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing <span className="font-medium text-slate-700 dark:text-slate-200">{total > 0 ? startIdx + 1 : 0}</span> to{" "}
              <span className="font-medium text-slate-700 dark:text-slate-200">{Math.min(startIdx + rows.length, total)}</span> of{" "}
              <span className="font-medium text-slate-700 dark:text-slate-200">{total}</span> subscribers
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

      {/* Register Modal */}
      {showRegisterModal && isMounted && (
        <RegisterSubscriberModal
          tenantId={effectiveTenantId}
          operators={tenantOperators}
          onClose={() => setShowRegisterModal(false)}
          onSuccess={() => refetchSubscribers()}
        />
      )}

      {/* Drawer */}
      {managingSubscriber && isMounted && (
        <SubscriberDetailDrawer
          subscriber={managingSubscriber}
          tenantId={effectiveTenantId}
          operators={tenantOperators}
          onClose={() => setManagingSubscriber(null)}
        />
      )}

      {/* Quick Action Modal for table rows */}
      {quickStatusSubscriber && isMounted && (
        <StatusChangeModal
          action={quickStatusSubscriber.action}
          subscriberName={`${quickStatusSubscriber.subscriber.firstName} ${quickStatusSubscriber.subscriber.lastName}`}
          onConfirm={handleQuickStatusConfirm}
          onClose={() => setQuickStatusSubscriber(null)}
        />
      )}
    </div>
  );
}