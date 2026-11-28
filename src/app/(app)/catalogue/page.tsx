"use client";

import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Layers,
  Loader2,
  PackageOpen,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  X,
} from "lucide-react";

import { useTenants } from "@/hooks/use-tenants";
import { useTenantOperators } from "@/hooks/use-operators";
import {
  useAssignProductToOperator,
  useProductCapabilityRequirements,
  useProducts,
  useTenantAvailableProducts,
  useTenantOperatorAssignedProducts,
} from "@/hooks/use-products";
import { MusicLoader } from "@/components/MusicLoader";
import { useToast } from "@/components/toast";
import type { Product, TenantOperatorProduct } from "@/types/product";

/* ────────────────────────────── Constants & Helpers ────────────────────────────── */

type IconKey = "music" | "briefcase" | "cake" | "voicemail" | "headphones" | "chat" | "mic" | "gift" | "bolt";
type ViewScope = "ALL" | "ASSIGNED" | "AVAILABLE";

const PAGE_SIZE = 6;
const mono = "font-mono";
const emptySubscribe = () => () => { };

const CHANNELS = ["USSD", "WHATSAPP", "SMS", "VOICE"] as const;

const PRODUCT_VISUALS: Record<string, { icon: IconKey; from: string; to: string }> = {
  NAME_TUNE: { icon: "music", from: "#8B5CF6", to: "#5B4CE6" },
  SMART_BIZ: { icon: "briefcase", from: "#2A3142", to: "#0B0F1A" },
  BDAY_HYPE: { icon: "cake", from: "#D946EF", to: "#7C3AED" },
  VOICEMAIL_PLUS: { icon: "voicemail", from: "#5B6CF0", to: "#2563EB" },
  RING_STORY: { icon: "headphones", from: "#8B3FE0", to: "#5B21B6" },
  CHAT_LINE: { icon: "chat", from: "#A855F7", to: "#D946EF" },
  VOICE_CARDS: { icon: "gift", from: "#E879F9", to: "#8B5CF6" },
  PODCAST_DROP: { icon: "mic", from: "#6366F1", to: "#8B5CF6" },
  QUICK_REACH: { icon: "bolt", from: "#334A7A", to: "#0F1A33" },
};

function getProductVisual(productCode: string, category: string): { icon: IconKey; from: string; to: string } {
  const key = (productCode || "").toUpperCase();
  if (PRODUCT_VISUALS[key]) return PRODUCT_VISUALS[key];
  const cat = (category || "").toUpperCase();
  if (cat === "BUSINESS") return { icon: "briefcase", from: "#334155", to: "#0F172A" };
  if (cat === "SOCIAL") return { icon: "cake", from: "#D946EF", to: "#7C3AED" };
  return { icon: "music", from: "#8B5CF6", to: "#5B4CE6" };
}

function formatCategoryLabel(cat: string): string {
  if (!cat) return "General";
  return cat.charAt(0).toUpperCase() + cat.slice(1).toLowerCase().replace(/_/g, " ");
}

/* ────────────────────────────── Custom Dropdown (lucide-react) ────────────────────────────── */

type DropdownOption = { value: string; label: string };

function Dropdown({
  id,
  value,
  onChange,
  options,
  placeholder = "Select…",
  disabled = false,
  icon,
  triggerClassName = "h-10 w-full",
  ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  disabled?: boolean;
  icon?: ReactNode;
  triggerClassName?: string;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value);

  const openList = () => {
    if (disabled || options.length === 0) return;
    setActive(Math.max(options.findIndex((o) => o.value === value), 0));
    setOpen(true);
  };

  const choose = (o: DropdownOption) => {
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
        aria-label={ariaLabel}
        className={`${triggerClassName} flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/80 px-3 text-left text-xs font-medium text-slate-700 outline-none transition-colors hover:border-slate-300 focus:border-violet-500 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon && <span className="shrink-0">{icon}</span>}
          <span className={`truncate ${selected ? "" : "font-normal text-slate-400 dark:text-slate-500"}`}>
            {selected?.label ?? placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className="absolute left-0 top-full z-40 mt-1.5 max-h-64 min-w-full w-max max-w-xs overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.3)] dark:border-white/[0.08] dark:bg-[#060A17]"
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
                  ? "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                  : "text-slate-600 dark:text-slate-300")
              }
            >
              <span className="truncate">{o.label}</span>
              {o.value === value && <Check className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-300" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ────────────────────────────── Icons ────────────────────────────── */

const ICONS: Record<IconKey, ReactNode> = {
  music: <path d="M6 12V4.2l6-1.2v7.8M6 12a1.7 1.7 0 1 1-1.7-1.7c.6 0 1.2.3 1.7.8Zm6-1.2a1.7 1.7 0 1 1-1.7-1.7c.6 0 1.2.3 1.7.8Z" />,
  briefcase: (
    <>
      <rect x="2" y="5" width="12" height="8" rx="1.6" />
      <path d="M6 5V3.8c0-.4.4-.8.8-.8h2.4c.4 0 .8.4.8.8V5M2 8.5h12" />
    </>
  ),
  cake: (
    <>
      <path d="M3 13h10v-3.2c0-.6-.5-1-1-1H4c-.6 0-1 .4-1 1zM3 11.3c1 .8 1.7.8 2.7 0s1.7-.8 2.7 0 1.7.8 2.7 0 1.7-.8 2.7 0" />
      <path d="M8 8.8V6M8 4.2c.6-.5.6-1 0-1.6-.6.6-.6 1.1 0 1.6Z" />
    </>
  ),
  voicemail: (
    <>
      <circle cx="4.8" cy="8.5" r="2.3" />
      <circle cx="11.2" cy="8.5" r="2.3" />
      <path d="M4.8 10.8h6.4" />
    </>
  ),
  headphones: (
    <>
      <path d="M2.8 10V8a5.2 5.2 0 0 1 10.4 0v2" />
      <rect x="2" y="9.5" width="3" height="4" rx="1.2" />
      <rect x="11" y="9.5" width="3" height="4" rx="1.2" />
    </>
  ),
  chat: (
    <>
      <path d="M6.2 3C3.9 3 2 4.5 2 6.4c0 1 .5 1.9 1.4 2.5L3 10.6l1.9-1c.4.1.9.2 1.3.2 2.3 0 4.2-1.5 4.2-3.4S8.5 3 6.2 3Z" />
      <path d="M10.5 7c2 .2 3.5 1.5 3.5 3.1 0 .9-.5 1.7-1.3 2.2l.3 1.6-1.7-.9c-.4.1-.8.2-1.2.2-1.3 0-2.4-.5-3-1.3" />
    </>
  ),
  mic: (
    <>
      <rect x="6" y="2" width="4" height="7" rx="2" />
      <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2M5.8 14h4.4" />
    </>
  ),
  gift: (
    <>
      <rect x="2.5" y="6" width="11" height="3" rx="0.8" />
      <path d="M3.5 9v4.2h9V9M8 6v7.2M8 6C6.4 6 5 5.5 5 4.3S6.4 2.7 8 6Zm0 0c1.6 0 3-.5 3-1.7S9.6 2.7 8 6Z" />
    </>
  ),
  bolt: <path d="M9 2 3.8 9h3.7L7 14l5.2-7H8.5Z" />,
};

function ServiceIcon({ name }: { name: IconKey }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="h-[18px] w-[18px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

function Tiny({ children, className = "h-3 w-3" }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const CheckIcon = () => (
  <Tiny className="h-2.5 w-2.5">
    <path d="m3.5 8.5 3 3 6-7" />
  </Tiny>
);
const EyeIcon = () => (
  <Tiny className="h-3.5 w-3.5">
    <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" />
    <circle cx="8" cy="8" r="1.9" />
  </Tiny>
);
const ArrowIcon = () => (
  <Tiny className="h-3 w-3">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </Tiny>
);
const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <Tiny className="h-3.5 w-3.5">
    <path d={dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </Tiny>
);

/* ────────────────────────────── Product Details Modal ────────────────────────────── */

function ProductDetailsModal({
  product,
  availableEntry,
  assignedEntry,
  tenantName,
  operatorName,
  onClose,
  onAssign,
}: {
  product: Product;
  availableEntry?: TenantOperatorProduct;
  assignedEntry?: TenantOperatorProduct;
  tenantName?: string;
  operatorName?: string;
  onClose: () => void;
  onAssign: (product: Product) => void;
}) {
  const { data: requirements = [], isLoading: reqsLoading } = useProductCapabilityRequirements(product.id);
  const visual = getProductVisual(product.productCode, product.category);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <div
        className="flex min-h-full items-center justify-center p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-details-title"
          className="relative w-full max-w-xl rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#060A17]"
        >
          {/* Header */}
          <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 dark:border-white/[0.06]">
            <div className="flex items-center gap-3.5">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                style={{ background: `linear-gradient(135deg, ${visual.from}, ${visual.to})` }}
              >
                <ServiceIcon name={visual.icon} />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 id="product-details-title" className="text-base font-medium text-slate-900 dark:text-white">
                    {product.name}
                  </h3>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                    {product.status}
                  </span>
                </div>
                <p className={`mt-0.5 text-xs text-slate-500 dark:text-slate-400 ${mono}`}>
                  {product.productCode} &bull; {formatCategoryLabel(product.category)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5 text-xs">
            <p className="leading-relaxed text-slate-600 dark:text-slate-300">{product.description}</p>

            {/* Metadata */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 sm:grid-cols-2 dark:border-white/[0.06] dark:bg-white/[0.02]">
              <div>
                <span className="text-[11px] text-slate-400">Product ID</span>
                <p className={`mt-0.5 break-all text-slate-700 dark:text-slate-300 ${mono}`}>{product.id}</p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400">Input Modalities</span>
                <p className="mt-0.5 font-medium text-slate-700 dark:text-slate-300">
                  {product.configuration?.inputModalities?.join(", ") || "N/A"}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400">Personal Greetings</span>
                <p className="mt-0.5 text-slate-700 dark:text-slate-300">
                  {product.configuration?.supportsPersonalGreetings ? "Supported" : "Not supported"}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400">Business Promotion</span>
                <p className="mt-0.5 text-slate-700 dark:text-slate-300">
                  {product.configuration?.supportsBusinessPromotion ? "Supported" : "Not supported"}
                </p>
              </div>
            </div>

            {/* Capability Requirements */}
            <div>
              <h4 className={`text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 ${mono}`}>
                Capability Requirements
              </h4>
              {reqsLoading ? (
                <div className="mt-2 flex items-center gap-2 text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-violet-500" />
                  <span>Loading capability requirements…</span>
                </div>
              ) : requirements.length === 0 ? (
                <p className="mt-2 text-slate-400">No special operator capability requirements.</p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {requirements.map((req) => (
                    <span
                      key={req.capabilityCode}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white px-3 py-1.5 text-xs dark:border-white/[0.08] dark:bg-white/[0.03]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-violet-500" />
                      <span className={`font-medium text-slate-700 dark:text-slate-200 ${mono}`}>
                        {req.capabilityCode}
                      </span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] ${req.mandatory
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
                          : "bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400"
                          }`}
                      >
                        {req.mandatory ? "Mandatory" : "Optional"}
                      </span>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Tenant-Operator Assignment Status */}
            {tenantName && operatorName && (
              <div className="rounded-xl border border-slate-200/80 p-4 dark:border-white/[0.06] dark:bg-white/[0.01]">
                <h4 className={`text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-500 ${mono}`}>
                  Operator Assignment ({tenantName} &bull; {operatorName})
                </h4>

                {assignedEntry ? (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
                      <CheckCircle2 className="h-4 w-4" />
                      <span className="font-medium">Assigned & Active on Operator</span>
                    </div>
                    {assignedEntry.configuration && (
                      <pre className={`overflow-x-auto rounded-lg bg-slate-900 p-3 text-[11px] text-slate-200 dark:bg-black/50 ${mono}`}>
                        {JSON.stringify(assignedEntry.configuration, null, 2)}
                      </pre>
                    )}
                  </div>
                ) : availableEntry ? (
                  <div className="mt-3">
                    {availableEntry.available ? (
                      <p className="text-teal-600 dark:text-teal-400">
                        All required capabilities are satisfied. Ready to assign.
                      </p>
                    ) : (
                      <div className="rounded-lg bg-amber-50 p-3 text-amber-800 dark:bg-amber-950/20 dark:text-amber-300">
                        <p className="font-medium">Missing Required Capabilities:</p>
                        <p className={`mt-1 ${mono}`}>
                          {availableEntry.missingCapabilities.join(", ") || "Unknown"}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-slate-400">Not yet assigned to this operator.</p>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2.5 rounded-b-2xl border-t border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onAssign(product);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-4 text-xs font-medium text-white shadow-sm hover:bg-violet-500"
            >
              <Settings2 className="h-3.5 w-3.5" />
              {assignedEntry ? "Reconfigure Assignment" : "Assign to Operator"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Assign Product Modal ────────────────────────────── */

function AssignProductModal({
  product,
  initialTenantId,
  initialTenantOperatorId,
  onClose,
}: {
  product: Product;
  initialTenantId: string;
  initialTenantOperatorId: string;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const { data: tenants = [] } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState(initialTenantId);
  const effectiveTenantId = selectedTenantId || tenants[0]?.id || "";

  const { data: tenantOperators = [], isLoading: opsLoading } = useTenantOperators(effectiveTenantId);
  const [selectedOperatorId, setSelectedOperatorId] = useState(initialTenantOperatorId);
  const effectiveTenantOperatorId =
    tenantOperators.some((op) => op.id === selectedOperatorId)
      ? selectedOperatorId
      : tenantOperators[0]?.id || "";

  const { data: availableProducts = [] } = useTenantAvailableProducts(
    effectiveTenantId,
    effectiveTenantOperatorId
  );
  const availability = availableProducts.find((p) => p.productId === product.id);

  const [environment, setEnvironment] = useState("SIMULATOR");
  const [enabledChannels, setEnabledChannels] = useState<string[]>(["USSD"]);
  const [supportsTextInput, setSupportsTextInput] = useState(true);
  const [supportsVoiceInput, setSupportsVoiceInput] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const assignMutation = useAssignProductToOperator();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const toggleChannel = (channel: string) => {
    setEnabledChannels((prev) =>
      prev.includes(channel) ? prev.filter((c) => c !== channel) : [...prev, channel]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTenantId || !effectiveTenantOperatorId) {
      setError("Please select both a tenant and an assigned operator.");
      return;
    }
    if (enabledChannels.length === 0) {
      setError("Select at least one enabled channel.");
      return;
    }
    setError(null);

    try {
      await assignMutation.mutateAsync({
        tenantId: effectiveTenantId,
        tenantOperatorId: effectiveTenantOperatorId,
        payload: {
          productId: product.id,
          configuration: {
            environment,
            enabledChannels,
            supportsTextInput,
            supportsVoiceInput,
          },
        },
      });
      toast({
        variant: "success",
        title: "Product Assigned",
        description: `${product.name} has been assigned to the selected operator.`,
      });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to assign product to operator.";
      setError(msg);
      toast({
        variant: "error",
        title: "Assignment Failed",
        description: msg,
      });
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <div
        className="flex min-h-full items-center justify-center p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-product-title"
          className="relative w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#060A17]"
        >
          <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 dark:border-white/[0.06]">
            <div>
              <h3 id="assign-product-title" className="text-base font-medium text-slate-900 dark:text-white">
                Assign {product.name} to Operator
              </h3>
              <p className={`mt-0.5 text-xs text-slate-500 dark:text-slate-400 ${mono}`}>
                {product.productCode}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-6 text-xs">
            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="assign-tenant" className="mb-1.5 block font-medium text-slate-700 dark:text-slate-300">
                  Tenant *
                </label>
                <Dropdown
                  id="assign-tenant"
                  value={effectiveTenantId}
                  onChange={setSelectedTenantId}
                  options={tenants.map((t) => ({ value: t.id, label: `${t.name} (${t.tenantCode})` }))}
                  placeholder="Select tenant"
                  disabled={assignMutation.isPending}
                />
              </div>

              <div>
                <label htmlFor="assign-operator" className="mb-1.5 block font-medium text-slate-700 dark:text-slate-300">
                  Tenant Operator *
                </label>
                {opsLoading ? (
                  <div className="flex h-10 items-center gap-2 text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading operators…
                  </div>
                ) : (
                  <Dropdown
                    id="assign-operator"
                    value={effectiveTenantOperatorId}
                    onChange={setSelectedOperatorId}
                    options={tenantOperators.map((op) => ({
                      value: op.id,
                      label: `${op.operatorName} (${op.operatorCode})`,
                    }))}
                    placeholder="No operators assigned"
                    disabled={assignMutation.isPending || tenantOperators.length === 0}
                  />
                )}
              </div>
            </div>

            {availability && !availability.available && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
                <p className="font-medium">Missing Operator Capabilities</p>
                <p className="mt-0.5 text-[11px]">
                  This operator is missing:{" "}
                  <span className={mono}>{availability.missingCapabilities.join(", ")}</span>.
                  Configure those capabilities in the Operators or Tenants screen before enabling live traffic.
                </p>
              </div>
            )}

            <div>
              <label htmlFor="assign-env" className="mb-1.5 block font-medium text-slate-700 dark:text-slate-300">
                Environment
              </label>
              <Dropdown
                id="assign-env"
                value={environment}
                onChange={setEnvironment}
                options={[
                  { value: "SIMULATOR", label: "SIMULATOR" },
                  { value: "PRODUCTION", label: "PRODUCTION" },
                ]}
                disabled={assignMutation.isPending}
              />
            </div>

            <div>
              <label className="mb-1.5 block font-medium text-slate-700 dark:text-slate-300">
                Enabled Channels
              </label>
              <div className="flex flex-wrap gap-2">
                {CHANNELS.map((ch) => {
                  const active = enabledChannels.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => toggleChannel(ch)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${active
                        ? "border-violet-500 bg-violet-50 text-violet-700 dark:border-violet-400 dark:bg-violet-500/15 dark:text-violet-300"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-400"
                        }`}
                    >
                      {ch}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 p-3.5 dark:border-white/[0.06]">
              <label className="flex cursor-pointer items-center justify-between gap-2">
                <span className="font-medium text-slate-700 dark:text-slate-300">Text Input</span>
                <input
                  type="checkbox"
                  checked={supportsTextInput}
                  onChange={(e) => setSupportsTextInput(e.target.checked)}
                  className="h-4 w-4 accent-violet-600"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2">
                <span className="font-medium text-slate-700 dark:text-slate-300">Voice Input</span>
                <input
                  type="checkbox"
                  checked={supportsVoiceInput}
                  onChange={(e) => setSupportsVoiceInput(e.target.checked)}
                  className="h-4 w-4 accent-violet-600"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={onClose}
                disabled={assignMutation.isPending}
                className="h-9 rounded-lg border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={assignMutation.isPending || !effectiveTenantOperatorId}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-4 text-xs font-medium text-white shadow-sm hover:bg-violet-500 disabled:opacity-50"
              >
                {assignMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Assign Product
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Card ────────────────────────────── */

function ServiceCard({
  product,
  index,
  assignedEntry,
  availableEntry,
  onDetails,
  onConfigure,
}: {
  product: Product;
  index: number;
  assignedEntry?: TenantOperatorProduct;
  availableEntry?: TenantOperatorProduct;
  onDetails: (p: Product) => void;
  onConfigure: (p: Product) => void;
}) {
  const { data: requirements = [] } = useProductCapabilityRequirements(product.id);
  const active = (product.status || "").toUpperCase() === "ACTIVE";
  const visual = getProductVisual(product.productCode, product.category);
  const gradient = `linear-gradient(135deg, ${visual.from}, ${visual.to})`;

  const capabilityBadges =
    requirements.length > 0
      ? requirements.map((r) => r.capabilityCode)
      : product.configuration?.inputModalities || [];

  return (
    <article
      className="sv-rise group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/60 bg-white shadow-[0_1px_2px_rgba(30,27,75,0.04),0_10px_28px_-18px_rgba(79,70,229,0.25)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(30,27,75,0.04),0_18px_36px_-18px_rgba(79,70,229,0.35)] dark:border-slate-800 dark:bg-[#0A0F1E] dark:shadow-none"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Accent bar */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{ background: `linear-gradient(90deg, ${visual.from}, ${visual.to})` }}
      />

      <div className="px-5 pb-5 pt-6">
        {/* Identity */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_8px_16px_-8px_rgba(79,70,229,0.55)]"
              style={{ background: gradient }}
            >
              <ServiceIcon name={visual.icon} />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-medium text-slate-900 dark:text-white">{product.name}</h3>
              <p className={`mt-1 flex items-center gap-1.5 text-[9px] text-slate-400 dark:text-slate-500 ${mono}`}>
                {product.productCode}
                <span aria-hidden="true" className="h-[3px] w-[3px] rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="font-sans text-[10px]">{formatCategoryLabel(product.category)}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span
              className={
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] " +
                (active
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                  : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300")
              }
            >
              <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-amber-500"}`} />
              {formatCategoryLabel(product.status)}
            </span>

            {assignedEntry ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[9.5px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                Assigned
              </span>
            ) : availableEntry && !availableEntry.available ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[9.5px] font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                Missing Caps
              </span>
            ) : null}
          </div>
        </div>

        {/* Description */}
        <p className="mt-5 min-h-[40px] text-[12.5px] font-light leading-[1.6] text-slate-500 dark:text-slate-400">
          {product.description}
        </p>

        {/* Capabilities */}
        <p className={`mt-5 text-[9px] uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500 ${mono}`}>
          {requirements.length > 0 ? "Required capabilities" : "Input modalities"}
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {capabilityBadges.length > 0 ? (
            capabilityBadges.map((c) => (
              <span
                key={c}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-slate-50/70 px-2 py-1 text-[10.5px] text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300"
              >
                <span className="text-violet-500">
                  <CheckIcon />
                </span>
                {c}
              </span>
            ))
          ) : (
            <span className="text-[11px] text-slate-400">No capability restrictions</span>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
        <button
          type="button"
          onClick={() => onDetails(product)}
          className="inline-flex h-8 items-center gap-2 rounded-lg px-1 text-[11.5px] text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 dark:text-slate-400 dark:hover:text-white"
        >
          <EyeIcon />
          Details
        </button>
        <button
          type="button"
          onClick={() => onConfigure(product)}
          aria-label={`Configure ${product.name}`}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-violet-50 px-3.5 text-[11.5px] font-medium text-violet-700 transition-colors hover:bg-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 dark:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-500/20"
        >
          {assignedEntry ? "Manage assignment" : "Assign to operator"}
          <span className="transition-transform duration-200 group-hover:translate-x-0.5">
            <ArrowIcon />
          </span>
        </button>
      </div>
    </article>
  );
}

/* ────────────────────────────── Page ────────────────────────────── */

export default function ProductCataloguePage() {
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const [tab, setTab] = useState("ALL");
  const [scope, setScope] = useState<ViewScope>("ALL");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  // Tenant & Tenant-Operator context for checking available & assigned products
  const { data: tenants = [] } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const effectiveTenantId = selectedTenantId || tenants[0]?.id || "";
  const activeTenant = tenants.find((t) => t.id === effectiveTenantId);

  const { data: tenantOperators = [] } = useTenantOperators(effectiveTenantId);
  const [selectedTenantOperatorId, setSelectedTenantOperatorId] = useState("");
  const effectiveTenantOperatorId =
    tenantOperators.some((op) => op.id === selectedTenantOperatorId)
      ? selectedTenantOperatorId
      : tenantOperators[0]?.id || "";
  const activeOperator = tenantOperators.find((op) => op.id === effectiveTenantOperatorId);

  // Live product queries
  const {
    data: products = [],
    isLoading: productsLoading,
    isError: productsError,
    isFetching: productsFetching,
    refetch: refetchProducts,
  } = useProducts();

  const { data: availableProducts = [] } = useTenantAvailableProducts(
    effectiveTenantId,
    effectiveTenantOperatorId
  );

  const { data: assignedProducts = [] } = useTenantOperatorAssignedProducts(
    effectiveTenantId,
    effectiveTenantOperatorId
  );

  // Lookup maps by productId
  const assignedMap = useMemo(() => {
    const map = new Map<string, TenantOperatorProduct>();
    assignedProducts.forEach((p) => map.set(p.productId, p));
    return map;
  }, [assignedProducts]);

  const availableMap = useMemo(() => {
    const map = new Map<string, TenantOperatorProduct>();
    availableProducts.forEach((p) => map.set(p.productId, p));
    return map;
  }, [availableProducts]);

  // Modals
  const [detailsProduct, setDetailsProduct] = useState<Product | null>(null);
  const [assignProduct, setAssignProduct] = useState<Product | null>(null);

  // Dynamic category tabs
  const categories = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.category) set.add(p.category.toUpperCase());
    });
    return ["ALL", ...Array.from(set)];
  }, [products]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: products.length };
    products.forEach((p) => {
      const cat = (p.category || "").toUpperCase();
      c[cat] = (c[cat] || 0) + 1;
    });
    return c;
  }, [products]);

  const activeCount = useMemo(
    () => products.filter((p) => (p.status || "").toUpperCase() === "ACTIVE").length,
    [products]
  );

  // Filtering
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (tab !== "ALL" && (p.category || "").toUpperCase() !== tab) return false;
      if (scope === "ASSIGNED" && !assignedMap.has(p.id)) return false;
      if (scope === "AVAILABLE" && !availableMap.get(p.id)?.available) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.productCode.toLowerCase().includes(q) ||
        (p.description || "").toLowerCase().includes(q)
      );
    });
  }, [products, tab, scope, query, assignedMap, availableMap]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="relative min-h-full bg-[#F7F6FC] dark:bg-transparent">
      <style>{`
        @keyframes sv-rise { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .sv-rise { opacity: 0; animation: sv-rise .55s cubic-bezier(.22,1,.36,1) forwards; }
        @media (prefers-reduced-motion: reduce) { .sv-rise { animation: none; opacity: 1; } }
      `}</style>

      <div className="relative mx-auto flex flex-col gap-6 p-5 sm:p-6">
        {/* Header */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className={`text-[9px] uppercase tracking-[0.3em] text-violet-500 ${mono}`}>Value-added services</p>
            <h2 className="mt-2.5 text-[26px] font-semibold tracking-tight text-[#12111F] dark:text-white">
              Product Catalogue
            </h2>
            <p className="mt-2 text-[12.5px] font-light text-slate-500 dark:text-slate-400">
              Browse Value-Added Services, inspect capability requirements, and assign products to tenant operators.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => refetchProducts()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
              title="Refresh product catalogue"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-slate-400 ${productsFetching ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </header>

        {/* Tenant & Operator Context Bar */}
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm dark:border-white/[0.08] dark:bg-[#060A17]/90">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search products…"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-xs text-slate-800 outline-none focus:border-violet-500 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200"
              />
            </div>

            {tenants.length > 0 && (
              <Dropdown
                value={effectiveTenantId}
                onChange={(val) => {
                  setSelectedTenantId(val);
                  setPage(1);
                }}
                options={tenants.map((t) => ({ value: t.id, label: `${t.name} (${t.tenantCode})` }))}
                icon={<Building2 className="h-3.5 w-3.5 text-slate-400" />}
                triggerClassName="h-9 min-w-[180px]"
                ariaLabel="Select tenant"
              />
            )}

            <Dropdown
              value={effectiveTenantOperatorId}
              onChange={(val) => {
                setSelectedTenantOperatorId(val);
                setPage(1);
              }}
              options={tenantOperators.map((op) => ({
                value: op.id,
                label: `${op.operatorName} (${op.operatorCode})`,
              }))}
              placeholder="No assigned operators"
              disabled={tenantOperators.length === 0}
              icon={<Layers className="h-3.5 w-3.5 text-violet-500" />}
              triggerClassName="h-9 min-w-[180px]"
              ariaLabel="Select tenant operator"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/70 p-1 dark:border-white/[0.08] dark:bg-white/[0.02]">
            {(
              [
                { id: "ALL", label: "All Catalog" },
                { id: "ASSIGNED", label: `Assigned (${assignedProducts.length})` },
                {
                  id: "AVAILABLE",
                  label: `Ready (${availableProducts.filter((p) => p.available).length})`,
                },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setScope(s.id);
                  setPage(1);
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${scope === s.id
                  ? "bg-white text-violet-700 shadow-sm dark:bg-violet-500/20 dark:text-violet-300"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                  }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>

        {/* Tabs + summary */}
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-slate-200/70 dark:border-slate-800">
          <div role="tablist" aria-label="Service category" className="-mb-px flex overflow-x-auto">
            {categories.map((t) => {
              const on = tab === t;
              const label = t === "ALL" ? "All services" : formatCategoryLabel(t);
              return (
                <button
                  key={t}
                  role="tab"
                  type="button"
                  aria-selected={on}
                  onClick={() => {
                    setTab(t);
                    setPage(1);
                  }}
                  className={
                    "relative mr-6 flex shrink-0 items-center gap-2 py-3 text-[13px] outline-none transition-colors duration-200 focus-visible:text-violet-700 " +
                    (on
                      ? "font-medium text-slate-900 dark:text-white"
                      : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white")
                  }
                >
                  {label}
                  <span
                    aria-hidden="true"
                    className={
                      "absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-violet-500 transition-opacity duration-200 " +
                      (on ? "opacity-100" : "opacity-0")
                    }
                  />
                  <span
                    className={
                      `rounded-full px-1.5 py-px text-[9px] tabular-nums ${mono} ` +
                      (on
                        ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                        : "bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500")
                    }
                  >
                    {counts[t] || 0}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="flex items-center gap-2 pb-3 text-[11px] text-slate-400 dark:text-slate-500">
            {products.length} services
            <span aria-hidden="true" className="h-[3px] w-[3px] rounded-full bg-slate-300 dark:bg-slate-600" />
            {activeCount} active
          </p>
        </div>

        {/* Grid */}
        {productsLoading ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-white text-slate-400 dark:bg-[#060A17]/90">
            <MusicLoader label="" />
            <p className="text-xs">Loading product catalogue…</p>
          </div>
        ) : productsError ? (
          <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-white p-6 text-center dark:bg-[#060A17]/90">
            <AlertCircle className="h-7 w-7 text-rose-500" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              Could not load products
            </p>
            <button
              type="button"
              onClick={() => refetchProducts()}
              className="rounded-lg bg-violet-600 px-4 py-2 text-xs font-medium text-white hover:bg-violet-500"
            >
              Retry
            </button>
          </div>
        ) : visible.length > 0 ? (
          <section
            key={`${tab}-${scope}-${current}`}
            aria-label="Services"
            className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
          >
            {visible.map((p, i) => (
              <ServiceCard
                key={p.id}
                product={p}
                index={i}
                assignedEntry={assignedMap.get(p.id)}
                availableEntry={availableMap.get(p.id)}
                onDetails={setDetailsProduct}
                onConfigure={setAssignProduct}
              />
            ))}
          </section>
        ) : (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200/80 bg-white px-6 py-16 text-center dark:border-white/[0.08] dark:bg-[#060A17]/90">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-500/15 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-400/20">
              <PackageOpen className="h-7 w-7" />
            </div>
            <h3 className="mt-4 text-sm font-medium text-slate-900 dark:text-white">
              {products.length === 0
                ? "No products in catalogue"
                : "No products match the current filter criteria."}
            </h3>
            <p className="mt-1.5 max-w-sm text-xs font-light leading-relaxed text-slate-500 dark:text-slate-400">
              {products.length === 0
                ? "Value-Added Services will appear here once they are configured on the platform."
                : "Try adjusting your search query, category tab, or assignment filter to see available services."}
            </p>
            {(tab !== "ALL" || scope !== "ALL" || query.trim() !== "") && (
              <button
                type="button"
                onClick={() => {
                  setTab("ALL");
                  setScope("ALL");
                  setQuery("");
                  setPage(1);
                }}
                className="mt-4 inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:bg-white/[0.06]"
              >
                Reset filters
              </button>
            )}
          </div>
        )}

        {/* Pagination */}
        <div className="flex items-center justify-between pt-1">
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            Page {current} of {pages}
          </p>
          <nav aria-label="Pagination" className="flex overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
            <button
              type="button"
              aria-label="Previous page"
              disabled={current === 1}
              onClick={() => setPage(current - 1)}
              className="flex h-8 w-9 items-center justify-center border-r border-slate-200 text-slate-400 transition-colors enabled:text-slate-700 enabled:hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:enabled:text-slate-200 dark:enabled:hover:bg-slate-800"
            >
              <Chevron dir="left" />
            </button>
            <button
              type="button"
              aria-label="Next page"
              disabled={current === pages}
              onClick={() => setPage(current + 1)}
              className="flex h-8 w-9 items-center justify-center text-slate-400 transition-colors enabled:text-slate-900 enabled:hover:bg-slate-50 disabled:opacity-60 dark:enabled:text-slate-100 dark:enabled:hover:bg-slate-800"
            >
              <Chevron dir="right" />
            </button>
          </nav>
        </div>
      </div>

      {/* Details Modal */}
      {detailsProduct && isMounted && (
        <ProductDetailsModal
          product={detailsProduct}
          assignedEntry={assignedMap.get(detailsProduct.id)}
          availableEntry={availableMap.get(detailsProduct.id)}
          tenantName={activeTenant?.name}
          operatorName={activeOperator?.operatorName}
          onClose={() => setDetailsProduct(null)}
          onAssign={setAssignProduct}
        />
      )}

      {/* Assign Product Modal */}
      {assignProduct && isMounted && (
        <AssignProductModal
          product={assignProduct}
          initialTenantId={effectiveTenantId}
          initialTenantOperatorId={effectiveTenantOperatorId}
          onClose={() => setAssignProduct(null)}
        />
      )}
    </div>
  );
}
