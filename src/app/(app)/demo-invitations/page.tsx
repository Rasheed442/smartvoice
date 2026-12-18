"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  KeyRound,
  Layers,
  LayoutGrid,
  List,
  Loader2,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";

import { useTenants } from "@/hooks/use-tenants";
import { useTenantOperators } from "@/hooks/use-operators";
import { useProducts } from "@/hooks/use-products";
import {
  useCreateDemoInvitation,
  useDemoInvitations,
  useRevokeDemoInvitation,
} from "@/hooks/use-demo-invitations";
import { PlanDropdown } from "@/components/plan-dropdown";
import { useToast } from "@/components/toast";
import type {
  CreateDemoInvitationResponse,
  DemoInvitation,
} from "@/types/demo-invitation";

const mono = "font-mono";
const emptySubscribe = () => () => {};

const card =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";

const control =
  "h-10 rounded-lg border border-slate-200 bg-slate-50/70 text-[13px] font-light text-slate-700 outline-none transition-all duration-200 " +
  "hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:shadow-[0_0_0_4px_rgba(139,92,246,0.12)] " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-violet-500 dark:focus:bg-white/[0.05]";

/* ────────────────────────────── Helpers & Visuals ────────────────────────────── */

function WaveformGraphic() {
  const heights = [14, 24, 38, 20, 48, 32, 56, 40, 26, 52, 34, 60, 42, 24, 46, 28, 18, 36, 22, 12];
  return (
    <svg viewBox="0 0 220 72" className="hidden h-16 w-48 shrink-0 md:block" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="sv-demo-wave" x1="0" y1="0" x2="220" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {heights.map((h, i) => {
        const x = 6 + i * 10.5;
        return (
          <rect
            key={i}
            x={x}
            y={(72 - h) / 2}
            width="4"
            height={h}
            rx="2"
            fill="url(#sv-demo-wave)"
            className="sv-wave-bar"
            style={{
              transformOrigin: `${x + 2}px 36px`,
              animationDelay: `${i * 75}ms`,
            }}
          />
        );
      })}
    </svg>
  );
}

function formatWatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return iso;
  }
}

function StatusPill({ status }: { status: string }) {
  const s = (status || "").toUpperCase();
  if (s === "CONSUMED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/15 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.85)]" />
        CONSUMED
      </span>
    );
  }
  if (s === "ISSUED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-700 ring-1 ring-inset ring-amber-600/15 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.85)]" />
        ISSUED
      </span>
    );
  }
  if (s === "REVOKED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-rose-700 ring-1 ring-inset ring-rose-600/15 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/20">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
        REVOKED
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-600/15 dark:bg-white/[0.06] dark:text-slate-300 dark:ring-white/[0.08]">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      {s || "EXPIRED"}
    </span>
  );
}

/* ────────────────────────────── Create Invitation Modal ────────────────────────────── */

function CreateInvitationModal({
  initialTenantId,
  onClose,
}: {
  initialTenantId: string;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const { data: tenants = [] } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState(initialTenantId);
  const effectiveTenantId = selectedTenantId || tenants[0]?.id || "";

  const { data: tenantOperators = [], isLoading: opsLoading } = useTenantOperators(effectiveTenantId);
  const [selectedOperatorId, setSelectedOperatorId] = useState("");
  const effectiveOperatorId = tenantOperators.some((op) => op.id === selectedOperatorId)
    ? selectedOperatorId
    : tenantOperators[0]?.id || "";

  const { data: products = [] } = useProducts();
  const [selectedProductId, setSelectedProductId] = useState("");
  const effectiveProductId = selectedProductId || products[0]?.id || "";

  const [participantName, setParticipantName] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [validityHours, setValidityHours] = useState("24");
  const [error, setError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<CreateDemoInvitationResponse | null>(null);
  const [copiedField, setCopiedField] = useState<"code" | "link" | null>(null);

  const createMutation = useCreateDemoInvitation();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleCopy = async (text: string, field: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTenantId || !effectiveOperatorId || !effectiveProductId) {
      setError("Please select a Tenant, Operator, and Product.");
      return;
    }
    if (!participantName.trim() || !organisation.trim() || !whatsappNumber.trim()) {
      setError("Participant Name, Organisation, and WhatsApp Number are required.");
      return;
    }
    const hours = Number(validityHours);
    if (isNaN(hours) || hours < 1) {
      setError("Validity hours must be at least 1.");
      return;
    }

    setError(null);
    try {
      const result = await createMutation.mutateAsync({
        tenantId: effectiveTenantId,
        tenantOperatorId: effectiveOperatorId,
        productId: effectiveProductId,
        participantName: participantName.trim(),
        organisation: organisation.trim(),
        whatsappNumber: whatsappNumber.trim(),
        validityHours: hours,
      });
      setCreatedResult(result);
      toast({
        variant: "success",
        title: "Invitation Created",
        description: `Demo invitation issued for ${participantName.trim()}.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create demo invitation.";
      setError(msg);
      toast({
        variant: "error",
        title: "Creation Failed",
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
          aria-labelledby="create-invite-title"
          className="relative w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#060A17]"
        >
          <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 dark:border-white/[0.06]">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <h3 id="create-invite-title" className="text-base font-light text-slate-900 dark:text-white">
                  {createdResult ? "Demo Invitation Issued" : "Create Demo Invitation"}
                </h3>
                <p className="text-xs font-light text-slate-500 dark:text-slate-400">
                  {createdResult
                    ? "Share the access code or WhatsApp link with the participant."
                    : "Issue time-bound demo access for a participant."}
                </p>
              </div>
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

          {createdResult ? (
            <div className="space-y-4 p-6 text-xs">
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 p-3 text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/20 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Invitation issued for <strong>{createdResult.invitation.participantName}</strong> (
                  {createdResult.invitation.organisation}). Expires{" "}
                  {formatWatDate(createdResult.invitation.expiresAt)}.
                </span>
              </div>

              <div>
                <label className="mb-1.5 block font-light text-slate-500 dark:text-slate-400">
                  Access Code
                </label>
                <div className="flex items-center gap-2">
                  <code className={`flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-[11px] text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 ${mono}`}>
                    {createdResult.accessCode}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(createdResult.accessCode, "code")}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-200"
                  >
                    {copiedField === "code" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedField === "code" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-light text-slate-500 dark:text-slate-400">
                  WhatsApp Deep Link
                </label>
                <div className="flex items-center gap-2">
                  <code className={`flex-1 truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-[11px] text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 ${mono}`}>
                    {createdResult.whatsappLink}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopy(createdResult.whatsappLink, "link")}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-200"
                  >
                    {copiedField === "link" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedField === "link" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              {createdResult.consentText && (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Consent Notice ({createdResult.invitation.consentVersion})
                  </p>
                  <p className="mt-1 leading-relaxed text-slate-500 dark:text-slate-400">
                    {createdResult.consentText}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
                <a
                  href={createdResult.whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 font-medium text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/40 dark:bg-emerald-500/10 dark:text-emerald-300"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open WhatsApp
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 rounded-xl bg-violet-600 px-4 font-medium text-white hover:bg-violet-500"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 p-6 text-xs">
              {error && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block font-light text-slate-600 dark:text-slate-300">
                    Tenant <span className="text-rose-500">*</span>
                  </label>
                  <PlanDropdown
                    value={effectiveTenantId}
                    onChange={setSelectedTenantId}
                    options={tenants.map((t) => ({ value: t.id, label: t.name }))}
                    placeholder="Select tenant"
                    disabled={createMutation.isPending}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-light text-slate-600 dark:text-slate-300">
                    Operator <span className="text-rose-500">*</span>
                  </label>
                  {opsLoading ? (
                    <div className="flex h-10 items-center gap-2 text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin" /> Loading…
                    </div>
                  ) : (
                    <PlanDropdown
                      value={effectiveOperatorId}
                      onChange={setSelectedOperatorId}
                      options={tenantOperators.map((op) => ({
                        value: op.id,
                        label: op.operatorName,
                      }))}
                      placeholder="No operators"
                      disabled={createMutation.isPending || tenantOperators.length === 0}
                    />
                  )}
                </div>

                <div>
                  <label className="mb-1.5 block font-light text-slate-600 dark:text-slate-300">
                    Product <span className="text-rose-500">*</span>
                  </label>
                  <PlanDropdown
                    value={effectiveProductId}
                    onChange={setSelectedProductId}
                    options={products.map((p) => ({ value: p.id, label: p.name }))}
                    placeholder="Select product"
                    disabled={createMutation.isPending}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-light text-slate-600 dark:text-slate-300">
                    Participant Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={participantName}
                    onChange={(e) => setParticipantName(e.target.value)}
                    placeholder="Full name"
                    required
                    className={`${control} w-full px-3`}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-light text-slate-600 dark:text-slate-300">
                    Organisation <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={organisation}
                    onChange={(e) => setOrganisation(e.target.value)}
                    placeholder="Company or team"
                    required
                    className={`${control} w-full px-3`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-light text-slate-600 dark:text-slate-300">
                    WhatsApp Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+2348000000000"
                    required
                    className={`${control} w-full px-3 ${mono}`}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-light text-slate-600 dark:text-slate-300">
                    Validity (Hours) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={validityHours}
                    onChange={(e) => setValidityHours(e.target.value)}
                    required
                    className={`${control} w-full px-3 ${mono}`}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={createMutation.isPending}
                  className="h-9 rounded-xl border border-slate-200 px-4 font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.06]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-b from-violet-500 to-violet-600 px-4 font-medium text-white shadow-sm hover:brightness-110 disabled:opacity-50"
                >
                  {createMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {createMutation.isPending ? "Issuing…" : "Create Invitation"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Invitation Details Modal ────────────────────────────── */

function InvitationDetailsModal({
  invitation,
  onClose,
}: {
  invitation: DemoInvitation;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const revokeMutation = useRevokeDemoInvitation();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleRevoke = async () => {
    try {
      await revokeMutation.mutateAsync({
        invitationId: invitation.invitationId,
        tenantId: invitation.tenantId,
      });
      toast({
        variant: "warning",
        title: "Invitation Revoked",
        description: `Demo access for ${invitation.participantName} has been revoked.`,
      });
      onClose();
    } catch (err: unknown) {
      toast({
        variant: "error",
        title: "Revoke Failed",
        description: err instanceof Error ? err.message : "Could not revoke invitation.",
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
          aria-labelledby="invite-details-title"
          className="relative w-full max-w-lg rounded-2xl border border-slate-200/80 bg-white shadow-2xl dark:border-white/[0.08] dark:bg-[#060A17]"
        >
          <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5 dark:border-white/[0.06]">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                <KeyRound className="h-5 w-5" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h3 id="invite-details-title" className="text-base font-light text-slate-900 dark:text-white">
                    {invitation.participantName}
                  </h3>
                  <StatusPill status={invitation.status} />
                </div>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {invitation.organisation} &bull; <span className={mono}>{invitation.whatsappNumber}</span>
                </p>
              </div>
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

          <div className="space-y-4 p-6 text-xs">
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
              <div>
                <span className="text-[11px] text-slate-400">Invitation ID</span>
                <p className={`mt-0.5 truncate text-slate-800 dark:text-slate-200 ${mono}`} title={invitation.invitationId}>
                  {invitation.invitationId}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400">Product</span>
                <p className={`mt-0.5 font-medium text-violet-600 dark:text-violet-400 ${mono}`}>
                  {invitation.productCode}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400">Activation Mode</span>
                <p className="mt-0.5 text-slate-700 dark:text-slate-300">{invitation.activationMode}</p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400">Consent Version</span>
                <p className={`mt-0.5 text-slate-700 dark:text-slate-300 ${mono}`}>{invitation.consentVersion}</p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400">Charging Enabled</span>
                <p className="mt-0.5 text-slate-700 dark:text-slate-300">
                  {invitation.chargingEnabled ? "Yes" : "No (Demo)"}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-slate-400">Live Provisioning</span>
                <p className="mt-0.5 text-slate-700 dark:text-slate-300">
                  {invitation.operatorProvisioningEnabled ? "Enabled" : "Disabled"}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 px-4 dark:divide-white/[0.06] dark:border-white/[0.06]">
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-400">
                  <Calendar className="h-3.5 w-3.5" /> Created At
                </span>
                <span className="text-slate-700 dark:text-slate-300">{formatWatDate(invitation.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-400">
                  <Clock className="h-3.5 w-3.5" /> Expires At
                </span>
                <span className="text-slate-700 dark:text-slate-300">{formatWatDate(invitation.expiresAt)}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5" /> Consent Accepted
                </span>
                <span className="text-slate-700 dark:text-slate-300">
                  {formatWatDate(invitation.consentAcceptedAt)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-400">
                  <User className="h-3.5 w-3.5" /> Issued By
                </span>
                <span className="text-slate-700 dark:text-slate-300">{invitation.createdBy}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
              {(invitation.status || "").toUpperCase() === "ISSUED" && (
                <button
                  type="button"
                  onClick={handleRevoke}
                  disabled={revokeMutation.isPending}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/40 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  {revokeMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Ban className="h-3.5 w-3.5" />
                  )}
                  Revoke Invitation
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-xl border border-slate-200 bg-white px-4 font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Revoke Confirmation Modal ────────────────────────────── */

function RevokeInvitationModal({
  invitation,
  onClose,
}: {
  invitation: DemoInvitation;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const revokeMutation = useRevokeDemoInvitation();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleConfirmRevoke = async () => {
    try {
      await revokeMutation.mutateAsync({
        invitationId: invitation.invitationId,
        tenantId: invitation.tenantId,
      });
      toast({
        variant: "warning",
        title: "Invitation Revoked",
        description: `Demo access for ${invitation.participantName} has been revoked.`,
      });
      onClose();
    } catch (err: unknown) {
      toast({
        variant: "error",
        title: "Revoke Failed",
        description: err instanceof Error ? err.message : "Could not revoke invitation.",
      });
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-900/60 backdrop-blur-sm">
      <div
        className="flex min-h-full items-center justify-center p-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="revoke-invite-title"
          className="relative w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xl dark:border-white/[0.08] dark:bg-[#060A17]"
        >
          <div className="flex items-start gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
              <Ban className="h-5 w-5" />
            </span>
            <div className="flex-1">
              <h3 id="revoke-invite-title" className="text-base font-light text-slate-900 dark:text-white">
                Revoke Demo Invitation
              </h3>
              <p className="mt-1 text-xs font-light leading-relaxed text-slate-500 dark:text-slate-400">
                Are you sure you want to revoke demo access for{" "}
                <strong className="font-medium text-slate-800 dark:text-slate-200">
                  {invitation.participantName}
                </strong>{" "}
                (<span className={mono}>{invitation.whatsappNumber}</span>)? Their access link will immediately stop working.
              </p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
            <button
              type="button"
              onClick={onClose}
              disabled={revokeMutation.isPending}
              className="h-9 rounded-xl border border-slate-200 px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.06]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmRevoke}
              disabled={revokeMutation.isPending}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-medium text-white shadow-sm hover:bg-rose-500 disabled:opacity-50"
            >
              {revokeMutation.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Ban className="h-3.5 w-3.5" />
              )}
              {revokeMutation.isPending ? "Revoking…" : "Confirm Revoke"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Main Page ────────────────────────────── */

export default function DemoInvitationsPage() {
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const [viewMode, setViewMode] = useState<"invitations" | "overview">("invitations");

  // Filters
  const { data: tenants = [] } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const effectiveTenantId = selectedTenantId || tenants[0]?.id || "";

  const { data: products = [] } = useProducts();
  const [productFilter, setProductFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [query, setQuery] = useState("");

  // Live query
  const {
    data: invitations = [],
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useDemoInvitations(effectiveTenantId);

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedInvitation, setSelectedInvitation] = useState<DemoInvitation | null>(null);
  const [revokingInvitation, setRevokingInvitation] = useState<DemoInvitation | null>(null);

  const productNameById = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [products]);

  const stats = useMemo(() => {
    const total = invitations.length;
    const outstanding = invitations.filter((i) => (i.status || "").toUpperCase() === "ISSUED").length;
    const redeemed = invitations.filter((i) => (i.status || "").toUpperCase() === "CONSUMED").length;
    const inactive = invitations.filter((i) => {
      const s = (i.status || "").toUpperCase();
      return s === "REVOKED" || s === "EXPIRED";
    }).length;
    return { total, outstanding, redeemed, inactive };
  }, [invitations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invitations.filter((inv) => {
      if (productFilter !== "ALL" && inv.productId !== productFilter) return false;
      if (statusFilter !== "ALL" && (inv.status || "").toUpperCase() !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.participantName.toLowerCase().includes(q) ||
        inv.organisation.toLowerCase().includes(q) ||
        inv.whatsappNumber.toLowerCase().includes(q) ||
        inv.productCode.toLowerCase().includes(q)
      );
    });
  }, [invitations, productFilter, statusFilter, query]);

  const handleResetFilters = () => {
    setProductFilter("ALL");
    setStatusFilter("ALL");
    setQuery("");
  };

  const th =
    "px-5 py-3 text-left text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400";

  return (
    <div className="relative min-h-full">
      <style>{`
        @keyframes sv-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes sv-wave-pulse { 0%, 100% { transform: scaleY(0.78); opacity: 0.7; } 50% { transform: scaleY(1.08); opacity: 1; } }
        .sv-rise { opacity: 0; animation: sv-rise .5s cubic-bezier(.22,1,.36,1) forwards; }
        .sv-wave-bar { animation: sv-wave-pulse 2.2s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .sv-rise { animation: none; opacity: 1; }
          .sv-wave-bar { animation: none; }
        }
      `}</style>

      {/* Atmosphere Glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-[520px] w-[520px] bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.16),transparent_65%)]" />
        <div className="absolute right-0 top-32 h-[450px] w-[450px] bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.05),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.1),transparent_65%)]" />
      </div>

      <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
        {/* Hero Banner */}
        <header className={`sv-rise ${card} px-6 py-5`}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 ring-1 ring-inset ring-violet-600/15 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-400/20">
                <Sparkles className="h-3.5 w-3.5" />
                Demo access management
              </span>
              <h1 className="mt-2.5 text-2xl font-light tracking-tight text-slate-900 sm:text-[28px] dark:text-white">
                Demo <span className="text-violet-600 dark:text-violet-400">Invitations</span>
              </h1>
              <p className="mt-1 text-[13px] font-light text-slate-500 dark:text-slate-400">
                Manage secure participant access to personalised product demos.
              </p>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode("overview")}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium transition-all ${
                    viewMode === "overview"
                      ? "bg-violet-600 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Overview
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("invitations")}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-medium transition-all ${
                    viewMode === "invitations"
                      ? "bg-violet-600 text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300"
                  }`}
                >
                  <List className="h-3.5 w-3.5" />
                  Invitations
                </button>
              </div>
            </div>

            <div className="flex items-center gap-5">
              <WaveformGraphic />
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
                  title="Refresh invitations"
                >
                  <RefreshCw className={`h-3.5 w-3.5 text-slate-400 ${isFetching ? "animate-spin" : ""}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-violet-500 to-violet-600 px-4 text-xs font-medium text-white shadow-[0_10px_22px_-8px_rgba(109,40,217,0.65)] transition-all hover:brightness-110 active:scale-[0.98]"
                >
                  <Plus className="h-4 w-4" />
                  Create Invitation
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* 4 Metric Cards */}
        <div
          className="sv-rise grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          style={{ animationDelay: "60ms" }}
        >
          <div className={`flex items-center gap-4 p-4 ${card}`}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <p className={`text-[10px] uppercase tracking-wider text-slate-400 ${mono}`}>Total Invitations</p>
              <p className="mt-1 text-2xl font-light text-slate-900 dark:text-white">
                {isLoading ? "…" : stats.total}
              </p>
              <p className="text-[11px] text-slate-400">All invitations</p>
            </div>
          </div>

          <div className={`flex items-center gap-4 p-4 ${card}`}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300">
              <Clock className="h-5 w-5" />
            </span>
            <div>
              <p className={`text-[10px] uppercase tracking-wider text-slate-400 ${mono}`}>Outstanding</p>
              <p className="mt-1 text-2xl font-light text-slate-900 dark:text-white">
                {isLoading ? "…" : stats.outstanding}
              </p>
              <p className="text-[11px] text-slate-400">Awaiting redemption</p>
            </div>
          </div>

          <div className={`flex items-center gap-4 p-4 ${card}`}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <p className={`text-[10px] uppercase tracking-wider text-slate-400 ${mono}`}>Redeemed</p>
              <p className="mt-1 text-2xl font-light text-slate-900 dark:text-white">
                {isLoading ? "…" : stats.redeemed}
              </p>
              <p className="text-[11px] text-slate-400">Access granted</p>
            </div>
          </div>

          <div className={`flex items-center gap-4 p-4 ${card}`}>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300">
              <Ban className="h-5 w-5" />
            </span>
            <div>
              <p className={`text-[10px] uppercase tracking-wider text-slate-400 ${mono}`}>Inactive</p>
              <p className="mt-1 text-2xl font-light text-slate-900 dark:text-white">
                {isLoading ? "…" : stats.inactive}
              </p>
              <p className="text-[11px] text-slate-400">Expired or revoked</p>
            </div>
          </div>
        </div>

        {/* Overview Mode vs Invitations Table */}
        {viewMode === "overview" ? (
          <section className={`sv-rise p-6 ${card}`} style={{ animationDelay: "120ms" }}>
            <h2 className="text-base font-light text-slate-900 dark:text-white">Demo Access Overview</h2>
            <p className="mt-0.5 text-xs font-light text-slate-500 dark:text-slate-400">
              Live redemption distribution and sandbox policy summary for the selected tenant.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-4 rounded-xl border border-slate-200/80 p-4 dark:border-white/[0.06]">
                <h3 className="text-xs font-medium text-slate-700 dark:text-slate-200">
                  Invitation Status Breakdown
                </h3>
                {[
                  { label: "Issued (Awaiting Redemption)", count: stats.outstanding, color: "bg-amber-500" },
                  { label: "Consumed (Redeemed)", count: stats.redeemed, color: "bg-emerald-500" },
                  { label: "Revoked / Expired", count: stats.inactive, color: "bg-rose-500" },
                ].map((item) => {
                  const pct = stats.total > 0 ? Math.round((item.count / stats.total) * 100) : 0;
                  return (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-light text-slate-600 dark:text-slate-300">{item.label}</span>
                        <span className={`text-slate-800 dark:text-slate-200 ${mono}`}>
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-white/[0.06]">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200/80 p-4 text-xs dark:border-white/[0.06]">
                <h3 className="font-medium text-slate-700 dark:text-slate-200">Demo Governance Controls</h3>
                <div className="flex items-center justify-between rounded-lg bg-slate-50/80 p-3 dark:bg-white/[0.02]">
                  <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <ShieldCheck className="h-4 w-4 text-violet-500" />
                    Explicit Participant Consent
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                    Enforced (DEMO-V1)
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-slate-50/80 p-3 dark:bg-white/[0.02]">
                  <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <MessageSquare className="h-4 w-4 text-indigo-500" />
                    Charging & Live CRBT Provisioning
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-white/[0.06] dark:text-slate-300">
                    Disabled in Demo Mode
                  </span>
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setViewMode("invitations")}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-violet-50 px-4 text-xs font-medium text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300"
                  >
                    View Full Invitations Table
                  </button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className={`sv-rise overflow-hidden ${card}`} style={{ animationDelay: "120ms" }}>
            {/* Section Header + Filters */}
            <div className="border-b border-slate-100 p-5 dark:border-white/[0.06]">
              <h2 className="text-base font-light text-slate-900 dark:text-white">Demo Invitations</h2>
              <p className="mt-0.5 text-xs font-light text-slate-500 dark:text-slate-400">
                Manage participant invitations, consent and redemption status.
              </p>

              <div className="mt-4 flex flex-wrap items-end gap-3">
                <div className="min-w-[170px]">
                  <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Tenant
                  </label>
                  <PlanDropdown
                    value={effectiveTenantId}
                    onChange={setSelectedTenantId}
                    options={tenants.map((t) => ({ value: t.id, label: t.name }))}
                    placeholder="Select tenant"
                    icon={<Building2 className="h-3.5 w-3.5 text-slate-400" />}
                    triggerClassName="h-10 w-full"
                    ariaLabel="Filter by tenant"
                  />
                </div>

                <div className="min-w-[170px]">
                  <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Product
                  </label>
                  <PlanDropdown
                    value={productFilter}
                    onChange={setProductFilter}
                    options={[
                      { value: "ALL", label: "All products" },
                      ...products.map((p) => ({ value: p.id, label: p.name })),
                    ]}
                    icon={<Package className="h-3.5 w-3.5 text-violet-500" />}
                    triggerClassName="h-10 w-full"
                    ariaLabel="Filter by product"
                  />
                </div>

                <div className="min-w-[160px]">
                  <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Status
                  </label>
                  <PlanDropdown
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={[
                      { value: "ALL", label: "All statuses" },
                      { value: "ISSUED", label: "Issued" },
                      { value: "CONSUMED", label: "Consumed" },
                      { value: "REVOKED", label: "Revoked" },
                      { value: "EXPIRED", label: "Expired" },
                    ]}
                    icon={<Layers className="h-3.5 w-3.5 text-indigo-500" />}
                    triggerClassName="h-10 w-full"
                    ariaLabel="Filter by status"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-slate-400" />
                  Reset
                </button>

                <div className="min-w-[200px] flex-1">
                  <label className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Search
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search participant, org or number…"
                      className={`${control} w-full pl-9 pr-3`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Table Content */}
            {isLoading ? (
              <div className="flex h-72 flex-col items-center justify-center p-8 text-center">
                <div className="relative flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="absolute -inset-4 animate-pulse rounded-full bg-gradient-to-tr from-violet-500/20 via-indigo-500/10 to-teal-500/20 blur-xl dark:from-violet-500/30 dark:to-teal-500/30"
                  />
                  <div className="absolute h-20 w-20 animate-[spin_12s_linear_infinite] rounded-full border border-dashed border-violet-500/25 dark:border-violet-400/25" />
                  <div className="relative h-16 w-16">
                    <div className="absolute inset-0 rounded-full border-[2.5px] border-slate-200/80 dark:border-white/[0.08]" />
                    <div className="absolute inset-0 animate-spin rounded-full border-[2.5px] border-transparent border-t-violet-600 border-r-indigo-400 dark:border-t-violet-400 dark:border-r-teal-400" />
                  </div>
                  <div className="absolute flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200/60 dark:bg-[#060A17] dark:ring-white/[0.08]">
                    <Sparkles className="h-4 w-4 animate-pulse text-violet-600 dark:text-violet-400" />
                  </div>
                </div>
                <h4 className="mt-5 text-sm font-light tracking-tight text-slate-800 dark:text-slate-200">
                  Loading Demo Invitations
                </h4>
                <p className="mt-1 text-xs font-light text-slate-400 dark:text-slate-500">
                  Retrieving participant access tokens and redemption statuses…
                </p>
              </div>
            ) : isError ? (
              <div className="flex h-72 flex-col items-center justify-center p-8 text-center">
                <div className="relative flex items-center justify-center">
                  <div
                    aria-hidden="true"
                    className="absolute -inset-3 rounded-full bg-rose-500/15 blur-lg dark:bg-rose-500/20"
                  />
                  <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200/80 bg-rose-50 text-rose-600 shadow-sm dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-400">
                    <AlertTriangle className="h-7 w-7 stroke-[1.6]" />
                  </div>
                </div>
                <h4 className="mt-4 text-sm font-light tracking-tight text-slate-900 dark:text-white">
                  Unable to load demo invitations
                </h4>
                <p className="mt-1 max-w-md text-xs font-light text-slate-500 dark:text-slate-400">
                  {error instanceof Error ? error.message : "An unexpected error occurred."}
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-medium text-white shadow-sm hover:bg-violet-500"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Try again
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-500/15 dark:bg-violet-500/10 dark:text-violet-300">
                  <KeyRound className="h-7 w-7" />
                </div>
                <h4 className="mt-4 text-sm font-light text-slate-900 dark:text-white">
                  {invitations.length === 0 ? "No demo invitations yet" : "No invitations match your filters"}
                </h4>
                <p className="mt-1 max-w-sm text-xs font-light text-slate-500 dark:text-slate-400">
                  {invitations.length === 0
                    ? "Create your first demo invitation to grant secure participant access."
                    : "Adjust your product, status, or search filters to view invitations."}
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-medium text-white hover:bg-violet-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Create Invitation
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-white/[0.06] dark:bg-white/[0.02]">
                      <th scope="col" className={th}>Participant</th>
                      <th scope="col" className={th}>WhatsApp Number</th>
                      <th scope="col" className={th}>Product</th>
                      <th scope="col" className={th}>Status</th>
                      <th scope="col" className={th}>Expires At (WAT)</th>
                      <th scope="col" className={`${th} text-right`}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                    {filtered.map((inv) => {
                      const productName = productNameById.get(inv.productId) || inv.productCode;
                      const isIssued = (inv.status || "").toUpperCase() === "ISSUED";
                      return (
                        <tr
                          key={inv.invitationId}
                          className="transition-colors hover:bg-violet-50/30 dark:hover:bg-white/[0.02]"
                        >
                          <td className="px-5 py-4">
                            <p className="text-xs font-medium text-slate-900 dark:text-white">
                              {inv.participantName}
                            </p>
                            <p className="mt-0.5 text-[11px] font-light text-slate-400">
                              {inv.organisation}
                            </p>
                          </td>

                          <td className={`px-5 py-4 text-xs text-slate-700 dark:text-slate-300 ${mono}`}>
                            {inv.whatsappNumber}
                          </td>

                          <td className="px-5 py-4">
                            <span className="inline-flex items-center rounded-md bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                              {productName}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <StatusPill status={inv.status} />
                          </td>

                          <td className="whitespace-nowrap px-5 py-4 text-xs font-light text-slate-600 dark:text-slate-300">
                            {formatWatDate(inv.expiresAt)}
                          </td>

                          <td className="px-5 py-4 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setSelectedInvitation(inv)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-400 dark:hover:text-white"
                                title="View invitation details"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>

                              {isIssued && (
                                <button
                                  type="button"
                                  onClick={() => setRevokingInvitation(inv)}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/40 dark:bg-rose-500/10 dark:text-rose-300"
                                  title="Revoke invitation"
                                >
                                  <Ban className="h-3 w-3" />
                                  Revoke
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Create Modal */}
      {showCreateModal && isMounted && (
        <CreateInvitationModal
          initialTenantId={effectiveTenantId}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {/* Details Modal */}
      {selectedInvitation && isMounted && (
        <InvitationDetailsModal
          invitation={selectedInvitation}
          onClose={() => setSelectedInvitation(null)}
        />
      )}

      {/* Revoke Confirmation Modal */}
      {revokingInvitation && isMounted && (
        <RevokeInvitationModal
          invitation={revokingInvitation}
          onClose={() => setRevokingInvitation(null)}
        />
      )}
    </div>
  );
}

