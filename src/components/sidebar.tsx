"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "./Icon";
import { useTenants } from "@/hooks/use-tenants";
import { useOperators } from "@/hooks/use-operators";
import { useTotalSubscribers } from "@/hooks/use-subscribers";

type NavItem = {
  label: string;
  href: string;
  icon: IconName;
  badge?: string;
  soon?: boolean;
  children?: NavItem[];
};

const SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: "Platform",
    items: [
      { label: "Dashboard",    href: "/dashboard",   icon: "dashboard"   },
      { label: "Tenants",      href: "/tenants",     icon: "tenants"     },
      { label: "Operators",    href: "/operators",   icon: "operators"   },
      { label: "Connections",  href: "/connections", icon: "connections" },
      { label: "Products",     href: "/catalogue",   icon: "catalogue"   },
      { label: "USSD Simulator", href: "/ussd-simulator", icon: "phone" },
    ],
  },
  {
    title: "Commerce",
    items: [
      { label: "Subscriptions",      href: "/subscriptions",      icon: "subscriptions" },
      { label: "Subscription Plans", href: "/subscription-plans", icon: "catalogue"     },
      { label: "Transactions",       href: "/transactions",       icon: "sort",         soon: true },
    ],
  },
  {
    title: "Demo Access",
    items: [
      { label: "Demo Invitations",   href: "/demo-invitations",   icon: "wave"          },
    ],
  },
  {
    title: "Subscribers",
    items: [
      { label: "Subscribers", href: "/subscribers", icon: "subscribers" },
    ],
  },
  {
    title: "Media",
    items: [
      { label: "Music Catalogue", href: "/music-catalogue", icon: "catalogue" },
      { label: "Media Jobs",    href: "/media-jobs",    icon: "wave",     soon: true },
      { label: "Provisioning",  href: "/provisioning",  icon: "download", soon: true },
    ],
  },
  {
    title: "Audio Composition",
    items: [
      {
        label: "Overview",
        href: "/audio-composition",
        icon: "layout",
        children: [
          { label: "Composition Jobs", href: "/audio-composition/jobs", icon: "play" },
          { label: "Source Artifact Recovery", href: "/audio-composition/recovery", icon: "refresh" },
          { label: "Composition Profiles", href: "/audio-composition/profiles", icon: "user" },
        ],
      },
    ],
  },
  {
    title: "Monitoring",
    items: [
      { label: "Audit Logs",  href: "/audit-logs", icon: "audit"  },
      { label: "Health",      href: "/health",      icon: "alert", soon: true },
    ],
  },
];

function formatBadgeCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

function NavItemRow({ item, pathname, onClose, getBadge }: { item: NavItem; pathname: string; onClose: () => void; getBadge: (item: NavItem) => string | undefined }) {
  const router = useRouter();
  const hasChildren = item.children && item.children.length > 0;
  const childActive = hasChildren && item.children!.some(c => pathname === c.href || pathname.startsWith(c.href + "/"));
  const active = !item.soon && (pathname === item.href || pathname.startsWith(item.href + "/") || childActive);
  const [open, setOpen] = useState(hasChildren && childActive);
  const badge = getBadge(item);

  if (item.soon) {
    return (
      <li>
        <span
          className="flex items-center gap-3 rounded-xl py-1.5 pl-1.5 pr-3 text-[13px] text-slate-600 cursor-not-allowed select-none"
          title="Coming soon"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.02] ring-1 ring-inset ring-white/[0.04]">
            <Icon name={item.icon} className="h-[16px] w-[16px]" />
          </span>
          <span className="flex-1 truncate">{item.label}</span>
          <span className="rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-700 bg-white/[0.04] ring-1 ring-inset ring-white/[0.06]">
            Soon
          </span>
        </span>
      </li>
    );
  }

  const rowContent = (
    <>
      {/* Active indicator bar */}
      <span
        aria-hidden="true"
        className={
          "absolute -left-3 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-gradient-to-b from-indigo-300 to-indigo-500 shadow-[0_0_12px_rgba(129,140,248,0.9)] transition-all duration-300 " +
          (active ? "scale-y-100 opacity-100" : "scale-y-0 opacity-0")
        }
      />
      <span
        className={
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset transition-all duration-300 " +
          (active
            ? "bg-indigo-500/25 text-indigo-100 ring-indigo-300/25 shadow-[0_0_18px_-2px_rgba(129,140,248,0.6)]"
            : "bg-white/[0.03] text-slate-500 ring-white/[0.06] group-hover:bg-white/[0.07] group-hover:text-slate-200 group-hover:ring-white/10")
        }
      >
        <Icon name={item.icon} className="h-[17px] w-[17px]" />
      </span>

      <span className="flex-1 truncate text-left">{item.label}</span>

      {hasChildren && (
        <Icon
          name="chevron-down"
          className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-out ${open ? "rotate-180" : ""}`}
        />
      )}

      {badge && (
        <span
          className={
            "rounded-md px-1.5 py-0.5 text-[11px] tabular-nums leading-none ring-1 ring-inset transition-colors duration-300 " +
            (active
              ? "bg-indigo-400/15 text-indigo-200 ring-indigo-300/20"
              : "bg-white/[0.04] text-slate-500 ring-white/[0.06] group-hover:text-slate-300")
          }
        >
          {badge}
        </span>
      )}
    </>
  );

  return (
    <li className="relative">
      {hasChildren ? (
        <button
          type="button"
          onClick={() => {
            router.push(item.href);
            setOpen(!open);
            onClose();
          }}
          className={
            "group relative flex w-full items-center gap-3 rounded-xl py-1.5 pr-3 text-[14px] outline-none transition-all duration-300 " +
            "focus-visible:ring-2 focus-visible:ring-indigo-400/60 " +
            (active
              ? "bg-gradient-to-r from-indigo-500/[0.20] via-indigo-500/[0.07] to-transparent font-medium text-white ring-1 ring-inset ring-white/[0.07]"
              : "text-slate-400 hover:bg-white/[0.035] hover:text-slate-100")
          }
          style={{
            transform: open ? "scale(1.01)" : "scale(1)",
          }}
        >
          {rowContent}
        </button>
      ) : (
        <Link
          href={item.href}
          onClick={onClose}
          aria-current={active ? "page" : undefined}
          className={
            "group relative flex items-center gap-3 rounded-xl py-1.5 pr-3 text-[14px] outline-none transition-all duration-300 " +
            "focus-visible:ring-2 focus-visible:ring-indigo-400/60 " +
            (active
              ? "bg-gradient-to-r from-indigo-500/[0.20] via-indigo-500/[0.07] to-transparent font-medium text-white ring-1 ring-inset ring-white/[0.07]"
              : "text-slate-400 hover:bg-white/[0.035] hover:text-slate-100")
          }
        >
          {rowContent}
        </Link>
      )}

      {hasChildren && (
        <ul
          className={`mt-1 space-y-0.5 pl-4 overflow-hidden transition-all duration-300 ease-out ${
            open ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
          }`}
        >
          {item.children!.map((child, idx) => (
            <li
              key={child.href}
              className="relative"
              style={{
                transitionDelay: open ? `${idx * 30}ms` : "0ms",
                opacity: open ? 1 : 0,
                transform: open ? "translateX(0)" : "translateX(-8px)",
                transition: "opacity 200ms ease-out, transform 200ms ease-out",
              }}
            >
              <Link
                href={child.href}
                onClick={onClose}
                aria-current={pathname === child.href || pathname.startsWith(child.href + "/") ? "page" : undefined}
                className={
                  "group relative flex items-center gap-3 rounded-xl py-1.5 pr-3 text-[13px] outline-none transition-all duration-300 " +
                  "focus-visible:ring-2 focus-visible:ring-indigo-400/60 " +
                  (pathname === child.href || pathname.startsWith(child.href + "/")
                    ? "bg-gradient-to-r from-indigo-500/[0.20] via-indigo-500/[0.07] to-transparent font-medium text-white ring-1 ring-inset ring-white/[0.07]"
                    : "text-slate-400 hover:bg-white/[0.035] hover:text-slate-100")
                }
              >
                <span
                  className={
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset transition-all duration-300 " +
                    (pathname === child.href || pathname.startsWith(child.href + "/")
                      ? "bg-indigo-500/25 text-indigo-100 ring-indigo-300/25 shadow-[0_0_18px_-2px_rgba(129,140,248,0.6)]"
                      : "bg-white/[0.03] text-slate-500 ring-white/[0.06] group-hover:bg-white/[0.07] group-hover:text-slate-200 group-hover:ring-white/10")
                  }
                >
                  <Icon name={child.icon} className="h-[15px] w-[15px]" />
                </span>
                <span className="flex-1 truncate">{child.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function Sidebar({
  open,
  onClose
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const { data: tenants }   = useTenants();
  const { data: operators } = useOperators();
  const { total: subscriberTotal, isLoading: subscribersLoading } = useTotalSubscribers(tenants);

  const tenantBadge   = tenants   !== undefined ? String(tenants.length)   : undefined;
  const operatorBadge = operators !== undefined ? String(operators.length) : undefined;
  const subscriberBadge =
    tenants !== undefined && !subscribersLoading ? formatBadgeCount(subscriberTotal) : undefined;

  const getBadge = (item: NavItem): string | undefined => {
    if (item.href === "/tenants")     return tenantBadge;
    if (item.href === "/operators")   return operatorBadge;
    if (item.href === "/subscribers") return subscriberBadge;
    return item.badge;
  };

  return (
    <>
      {/* Mobile overlay */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={
          "fixed inset-0 z-30 bg-black/60 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden " +
          (open ? "opacity-100" : "pointer-events-none opacity-0")
        }
      />

      <aside
        className={
          "fixed inset-y-0 left-0 z-40 flex w-[272px] shrink-0 flex-col overflow-hidden bg-[#060A17] " +
          "transition-transform duration-300 ease-out lg:static lg:translate-x-0 " +
          (open ? "translate-x-0" : "-translate-x-full")
        }
      >
        {/* ── Atmosphere ── */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(120%_55%_at_0%_0%,rgba(99,102,241,0.20),transparent_62%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(100%_40%_at_100%_100%,rgba(45,212,191,0.07),transparent_65%)]" />
          <div
            className="absolute inset-0 opacity-[0.045]"
            style={{
              backgroundImage:
                "linear-gradient(to right,#fff 1px,transparent 1px),linear-gradient(to bottom,#fff 1px,transparent 1px)",
              backgroundSize: "32px 32px",
              maskImage: "linear-gradient(to bottom,#000,transparent 55%)",
              WebkitMaskImage: "linear-gradient(to bottom,#000,transparent 55%)"
            }}
          />
          {/* Hairline edge that fades out toward the bottom */}
          <div className="absolute inset-y-0 right-0 w-px bg-gradient-to-b from-white/15 via-white/[0.06] to-transparent" />
        </div>

        {/* ── Brand ── */}
        <div className="relative flex h-[68px] shrink-0 items-center gap-3 px-5">
          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-xl bg-indigo-500/60 blur-lg"
            />
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] ring-1 ring-white/20">
              <Icon name="wave" className="h-5 w-5" strokeWidth={2} />
            </div>
          </div>
          <div className="leading-none">
            <p className="text-[16px] font-semibold tracking-tight text-white">
              SmartVoice
            </p>
            <span className="mt-1.5 inline-block rounded-md bg-indigo-400/10 px-1.5 py-[3px] text-[10px] font-medium leading-none text-indigo-300 ring-1 ring-inset ring-indigo-300/20">
              Suite
            </span>
          </div>
        </div>

        <div className="relative mx-5 h-px bg-gradient-to-r from-white/10 via-white/[0.06] to-transparent" />

        {/* ── Navigation ── */}
        <nav
          aria-label="Main"
          className="relative flex-1 space-y-5 overflow-y-auto px-3 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {SECTIONS.map((section) => (
            <div key={section.title}>
              <div className="mb-2 flex items-center gap-3 px-3">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600">
                  {section.title}
                </p>
                <span className="h-px flex-1 bg-gradient-to-r from-white/[0.07] to-transparent" />
              </div>

              <ul className="space-y-0.5">
                {section.items.map((item) => (
                  <NavItemRow key={item.href} item={item} pathname={pathname} onClose={onClose} getBadge={getBadge} />
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* ── Bottom: Settings + Workspace card ── */}
        <div className="relative shrink-0">
          <div className="relative mx-5 h-px bg-gradient-to-r from-white/10 via-white/[0.06] to-transparent" />

          {/* Settings link */}
          <div className="px-3 py-2">
            <NavItemRow
              item={{ label: "Settings", href: "/settings", icon: "settings" }}
              pathname={pathname}
              onClose={onClose}
              getBadge={() => undefined}
            />
          </div>

          {/* Workspace card */}
          <div className="p-3">
            <div className="rounded-xl bg-gradient-to-b from-white/[0.06] to-white/[0.02] p-3 ring-1 ring-inset ring-white/[0.08]">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-400/10 text-teal-300 ring-1 ring-inset ring-teal-300/20">
                  <Icon name="check" className="h-[17px] w-[17px]" />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <p className="truncate text-[13px] font-medium text-slate-100">
                    Production
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-400 shadow-[0_0_8px_rgba(45,212,191,0.9)]" />
                    Connected
                  </p>
                </div>
                <span className="text-[11px] text-slate-600">v2.4.0</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
