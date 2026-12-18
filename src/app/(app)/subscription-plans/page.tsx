"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Edit3,
  Layers,
  LayoutGrid,
  Loader2,
  Package,
  Plus,
  Power,
  RefreshCw,
  Search,
  Sparkles,
  Table2,
  Tag,
} from "lucide-react";

import { useTenants } from "@/hooks/use-tenants";
import {
  useConfigureOperatorCapability,
  useTenantOperatorCapabilities,
  useTenantOperators,
} from "@/hooks/use-operators";
import {
  useAssignProductToOperator,
  useProductCapabilityRequirements,
  useProducts,
  useTenantOperatorAssignedProducts,
} from "@/hooks/use-products";
import {
  useEnableSubscriptionPlan,
  useSubscriptionPlans,
} from "@/hooks/use-subscription-plans";
import { useToast } from "@/components/toast";
import { PlanDropdown } from "@/components/plan-dropdown";
import type { SubscriptionPlan } from "@/types/subscription-plan";

const mono = "font-mono";
const card =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";

const control =
  "h-10 rounded-lg border border-slate-200 bg-slate-50/70 text-[13px] font-light text-slate-700 outline-none transition-all duration-200 " +
  "hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:shadow-[0_0_0_4px_rgba(139,92,246,0.12)] " +
  "dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-violet-500 dark:focus:bg-white/[0.05]";

function WaveformGraphic() {
  const heights = [14, 24, 38, 20, 48, 32, 56, 40, 26, 52, 34, 60, 42, 24, 46, 28, 18, 36, 22, 12];
  return (
    <svg
      viewBox="0 0 220 72"
      className="hidden h-16 w-48 shrink-0 sm:block"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sv-plan-wave" x1="0" y1="0" x2="220" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.35" />
          <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {heights.map((h, i) => {
        const x = 6 + i * 10.5;
        const y = (72 - h) / 2;
        return (
          <rect
            key={i}
            x={x}
            y={y}
            width="4"
            height={h}
            rx="2"
            fill="url(#sv-plan-wave)"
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

function formatPrice(price: number | null, currency: string) {
  if (price === null || price === undefined) {
    return "Not set";
  }
  return `${currency || "NGN"} ${Number(price).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatRenewalPolicy(policy: string) {
  const p = (policy || "UNCONFIRMED").toUpperCase();
  if (p === "AUTO_RENEW") return "Auto Renew";
  if (p === "MANUAL") return "Manual";
  return "Unconfirmed";
}

export default function SubscriptionPlansPage() {
  const { toast } = useToast();

  // Context selectors: Tenant -> TenantOperator -> Product
  const { data: tenants = [] } = useTenants();
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const effectiveTenantId = selectedTenantId || tenants[0]?.id || "";

  const { data: tenantOperators = [] } = useTenantOperators(effectiveTenantId);
  const [selectedTenantOperatorId, setSelectedTenantOperatorId] = useState("");
  const effectiveTenantOperatorId = tenantOperators.some((op) => op.id === selectedTenantOperatorId)
    ? selectedTenantOperatorId
    : tenantOperators[0]?.id || "";

  const { data: products = [] } = useProducts();
  const {
    data: assignedProducts = [],
    isLoading: assignedLoading,
  } = useTenantOperatorAssignedProducts(effectiveTenantId, effectiveTenantOperatorId);
  const assignProductMutation = useAssignProductToOperator();
  const configureCapabilityMutation = useConfigureOperatorCapability();

  const [selectedProductId, setSelectedProductId] = useState("");
  const effectiveProductId =
    selectedProductId || assignedProducts[0]?.productId || products[0]?.id || "";

  const isProductAssigned =
    assignedLoading || assignedProducts.some((ap) => ap.productId === effectiveProductId);

  const { data: productRequirements = [] } = useProductCapabilityRequirements(
    !isProductAssigned ? effectiveProductId : undefined
  );
  const { data: operatorCapabilities = [] } = useTenantOperatorCapabilities(
    effectiveTenantId,
    !isProductAssigned ? effectiveTenantOperatorId : undefined
  );

  const missingCapabilities = useMemo(() => {
    return productRequirements
      .filter((req) => req.mandatory)
      .map((req) => req.capabilityCode)
      .filter(
        (code) =>
          !operatorCapabilities.some((cap) => cap.capabilityCode === code && cap.enabled)
      );
  }, [productRequirements, operatorCapabilities]);

  const activeTenant = tenants.find((t) => t.id === effectiveTenantId);
  const activeOperator = tenantOperators.find((o) => o.id === effectiveTenantOperatorId);
  const activeProduct = products.find((p) => p.id === effectiveProductId);

  // Plans query — only fetch when the selected product is assigned to the tenant-operator
  const {
    data: plans = [],
    isLoading,
    isError,
    error,
    isFetching,
    refetch,
  } = useSubscriptionPlans(
    effectiveTenantId,
    effectiveTenantOperatorId,
    isProductAssigned && !assignedLoading ? effectiveProductId : undefined
  );

  const handleQuickAssignProduct = async () => {
    if (!effectiveTenantId || !effectiveTenantOperatorId || !effectiveProductId) return;
    try {
      // Configure any missing mandatory operator capabilities first
      for (const capCode of missingCapabilities) {
        const capConfig: Record<string, unknown> = { environment: "SIMULATOR" };
        if (capCode === "CHARGING") {
          capConfig.currency = "NGN";
          capConfig.chargingModel = "PREPAID";
        } else if (capCode === "CRBT_PROVISIONING") {
          capConfig.supportsExpiry = true;
          capConfig.supportsActivation = true;
          capConfig.supportsDeactivation = true;
        } else if (capCode === "USSD") {
          capConfig.protocol = "HTTP";
          capConfig.maxConcurrentSessions = 1000;
          capConfig.sessionTimeoutSeconds = 120;
        } else if (capCode === "SMS") {
          capConfig.provider = "SIMULATED_SMS";
          capConfig.deliveryReceiptEnabled = true;
        }

        await configureCapabilityMutation.mutateAsync({
          tenantId: effectiveTenantId,
          operatorTenantId: effectiveTenantOperatorId,
          capability: capCode,
          payload: {
            enabled: true,
            configuration: capConfig,
          },
        });
      }

      await assignProductMutation.mutateAsync({
        tenantId: effectiveTenantId,
        tenantOperatorId: effectiveTenantOperatorId,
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
      toast({
        variant: "success",
        title: "Product Assigned",
        description: `${activeProduct?.name || "Product"} is now assigned to ${activeOperator?.operatorName || "this operator"}.`,
      });
    } catch (err: unknown) {
      toast({
        variant: "error",
        title: "Assignment Failed",
        description: err instanceof Error ? err.message : "Could not assign product to operator.",
      });
    }
  };

  const enableMutation = useEnableSubscriptionPlan();
  const [enablingId, setEnablingId] = useState<string | null>(null);

  // Filters & View Mode
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ENABLED" | "DISABLED">("ALL");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

  const sortedAndFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...plans]
      .sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
      .filter((plan) => {
        if (statusFilter === "ENABLED" && !plan.enabled) return false;
        if (statusFilter === "DISABLED" && plan.enabled) return false;
        if (!q) return true;
        return (
          plan.displayName.toLowerCase().includes(q) ||
          plan.planCode.toLowerCase().includes(q) ||
          (plan.description || "").toLowerCase().includes(q)
        );
      });
  }, [plans, query, statusFilter]);

  const stats = useMemo(() => {
    const total = plans.length;
    const enabled = plans.filter((p) => p.enabled).length;
    const demoOnly = plans.filter((p) => p.demoOnly).length;
    const priced = plans.filter((p) => p.price !== null && p.price !== undefined);
    const avgPrice =
      priced.length > 0
        ? priced.reduce((acc, p) => acc + Number(p.price || 0), 0) / priced.length
        : 0;
    return { total, enabled, demoOnly, avgPrice };
  }, [plans]);

  const scopeQuery = new URLSearchParams({
    ...(effectiveTenantId ? { tenantId: effectiveTenantId } : {}),
    ...(effectiveTenantOperatorId ? { tenantOperatorId: effectiveTenantOperatorId } : {}),
    ...(effectiveProductId ? { productId: effectiveProductId } : {}),
  }).toString();

  const handleEnable = async (plan: SubscriptionPlan) => {
    setEnablingId(plan.id);
    try {
      await enableMutation.mutateAsync({
        tenantId: plan.tenantId || effectiveTenantId,
        tenantOperatorId: plan.tenantOperatorId || effectiveTenantOperatorId,
        productId: plan.productId || effectiveProductId,
        planId: plan.id,
      });
      toast({
        variant: "success",
        title: "Plan Enabled",
        description: `${plan.displayName} (${plan.planCode}) is now active for subscriptions.`,
      });
    } catch (err: unknown) {
      toast({
        variant: "error",
        title: "Enable Failed",
        description: err instanceof Error ? err.message : "Could not enable subscription plan.",
      });
    } finally {
      setEnablingId(null);
    }
  };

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
        <header className={`sv-rise ${card} flex flex-wrap items-center justify-between gap-4 px-6 py-5`}>
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-medium text-violet-700 ring-1 ring-inset ring-violet-600/15 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-400/20">
              <Layers className="h-3.5 w-3.5" />
              Plan management
            </span>
            <h1 className="mt-2.5 text-2xl font-light tracking-tight text-slate-900 sm:text-[28px] dark:text-white">
              Subscription <span className="text-violet-600 dark:text-violet-400">Plans</span>
            </h1>
            <p className="mt-1 text-[13px] font-light text-slate-500 dark:text-slate-400">
              Configure pricing tiers, validity periods, renewal policies, and activation status per tenant, operator, and product.
            </p>
          </div>

          <div className="flex items-center gap-5">
            <WaveformGraphic />
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
                title="Refresh plans"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-slate-400 ${isFetching ? "animate-spin" : ""}`} />
              </button>
              <Link
                href={`/subscription-plans/create${scopeQuery ? `?${scopeQuery}` : ""}`}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-b from-violet-500 to-violet-600 px-4 text-xs font-medium text-white shadow-[0_10px_22px_-8px_rgba(109,40,217,0.65)] transition-all hover:brightness-110 active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" />
                Create Plan
              </Link>
            </div>
          </div>
        </header>

        {/* Metrics */}
        <div className="sv-rise grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" style={{ animationDelay: "60ms" }}>
          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Configured Plans</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-500">
                <Layers className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">
              {isLoading ? "…" : stats.total}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {activeProduct ? activeProduct.name : "Select a product"}
            </p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Enabled Plans</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10 text-teal-500">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">
              {isLoading ? "…" : stats.enabled}
            </p>
            <p className="mt-1 text-[11px] text-teal-500">Available for subscriber checkout</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Demo-Only Plans</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500">
                <Sparkles className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">
              {isLoading ? "…" : stats.demoOnly}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">No-charge sandbox / trial tiers</p>
          </div>

          <div className={`p-4 ${card}`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Average Plan Price</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500">
                <CreditCard className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-2 text-2xl font-light text-slate-900 dark:text-white">
              {isLoading ? "…" : plans.length === 0 ? "—" : `${plans[0]?.currency || "NGN"} ${stats.avgPrice.toFixed(2)}`}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">Across priced plans</p>
          </div>
        </div>

        {/* Scope & Filter Toolbar */}
        <section className={`sv-rise p-4 ${card}`} style={{ animationDelay: "120ms" }}>
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative min-w-[210px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by plan name or code…"
                className={`${control} w-full pl-9 pr-3`}
              />
            </div>

            {/* Tenant */}
            <PlanDropdown
              value={effectiveTenantId}
              onChange={setSelectedTenantId}
              options={tenants.map((t) => ({ value: t.id, label: `${t.name} (${t.tenantCode})` }))}
              placeholder="No tenants"
              disabled={tenants.length === 0}
              icon={<Building2 className="h-3.5 w-3.5 text-slate-400" />}
              triggerClassName="h-10 min-w-[190px]"
              ariaLabel="Select tenant"
            />

            {/* Operator */}
            <PlanDropdown
              value={effectiveTenantOperatorId}
              onChange={setSelectedTenantOperatorId}
              options={tenantOperators.map((op) => ({
                value: op.id,
                label: `${op.operatorName} (${op.operatorCode})`,
              }))}
              placeholder="No assigned operators"
              disabled={tenantOperators.length === 0}
              icon={<Layers className="h-3.5 w-3.5 text-violet-500" />}
              triggerClassName="h-10 min-w-[190px]"
              ariaLabel="Select operator"
            />

            {/* Product */}
            <PlanDropdown
              value={effectiveProductId}
              onChange={setSelectedProductId}
              options={products.map((p) => {
                const assigned = assignedProducts.some((ap) => ap.productId === p.id);
                return {
                  value: p.id,
                  label: assigned
                    ? `${p.name} (${p.productCode})`
                    : `${p.name} (${p.productCode}) — Not assigned`,
                };
              })}
              placeholder="No products"
              disabled={products.length === 0}
              icon={<Package className="h-3.5 w-3.5 text-indigo-500" />}
              triggerClassName="h-10 min-w-[180px]"
              ariaLabel="Select product"
            />

            {/* Status filter */}
            <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/70 p-1 dark:border-white/[0.08] dark:bg-white/[0.02]">
              {(["ALL", "ENABLED", "DISABLED"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${statusFilter === st
                      ? "bg-white text-violet-700 shadow-sm dark:bg-violet-500/20 dark:text-violet-300"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                    }`}
                >
                  {st === "ALL" ? "All" : st === "ENABLED" ? "Enabled" : "Disabled"}
                </button>
              ))}
            </div>

            {/* View mode toggle: Cards vs Table */}
            <div
              role="group"
              aria-label="View mode"
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50/70 p-1 dark:border-white/[0.08] dark:bg-white/[0.02]"
            >
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                aria-pressed={viewMode === "cards"}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  viewMode === "cards"
                    ? "bg-white text-violet-700 shadow-sm dark:bg-violet-500/20 dark:text-violet-300"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
                title="Card View"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-pressed={viewMode === "table"}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  viewMode === "table"
                    ? "bg-white text-violet-700 shadow-sm dark:bg-violet-500/20 dark:text-violet-300"
                    : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
                title="Table View"
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </button>
            </div>
          </div>
        </section>

        {/* Plans Grid */}
        {!effectiveTenantId || !effectiveTenantOperatorId || !effectiveProductId ? (
          <div className={`${card} flex flex-col items-center justify-center p-12 text-center`}>
            <Layers className="h-10 w-10 text-slate-300 dark:text-slate-600" />
            <h3 className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
              Select Tenant, Operator &amp; Product
            </h3>
            <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
              Subscription plans are scoped to a tenant, an assigned operator, and a product. Choose all three above to view or create plans.
            </p>
          </div>
        ) : !assignedLoading && !isProductAssigned ? (
          <div className={`${card} sv-rise flex flex-col items-center justify-center border-dashed p-12 text-center`}>
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-300">
              <Package className="h-7 w-7 stroke-[1.6]" />
            </div>
            <h3 className="mt-4 text-sm font-light text-slate-900 dark:text-white">
              Product not assigned to {activeOperator?.operatorName || "this operator"}
            </h3>
            <p className="mt-1.5 max-w-md text-xs font-light leading-relaxed text-slate-500 dark:text-slate-400">
              Subscription plans require an operator-product assignment. Assign{" "}
              <strong className="font-medium text-slate-700 dark:text-slate-200">{activeProduct?.name}</strong> to{" "}
              <strong className="font-medium text-slate-700 dark:text-slate-200">{activeOperator?.operatorName}</strong>{" "}
              ({activeTenant?.tenantCode}) first to view or create plans.
            </p>
            {missingCapabilities.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                <span className="text-[11px] text-amber-700 dark:text-amber-300">Missing capabilities to enable:</span>
                {missingCapabilities.map((cap) => (
                  <span
                    key={cap}
                    className={`rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 ${mono}`}
                  >
                    {cap}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleQuickAssignProduct}
                disabled={assignProductMutation.isPending || configureCapabilityMutation.isPending}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-medium text-white shadow-sm transition-all hover:bg-violet-500 active:scale-[0.98] disabled:opacity-50"
              >
                {assignProductMutation.isPending || configureCapabilityMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
                {configureCapabilityMutation.isPending
                  ? "Configuring capabilities…"
                  : assignProductMutation.isPending
                    ? "Assigning…"
                    : missingCapabilities.length > 0
                      ? "Enable Capabilities & Assign Product"
                      : "Assign Product Now"}
              </button>
              <Link
                href="/catalogue"
                className="inline-flex h-9 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06]"
              >
                Open Product Catalogue
              </Link>
            </div>
          </div>
        ) : isLoading || assignedLoading ? (
          <div className={`${card} sv-rise flex h-72 flex-col items-center justify-center p-8 text-center`}>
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
                <Layers className="h-4 w-4 animate-pulse text-violet-600 dark:text-violet-400" />
              </div>
            </div>
            <h4 className="mt-5 text-sm font-light tracking-tight text-slate-800 dark:text-slate-200">
              Loading Subscription Plans
            </h4>
            <p className="mt-1 text-xs font-light text-slate-400 dark:text-slate-500">
              Retrieving pricing tiers, validity rules, and renewal policies…
            </p>
          </div>
        ) : isError ? (
          <div className={`${card} sv-rise flex h-72 flex-col items-center justify-center p-8 text-center`}>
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
              Unable to load subscription plans
            </h4>
            <p className="mt-1 max-w-md text-xs font-light text-slate-500 dark:text-slate-400">
              {error instanceof Error ? error.message : "An unexpected error occurred while fetching plans."}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-medium text-white shadow-sm transition-all hover:bg-violet-500 active:scale-[0.98]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </button>
          </div>
        ) : sortedAndFiltered.length === 0 ? (
          <div className={`${card} flex flex-col items-center justify-center border-dashed p-12 text-center`}>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300">
              <Tag className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-sm font-medium text-slate-900 dark:text-white">
              {plans.length === 0 ? "No subscription plans yet" : "No plans match your filters"}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {plans.length === 0
                ? `Create the first subscription plan for ${activeProduct?.name || "this product"} on ${activeOperator?.operatorName || "this operator"}.`
                : "Try clearing your search query or switching the status filter."}
            </p>
            <Link
              href={`/subscription-plans/create${scopeQuery ? `?${scopeQuery}` : ""}`}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-medium text-white shadow-sm hover:bg-violet-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Create Plan
            </Link>
          </div>
        ) : viewMode === "table" ? (
          <section className={`sv-rise overflow-hidden ${card}`}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-white/[0.06] dark:bg-white/[0.02]">
                    <th scope="col" className={`px-5 py-3 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 ${mono}`}>
                      Plan
                    </th>
                    <th scope="col" className={`px-5 py-3 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 ${mono}`}>
                      Price
                    </th>
                    <th scope="col" className={`px-5 py-3 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 ${mono}`}>
                      Validity
                    </th>
                    <th scope="col" className={`px-5 py-3 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 ${mono}`}>
                      Renewal Policy
                    </th>
                    <th scope="col" className={`px-5 py-3 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 ${mono}`}>
                      Mode
                    </th>
                    <th scope="col" className={`px-5 py-3 text-left text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 ${mono}`}>
                      Status
                    </th>
                    <th scope="col" className={`px-5 py-3 text-right text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 ${mono}`}>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {sortedAndFiltered.map((plan) => (
                    <tr
                      key={plan.id}
                      className="transition-colors hover:bg-violet-50/30 dark:hover:bg-white/[0.02]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-600/10 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/20">
                            <Tag className="h-4 w-4" />
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-medium text-slate-900 dark:text-white">
                                {plan.displayName}
                              </span>
                              <span className={`rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-white/[0.06] dark:text-slate-400 ${mono}`}>
                                v{plan.version}
                              </span>
                            </div>
                            <p className={`mt-0.5 text-[11px] text-violet-600 dark:text-violet-400 ${mono}`}>
                              {plan.planCode} &bull; Order #{plan.displayOrder}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className={`px-5 py-4 text-xs font-medium text-slate-900 dark:text-white ${mono}`}>
                        {formatPrice(plan.price, plan.currency)}
                      </td>

                      <td className="px-5 py-4 text-xs font-light text-slate-700 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {plan.validityDays} days
                        </span>
                      </td>

                      <td className="px-5 py-4 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        {formatRenewalPolicy(plan.renewalPolicy)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${
                            plan.demoOnly
                              ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                              : "bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300"
                          }`}
                        >
                          {plan.demoOnly ? "Demo Only" : "Billable"}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                            plan.enabled
                              ? "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300"
                              : "bg-slate-100 text-slate-500 dark:bg-white/[0.05] dark:text-slate-400"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              plan.enabled
                                ? "bg-teal-400 shadow-[0_0_6px_rgba(45,212,191,0.9)]"
                                : "bg-slate-400"
                            }`}
                          />
                          {plan.enabled ? "Enabled" : "Disabled"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {!plan.enabled && (
                            <button
                              type="button"
                              onClick={() => handleEnable(plan)}
                              disabled={enablingId === plan.id}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 text-xs font-medium text-teal-700 hover:bg-teal-100 disabled:opacity-50 dark:border-teal-900/40 dark:bg-teal-500/10 dark:text-teal-300 dark:hover:bg-teal-500/20"
                            >
                              {enablingId === plan.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Power className="h-3.5 w-3.5" />
                              )}
                              Enable
                            </button>
                          )}

                          <Link
                            href={`/subscription-plans/${plan.id}/edit?tenantId=${plan.tenantId || effectiveTenantId}&tenantOperatorId=${plan.tenantOperatorId || effectiveTenantOperatorId}&productId=${plan.productId || effectiveProductId}`}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:bg-white/[0.06]"
                          >
                            <Edit3 className="h-3.5 w-3.5 text-violet-500" />
                            Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {sortedAndFiltered.map((plan, i) => (
              <article
                key={plan.id}
                className={`sv-rise ${card} group relative flex flex-col justify-between overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-violet-400/50 hover:shadow-[0_14px_34px_-16px_rgba(124,58,237,0.3)]`}
                style={{ animationDelay: `${140 + i * 55}ms` }}
              >
                {/* Top accent strip */}
                <div
                  aria-hidden="true"
                  className={`h-1 w-full ${plan.enabled
                      ? "bg-gradient-to-r from-violet-500 via-indigo-500 to-teal-400"
                      : "bg-slate-200 dark:bg-white/[0.08]"
                    }`}
                />

                <div className="p-5">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-inset ring-violet-600/10 dark:bg-violet-500/15 dark:text-violet-300 dark:ring-violet-400/20">
                        <Tag className="h-4 w-4" />
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-medium text-slate-900 dark:text-white">
                            {plan.displayName}
                          </h3>
                          <span className={`rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500 dark:bg-white/[0.06] dark:text-slate-400 ${mono}`}>
                            v{plan.version}
                          </span>
                        </div>
                        <p className={`mt-0.5 text-[11px] font-medium text-violet-600 dark:text-violet-400 ${mono}`}>
                          {plan.planCode} &bull; Order #{plan.displayOrder}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${plan.enabled
                          ? "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-300"
                          : "bg-slate-100 text-slate-500 dark:bg-white/[0.05] dark:text-slate-400"
                        }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${plan.enabled
                            ? "bg-teal-400 shadow-[0_0_6px_rgba(45,212,191,0.9)]"
                            : "bg-slate-400"
                          }`}
                      />
                      {plan.enabled ? "Enabled" : "Disabled"}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="mt-4 min-h-[38px] text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {plan.description || "No description provided."}
                  </p>

                  {/* Price & Specs */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-white/[0.05] dark:bg-white/[0.02]">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">Price</span>
                      <p className={`mt-0.5 text-sm font-semibold text-slate-900 dark:text-white ${mono}`}>
                        {formatPrice(plan.price, plan.currency)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">Validity</span>
                      <p className="mt-0.5 flex items-center gap-1 text-sm font-medium text-slate-800 dark:text-slate-200">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        {plan.validityDays} days
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">Renewal Policy</span>
                      <p className="mt-0.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                        {formatRenewalPolicy(plan.renewalPolicy)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">Demo Only</span>
                      <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                        {plan.demoOnly ? "Yes (No charge)" : "No (Billable)"}
                      </p>
                    </div>
                  </div>

                  {/* Scope footer info */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                    <span>{activeTenant?.tenantCode || "Tenant"}</span>
                    <span>&bull;</span>
                    <span>{activeOperator?.operatorName || "Operator"}</span>
                    <span>&bull;</span>
                    <span>{activeProduct?.name || "Product"}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-3 dark:border-white/[0.06] dark:bg-white/[0.015]">
                  <span className="text-[11px] text-slate-400">
                    Updated {new Date(plan.updatedAt).toLocaleDateString()}
                  </span>

                  <div className="flex items-center gap-2">
                    {!plan.enabled && (
                      <button
                        type="button"
                        onClick={() => handleEnable(plan)}
                        disabled={enablingId === plan.id}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 text-xs font-medium text-teal-700 hover:bg-teal-100 disabled:opacity-50 dark:border-teal-900/40 dark:bg-teal-500/10 dark:text-teal-300 dark:hover:bg-teal-500/20"
                      >
                        {enablingId === plan.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Power className="h-3.5 w-3.5" />
                        )}
                        Enable
                      </button>
                    )}

                    <Link
                      href={`/subscription-plans/${plan.id}/edit?tenantId=${plan.tenantId || effectiveTenantId}&tenantOperatorId=${plan.tenantOperatorId || effectiveTenantOperatorId}&productId=${plan.productId || effectiveProductId}`}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:bg-white/[0.06]"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-violet-500" />
                      Edit
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

