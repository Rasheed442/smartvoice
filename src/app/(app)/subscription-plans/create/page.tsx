"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import {
  AlertCircle,
  Building2,
  Calendar,
  Gift,
  Info,
  Layers,
  Loader2,
  Music,
  Package,
  RefreshCw,
  Tag,
} from "lucide-react";

import { useTenants } from "@/hooks/use-tenants";
import { useTenantOperators } from "@/hooks/use-operators";
import {
  useAssignProductToOperator,
  useProducts,
  useTenantOperatorAssignedProducts,
} from "@/hooks/use-products";
import { useCreateSubscriptionPlan } from "@/hooks/use-subscription-plans";
import { useToast } from "@/components/toast";
import { PlanDropdown } from "@/components/plan-dropdown";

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
        <linearGradient id="sv-create-wave" x1="0" y1="0" x2="220" y2="0" gradientUnits="userSpaceOnUse">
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
            fill="url(#sv-create-wave)"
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

function CreatePlanContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const { data: tenants = [] } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState(searchParams.get("tenantId") || "");
  const effectiveTenantId = selectedTenantId || tenants[0]?.id || "";

  const { data: tenantOperators = [] } = useTenantOperators(effectiveTenantId);
  const [selectedOperatorId, setSelectedOperatorId] = useState(
    searchParams.get("tenantOperatorId") || ""
  );
  const effectiveOperatorId = tenantOperators.some((op) => op.id === selectedOperatorId)
    ? selectedOperatorId
    : tenantOperators[0]?.id || "";

  const { data: products = [] } = useProducts();
  const { data: assignedProducts = [], isLoading: assignedLoading } =
    useTenantOperatorAssignedProducts(effectiveTenantId, effectiveOperatorId);
  const assignProductMutation = useAssignProductToOperator();

  const [selectedProductId, setSelectedProductId] = useState(searchParams.get("productId") || "");
  const effectiveProductId =
    selectedProductId || assignedProducts[0]?.productId || products[0]?.id || "";
  const isProductAssigned =
    assignedLoading || assignedProducts.some((ap) => ap.productId === effectiveProductId);

  const activeTenant = tenants.find((t) => t.id === effectiveTenantId);
  const activeOperator = tenantOperators.find((o) => o.id === effectiveOperatorId);
  const activeProduct = products.find((p) => p.id === effectiveProductId);

  // Form fields (start empty — no dummy pre-filled data)
  const [planCode, setPlanCode] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("NGN");
  const [validityDays, setValidityDays] = useState("");
  const [renewalPolicy, setRenewalPolicy] = useState("UNCONFIRMED");
  const [demoOnly, setDemoOnly] = useState(false);
  const [displayOrder, setDisplayOrder] = useState("1");
  const [formError, setFormError] = useState<string | null>(null);

  const createMutation = useCreateSubscriptionPlan();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTenantId || !effectiveOperatorId || !effectiveProductId) {
      setFormError("Please select a Tenant, Operator, and Product.");
      return;
    }
    if (!planCode.trim() || !displayName.trim()) {
      setFormError("Plan Code and Display Name are required.");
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
      // Ensure operator-product assignment exists before creating a plan
      if (!isProductAssigned) {
        await assignProductMutation.mutateAsync({
          tenantId: effectiveTenantId,
          tenantOperatorId: effectiveOperatorId,
          payload: {
            productId: effectiveProductId,
            configuration: {
              environment: "SIMULATOR",
              enabledChannels: ["USSD"],
              supportsTextInput: true,
              supportsVoiceInput: true,
            },
          },
        });
      }

      await createMutation.mutateAsync({
        tenantId: effectiveTenantId,
        tenantOperatorId: effectiveOperatorId,
        productId: effectiveProductId,
        payload: {
          planCode: planCode.trim().toUpperCase(),
          displayName: displayName.trim(),
          description: description.trim() || undefined,
          price: parsedPrice,
          currency,
          validityDays: parsedValidity,
          renewalPolicy,
          demoOnly,
          displayOrder: parsedOrder,
          version: 0,
        },
      });

      toast({
        variant: "success",
        title: "Subscription Plan Created",
        description: `${displayName.trim()} (${planCode.trim().toUpperCase()}) has been created.`,
      });
      router.push("/subscription-plans");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create subscription plan.";
      setFormError(msg);
      toast({
        variant: "error",
        title: "Creation Failed",
        description: msg,
      });
    }
  };

  const renewalLabel =
    renewalPolicy === "AUTO_RENEW"
      ? "Auto Renew"
      : renewalPolicy === "MANUAL"
        ? "Manual"
        : "Unconfirmed";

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
              Create Subscription <span className="text-violet-600 dark:text-violet-400">Plan</span>
            </h1>
            <p className="mt-1 text-[13px] font-light text-slate-500 dark:text-slate-400">
              Configure a new {activeProduct?.name || "product"} subscription plan with pricing, validity and renewal policy.
            </p>
          </div>

          <WaveformGraphic />
        </header>

        {/* Main 2-Column Form & Preview */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
          {/* Left: Plan Details Form */}
          <form onSubmit={handleSubmit} className={`sv-rise ${card} flex flex-col justify-between p-6`} style={{ animationDelay: "70ms" }}>
            <div className="space-y-5">
              <div>
                <h2 className="text-base font-light text-slate-900 dark:text-white">Plan details</h2>
                <p className="mt-0.5 text-xs font-light text-slate-500 dark:text-slate-400">
                  Define the key information for this subscription plan.
                </p>
              </div>

              {formError && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-400">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Tenant, Operator, Product */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="create-tenant" className="mb-1.5 block text-xs font-light text-slate-600 dark:text-slate-300">
                    Tenant <span className="text-rose-500">*</span>
                  </label>
                  <PlanDropdown
                    id="create-tenant"
                    value={effectiveTenantId}
                    onChange={setSelectedTenantId}
                    options={tenants.map((t) => ({ value: t.id, label: t.name }))}
                    placeholder="Select tenant"
                  />
                </div>

                <div>
                  <label htmlFor="create-operator" className="mb-1.5 block text-xs font-light text-slate-600 dark:text-slate-300">
                    Operator <span className="text-rose-500">*</span>
                  </label>
                  <PlanDropdown
                    id="create-operator"
                    value={effectiveOperatorId}
                    onChange={setSelectedOperatorId}
                    options={tenantOperators.map((op) => ({
                      value: op.id,
                      label: op.operatorName,
                    }))}
                    placeholder="No assigned operators"
                    disabled={tenantOperators.length === 0}
                  />
                </div>

                <div>
                  <label htmlFor="create-product" className="mb-1.5 block text-xs font-light text-slate-600 dark:text-slate-300">
                    Product <span className="text-rose-500">*</span>
                  </label>
                  <PlanDropdown
                    id="create-product"
                    value={effectiveProductId}
                    onChange={setSelectedProductId}
                    options={products.map((p) => {
                      const assigned = assignedProducts.some((ap) => ap.productId === p.id);
                      return {
                        value: p.id,
                        label: assigned ? p.name : `${p.name} (Not assigned)`,
                      };
                    })}
                    placeholder="Select product"
                  />
                </div>
              </div>

              {!assignedLoading && effectiveProductId && !isProductAssigned && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-amber-50/80 p-3 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-amber-300">
                  <span>
                    <strong>{activeProduct?.name}</strong> is not yet assigned to{" "}
                    <strong>{activeOperator?.operatorName}</strong>. Submitting will assign it automatically.
                  </span>
                </div>
              )}

              {/* Plan Code & Display Name */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    Plan Code <span className="text-rose-500">*</span>
                    <span title="Unique uppercase identifier e.g. WEEKLY, MONTHLY, QUATERLY">
                      <Info className="h-3.5 w-3.5 text-slate-400" />
                    </span>
                  </label>
                  <input
                    type="text"
                    value={planCode}
                    onChange={(e) => setPlanCode(e.target.value.toUpperCase())}
                    placeholder="WEEKLY"
                    required
                    className={`${inputCls} ${mono} uppercase`}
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
                    placeholder="Weekly Plan"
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
                    onChange={(e) => setDescription(e.target.value.slice(0, 160))}
                    rows={3}
                    maxLength={160}
                    placeholder="7-day NameTune subscription with personalised caller tune."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/70 p-3 pb-6 text-xs text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:shadow-[0_0_0_4px_rgba(139,92,246,0.12)] dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200"
                  />
                  <span className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-slate-400">
                    {description.length} / 160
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
                    placeholder="100.00"
                    className={`${inputCls} ${mono}`}
                  />
                </div>

                <div>
                  <label htmlFor="create-currency" className="mb-1.5 block text-xs font-light text-slate-600 dark:text-slate-300">
                    Currency <span className="text-rose-500">*</span>
                  </label>
                  <PlanDropdown
                    id="create-currency"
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
                    Validity <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative flex items-center">
                    <input
                      type="number"
                      min="1"
                      value={validityDays}
                      onChange={(e) => setValidityDays(e.target.value)}
                      required
                      className={`${inputCls} pr-12 ${mono}`}
                    />
                    <span className="pointer-events-none absolute right-3 text-xs text-slate-400">days</span>
                  </div>
                </div>
              </div>

              {/* Renewal Policy, Demo Only, Display Order */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="create-renewal" className="mb-1.5 flex items-center gap-1.5 text-xs font-light text-slate-600 dark:text-slate-300">
                    Renewal Policy <span className="text-rose-500">*</span>
                    <Info className="h-3.5 w-3.5 text-slate-400" />
                  </label>
                  <PlanDropdown
                    id="create-renewal"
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
                      {demoOnly ? "Yes — No charge will be applied" : "No — Standard billing"}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    Display Order
                    <Info className="h-3.5 w-3.5 text-slate-400" />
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

            {/* Footer actions */}
            <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-5 dark:border-white/[0.06]">
              <Link
                href="/subscription-plans"
                className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-violet-500 to-violet-600 px-5 text-xs font-medium text-white shadow-[0_10px_22px_-8px_rgba(109,40,217,0.65)] transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-50"
              >
                {createMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Layers className="h-4 w-4" />
                )}
                {createMutation.isPending ? "Creating…" : "Create Plan"}
              </button>
            </div>
          </form>

          {/* Right: Live Plan Preview */}
          <aside className={`sv-rise ${card} h-fit p-6 transition-all duration-300`} style={{ animationDelay: "140ms" }}>
            <h2 className="text-base font-medium text-slate-900 dark:text-white">Plan Preview</h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              How this plan will appear in the system.
            </p>

            <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 dark:border-white/[0.06] dark:bg-white/[0.02]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                    <Music className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {displayName || "Untitled Plan"}
                    </h3>
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                      {description || "Subscription plan description"}
                    </p>
                  </div>
                </div>

                <span className={`rounded-md bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:bg-violet-500/20 dark:text-violet-300 ${mono}`}>
                  {planCode || "CODE"}
                </span>
              </div>

              <div className="mt-5 divide-y divide-slate-200/70 text-xs dark:divide-white/[0.06]">
                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <Tag className="h-3.5 w-3.5" /> Price
                  </span>
                  <span className={`font-semibold text-slate-900 dark:text-white ${mono}`}>
                    {price.trim() === "" ? "Not set" : `${currency} ${Number(price || 0).toFixed(2)}`}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <Calendar className="h-3.5 w-3.5" /> Validity
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {validityDays || "0"} days
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <RefreshCw className="h-3.5 w-3.5" /> Renewal Policy
                  </span>
                  <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                    {renewalLabel}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <Gift className="h-3.5 w-3.5" /> Demo Only
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      demoOnly
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                        : "bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${demoOnly ? "bg-emerald-500" : "bg-slate-400"}`} />
                    {demoOnly ? "Yes" : "No"}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <Package className="h-3.5 w-3.5" /> Product
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {activeProduct?.name || "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <Layers className="h-3.5 w-3.5" /> Operator
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {activeOperator?.operatorName || "—"}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                    <Building2 className="h-3.5 w-3.5" /> Tenant
                  </span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">
                    {activeTenant?.name || "—"}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function CreateSubscriptionPlanPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-64 items-center justify-center text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-violet-500" />
        </div>
      }
    >
      <CreatePlanContent />
    </Suspense>
  );
}

