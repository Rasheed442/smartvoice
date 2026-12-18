"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Clock,
  Info,
  Layers,
  Loader2,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";

import { useTenants } from "@/hooks/use-tenants";
import { useTenantOperators } from "@/hooks/use-operators";
import { useProducts } from "@/hooks/use-products";
import {
  useEnableSubscriptionPlan,
  useSubscriptionPlans,
  useUpdateSubscriptionPlan,
} from "@/hooks/use-subscription-plans";
import { useToast } from "@/components/toast";
import { PlanDropdown } from "@/components/plan-dropdown";
import type { SubscriptionPlan } from "@/types/subscription-plan";

const mono = "font-mono";
const card =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";
const inputCls =
  "h-10 w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 text-[13px] font-light text-slate-800 outline-none transition-all " +
  "hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:shadow-[0_0_0_4px_rgba(139,92,246,0.12)] " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-violet-500 dark:focus:bg-white/[0.05]";

function WaveformGraphic() {
  const heights = [14, 24, 38, 20, 48, 32, 56, 40, 26, 52, 34, 60, 42, 24, 46, 28, 18, 36, 22, 12];
  return (
    <svg viewBox="0 0 220 72" className="hidden h-16 w-48 shrink-0 md:block" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="sv-edit-wave" x1="0" y1="0" x2="220" y2="0" gradientUnits="userSpaceOnUse">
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
            fill="url(#sv-edit-wave)"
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

function EditPlanForm({
  plan,
  tenantId,
  tenantOperatorId,
  productId,
}: {
  plan: SubscriptionPlan;
  tenantId: string;
  tenantOperatorId: string;
  productId: string;
}) {
  const router = useRouter();
  const { toast } = useToast();

  const { data: tenants = [] } = useTenants();
  const { data: tenantOperators = [] } = useTenantOperators(tenantId);
  const { data: products = [] } = useProducts();

  const activeTenant = tenants.find((t) => t.id === tenantId);
  const activeOperator = tenantOperators.find((o) => o.id === tenantOperatorId);
  const activeProduct = products.find((p) => p.id === productId);

  const [displayName, setDisplayName] = useState(plan.displayName);
  const [description, setDescription] = useState(plan.description || "");
  const [price, setPrice] = useState(plan.price !== null && plan.price !== undefined ? String(plan.price) : "");
  const [currency, setCurrency] = useState(plan.currency || "NGN");
  const [validityDays, setValidityDays] = useState(String(plan.validityDays ?? 30));
  const [renewalPolicy, setRenewalPolicy] = useState(plan.renewalPolicy || "UNCONFIRMED");
  const [demoOnly, setDemoOnly] = useState(Boolean(plan.demoOnly));
  const [displayOrder, setDisplayOrder] = useState(String(plan.displayOrder ?? 1));
  const [enabledStatus, setEnabledStatus] = useState<boolean>(Boolean(plan.enabled));
  const [formError, setFormError] = useState<string | null>(null);

  const [updatedByLabel] = useState<string>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("smartvoice_user");
        if (raw) {
          const parsed = JSON.parse(raw) as { displayName?: string; name?: string; email?: string };
          return parsed.displayName || parsed.name || parsed.email || "Administrator";
        }
      } catch {
        // ignore storage errors
      }
    }
    return "Administrator";
  });

  const updateMutation = useUpdateSubscriptionPlan();
  const enableMutation = useEnableSubscriptionPlan();

  const isSaving = updateMutation.isPending || enableMutation.isPending;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setFormError("Display Name is required.");
      return;
    }

    const parsedPrice = price.trim() === "" ? null : Number(price);
    const parsedValidity = Number(validityDays);
    const parsedOrder = Number(displayOrder) || 1;

    if (parsedPrice !== null && (isNaN(parsedPrice) || parsedPrice < 0)) {
      setFormError("Please enter a valid non-negative price.");
      return;
    }
    if (isNaN(parsedValidity) || parsedValidity < 1) {
      setFormError("Validity days must be at least 1.");
      return;
    }

    setFormError(null);
    try {
      await updateMutation.mutateAsync({
        tenantId,
        tenantOperatorId,
        productId,
        planId: plan.id,
        payload: {
          displayName: displayName.trim(),
          description: description.trim() || undefined,
          price: parsedPrice,
          currency,
          validityDays: parsedValidity,
          renewalPolicy,
          demoOnly,
          displayOrder: parsedOrder,
          version: plan.version,
        },
      });

      // If plan was disabled and user toggled it to Enabled, call EnablePlan endpoint
      if (enabledStatus && !plan.enabled) {
        await enableMutation.mutateAsync({
          tenantId,
          tenantOperatorId,
          productId,
          planId: plan.id,
        });
      }

      toast({
        variant: "success",
        title: "Subscription Plan Updated",
        description: `${displayName.trim()} (${plan.planCode}) changes have been saved.`,
      });
      router.push("/subscription-plans");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update subscription plan.";
      setFormError(msg);
      toast({
        variant: "error",
        title: "Update Failed",
        description: msg,
      });
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
        {/* Left: Plan Details */}
        <div className={`sv-rise ${card} space-y-5 p-6`} style={{ animationDelay: "70ms" }}>
          <div>
            <h2 className="text-base font-light text-slate-900 dark:text-white">Plan details</h2>
            <p className="mt-0.5 text-xs font-light text-slate-500 dark:text-slate-400">
              Modify the core information for this subscription plan.
            </p>
          </div>

          {formError && (
            <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Tenant, Operator, Product (read-only scope) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tenant <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                readOnly
                value={activeTenant?.name || tenantId}
                className={`${inputCls} cursor-not-allowed opacity-80`}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Operator <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                readOnly
                value={activeOperator?.operatorName || tenantOperatorId}
                className={`${inputCls} cursor-not-allowed opacity-80`}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Product <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                readOnly
                value={activeProduct?.name || productId}
                className={`${inputCls} cursor-not-allowed opacity-80`}
              />
            </div>
          </div>

          {/* Plan Code & Display Name */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Plan Code <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                readOnly
                value={plan.planCode}
                className={`${inputCls} ${mono} cursor-not-allowed opacity-80`}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Display Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
                className={inputCls}
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Description
            </label>
            <div className="relative">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value.slice(0, 200))}
                rows={3}
                maxLength={200}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 p-3 pb-6 text-xs text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:shadow-[0_0_0_4px_rgba(139,92,246,0.12)] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200"
              />
              <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-slate-400">
                {description.length} / 200
              </span>
            </div>
          </div>

          {/* Price, Currency, Validity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Price <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="300.00"
                className={`${inputCls} ${mono}`}
              />
            </div>

            <div>
              <label htmlFor="edit-currency" className="mb-1.5 block text-xs font-light text-slate-600 dark:text-slate-300">
                Currency <span className="text-rose-500">*</span>
              </label>
              <PlanDropdown
                id="edit-currency"
                value={currency}
                onChange={setCurrency}
                options={[
                  { value: "NGN", label: "NGN" },
                  { value: "USD", label: "USD" },
                  { value: "GHS", label: "GHS" },
                  { value: "KES", label: "KES" },
                ]}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Validity (Days) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                min="1"
                value={validityDays}
                onChange={(e) => setValidityDays(e.target.value)}
                required
                className={`${inputCls} ${mono}`}
              />
            </div>
          </div>

          {/* Renewal Policy, Demo Only, Display Order */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="edit-renewal" className="mb-1.5 flex items-center gap-1.5 text-xs font-light text-slate-600 dark:text-slate-300">
                Renewal Policy <span className="text-rose-500">*</span>
                <Info className="h-3.5 w-3.5 text-slate-400" />
              </label>
              <PlanDropdown
                id="edit-renewal"
                value={renewalPolicy}
                onChange={setRenewalPolicy}
                options={[
                  { value: "UNCONFIRMED", label: "Unconfirmed" },
                  { value: "AUTO_RENEW", label: "Auto Renew" },
                  { value: "MANUAL", label: "Manual" },
                ]}
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                Demo Only
                <Info className="h-3.5 w-3.5 text-slate-400" />
              </label>
              <div className="flex h-10 items-center gap-2.5">
                <button
                  type="button"
                  role="switch"
                  aria-checked={demoOnly}
                  onClick={() => setDemoOnly(!demoOnly)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    demoOnly ? "bg-violet-600" : "bg-slate-300 dark:bg-slate-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      demoOnly ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {demoOnly ? "Yes (No charge, demo subscription)" : "No (Billable)"}
                </span>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Display Order
              </label>
              <input
                type="number"
                min="1"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                className={`${inputCls} ${mono}`}
              />
            </div>
          </div>
        </div>

        {/* Right: Plan Status & System Information */}
        <div className="sv-rise space-y-6" style={{ animationDelay: "140ms" }}>
          {/* Plan Status */}
          <div className={`${card} p-6`}>
            <h2 className="text-base font-medium text-slate-900 dark:text-white">Plan Status</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Control whether this plan is available for subscription.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEnabledStatus(true)}
                className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-xs font-medium transition-all ${
                  enabledStatus
                    ? "border-violet-500 bg-violet-50/70 text-violet-800 shadow-sm dark:border-violet-400 dark:bg-violet-500/15 dark:text-violet-200"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-slate-400"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Enabled
              </button>

              <button
                type="button"
                onClick={() => setEnabledStatus(false)}
                disabled={plan.enabled}
                title={plan.enabled ? "Enabled plans cannot be disabled from this endpoint" : "Keep disabled"}
                className={`flex h-11 items-center justify-center gap-2 rounded-xl border text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                  !enabledStatus
                    ? "border-slate-400 bg-slate-100 text-slate-800 dark:border-white/20 dark:bg-white/[0.08] dark:text-white"
                    : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 dark:border-white/[0.08] dark:bg-white/[0.02] dark:text-slate-400"
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-slate-400" />
                Disabled
              </button>
            </div>
          </div>

          {/* System Information */}
          <div className={`${card} p-6`}>
            <h2 className="text-base font-medium text-slate-900 dark:text-white">System Information</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Read-only details for this plan.
            </p>

            <div className="mt-4 divide-y divide-slate-100 text-xs dark:divide-white/[0.06]">
              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Layers className="h-3.5 w-3.5" /> Version
                </span>
                <span className={`rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300 ${mono}`}>
                  v{plan.version}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <ShieldCheck className="h-3.5 w-3.5" /> Status
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    plan.enabled
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300"
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${plan.enabled ? "bg-emerald-500" : "bg-slate-400"}`} />
                  {plan.enabled ? "Enabled" : "Disabled"}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5" /> Created
                </span>
                <span className="text-slate-700 dark:text-slate-300">
                  {new Date(plan.createdAt).toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5" /> Last Updated
                </span>
                <span className="text-slate-700 dark:text-slate-300">
                  {new Date(plan.updatedAt).toLocaleString()}
                </span>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <User className="h-3.5 w-3.5" /> Updated By
                </span>
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {updatedByLabel}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className={`sv-rise ${card} flex items-center justify-end gap-3 px-6 py-4`} style={{ animationDelay: "200ms" }}>
        <Link
          href="/subscription-plans"
          className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 active:scale-[0.98] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isSaving}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-violet-500 to-violet-600 px-5 text-xs font-medium text-white shadow-[0_10px_22px_-8px_rgba(109,40,217,0.65)] transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {isSaving ? "Saving…" : "Save Changes"}
        </button>
      </div>
    </form>
  );
}

function EditPlanContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();

  const { data: tenants = [] } = useTenants();
  const effectiveTenantId = searchParams.get("tenantId") || tenants[0]?.id || "";

  const { data: tenantOperators = [] } = useTenantOperators(effectiveTenantId);
  const effectiveOperatorId =
    searchParams.get("tenantOperatorId") || tenantOperators[0]?.id || "";

  const { data: products = [] } = useProducts();
  const effectiveProductId = searchParams.get("productId") || products[0]?.id || "";

  const { data: plans = [], isLoading } = useSubscriptionPlans(
    effectiveTenantId,
    effectiveOperatorId,
    effectiveProductId
  );

  const plan = plans.find((p) => p.id === params.id);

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
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-20 -top-20 h-[520px] w-[520px] bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.08),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(124,58,237,0.15),transparent_65%)]" />
      </div>

      <div className="relative flex flex-col gap-6 p-5 sm:p-6 lg:p-8">
        {/* Top Banner */}
        <header className={`sv-rise ${card} flex items-center justify-between gap-4 px-6 py-5`}>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 ring-1 ring-inset ring-violet-600/15 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-400/20">
              <Layers className="h-3.5 w-3.5" />
              Plan management
            </span>
            <h1 className="mt-2.5 text-2xl font-light tracking-tight text-slate-900 sm:text-[28px] dark:text-white">
              Edit Subscription <span className="text-violet-600 dark:text-violet-400">Plan</span>
            </h1>
            <p className="mt-1 text-[13px] font-light text-slate-500 dark:text-slate-400">
              Update the details, pricing and behavior of an existing subscription plan.
            </p>
          </div>

          <WaveformGraphic />
        </header>

        {isLoading ? (
          <div className={`${card} flex h-64 flex-col items-center justify-center gap-3 text-slate-400`}>
            <Loader2 className="h-7 w-7 animate-spin text-violet-500" />
            <p className="text-xs">Loading subscription plan…</p>
          </div>
        ) : !plan ? (
          <div className={`${card} flex flex-col items-center justify-center p-12 text-center`}>
            <AlertCircle className="h-8 w-8 text-amber-500" />
            <h3 className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
              Subscription plan not found
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              The plan may have been removed or belongs to a different tenant/operator/product scope.
            </p>
            <Link
              href="/subscription-plans"
              className="mt-4 inline-flex h-9 items-center rounded-xl bg-violet-600 px-4 text-xs font-medium text-white hover:bg-violet-500"
            >
              Back to Subscription Plans
            </Link>
          </div>
        ) : (
          <EditPlanForm
            plan={plan}
            tenantId={plan.tenantId || effectiveTenantId}
            tenantOperatorId={plan.tenantOperatorId || effectiveOperatorId}
            productId={plan.productId || effectiveProductId}
          />
        )}
      </div>
    </div>
  );
}

export default function EditSubscriptionPlanPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-violet-500" />
        </div>
      }
    >
      <EditPlanContent />
    </Suspense>
  );
}

