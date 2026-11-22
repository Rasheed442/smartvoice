"use client";

import { useMemo, useState, type ReactNode } from "react";

/* ────────────────────────────── Data ────────────────────────────── */

type Category = "Entertainment" | "Business" | "Social";
type IconKey = "music" | "briefcase" | "cake" | "voicemail" | "headphones" | "chat" | "mic" | "gift" | "bolt";

type Service = {
  code: string;
  name: string;
  description: string;
  category: Category;
  icon: IconKey;
  /** Accent gradient: icon tile + top bar */
  from: string;
  to: string;
  capabilities: string[];
  status: "Active" | "Draft";
};

const SERVICES: Service[] = [
  {
    code: "PROD-NT-01",
    name: "NameTune",
    description: "Personalised caller tune service allowing users to create custom audio messages.",
    category: "Entertainment",
    icon: "music",
    from: "#8B5CF6",
    to: "#5B4CE6",
    capabilities: ["Charging", "CRBT Provisioning", "Audio Gen"],
    status: "Active"
  },
  {
    code: "PROD-SB-01",
    name: "SmartBiz",
    description: "Professional audio promotions, greetings, and missed-call follow-up for businesses.",
    category: "Business",
    icon: "briefcase",
    from: "#2A3142",
    to: "#0B0F1A",
    capabilities: ["Charging", "USSD Integration", "SMS Notifications"],
    status: "Active"
  },
  {
    code: "PROD-BH-01",
    name: "BdayHype",
    description: "Personalised birthday hype experience created by the celebrant for their network.",
    category: "Social",
    icon: "cake",
    from: "#D946EF",
    to: "#7C3AED",
    capabilities: ["WhatsApp API", "Audio Gen", "Subscription Mgr"],
    status: "Active"
  },
  {
    code: "PROD-VM-01",
    name: "VoiceMail Plus",
    description: "Visual voicemail with transcription and smart call-back reminders for subscribers.",
    category: "Business",
    icon: "voicemail",
    from: "#5B6CF0",
    to: "#2563EB",
    capabilities: ["Charging", "Audio Gen", "SMS Notifications"],
    status: "Active"
  },
  {
    code: "PROD-RS-01",
    name: "RingStory",
    description: "Rotating caller tunes drawn from trending artists, refreshed weekly per subscriber.",
    category: "Entertainment",
    icon: "headphones",
    from: "#8B3FE0",
    to: "#5B21B6",
    capabilities: ["Charging", "CRBT Provisioning"],
    status: "Active"
  },
  {
    code: "PROD-CL-01",
    name: "ChatLine",
    description: "Group voice rooms and WhatsApp bridges that connect friends across networks.",
    category: "Social",
    icon: "chat",
    from: "#A855F7",
    to: "#D946EF",
    capabilities: ["WhatsApp API", "Subscription Mgr", "Charging"],
    status: "Active"
  },
  {
    code: "PROD-VC-01",
    name: "VoiceCards",
    description: "Send recorded greetings with a personal message for holidays and special occasions.",
    category: "Social",
    icon: "gift",
    from: "#E879F9",
    to: "#8B5CF6",
    capabilities: ["Audio Gen", "SMS Notifications", "Charging"],
    status: "Active"
  },
  {
    code: "PROD-PD-01",
    name: "PodCast Drop",
    description: "Daily short audio briefings delivered to subscribers by call or voice note.",
    category: "Entertainment",
    icon: "mic",
    from: "#6366F1",
    to: "#8B5CF6",
    capabilities: ["Charging", "Audio Gen", "Subscription Mgr"],
    status: "Draft"
  },
  {
    code: "PROD-QR-01",
    name: "QuickReach",
    description: "Priority call routing and instant callbacks for small business owners.",
    category: "Business",
    icon: "bolt",
    from: "#334A7A",
    to: "#0F1A33",
    capabilities: ["Charging", "USSD Integration"],
    status: "Active"
  }
];

const TABS = ["All services", "Entertainment", "Business", "Social"] as const;
type Tab = (typeof TABS)[number];

const PAGE_SIZE = 6;
const mono = "font-mono";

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
  bolt: <path d="M9 2 3.8 9h3.7L7 14l5.2-7H8.5Z" />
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
const PlusIcon = () => (
  <Tiny className="h-3.5 w-3.5">
    <path d="M8 3v10M3 8h10" />
  </Tiny>
);
const Chevron = ({ dir }: { dir: "left" | "right" }) => (
  <Tiny className="h-3.5 w-3.5">
    <path d={dir === "left" ? "M10 3.5 5.5 8l4.5 4.5" : "M6 3.5 10.5 8 6 12.5"} />
  </Tiny>
);

/* ────────────────────────────── Card ────────────────────────────── */

function ServiceCard({ s, index }: { s: Service; index: number }) {
  const active = s.status === "Active";
  const gradient = `linear-gradient(135deg, ${s.from}, ${s.to})`;

  return (
    <article
      className="sv-rise group relative overflow-hidden rounded-2xl border border-slate-200/60 bg-white shadow-[0_1px_2px_rgba(30,27,75,0.04),0_10px_28px_-18px_rgba(79,70,229,0.25)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_1px_2px_rgba(30,27,75,0.04),0_18px_36px_-18px_rgba(79,70,229,0.35)] dark:border-slate-800 dark:bg-[#0A0F1E] dark:shadow-none"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      {/* Accent bar */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[3px]"
        style={{ background: `linear-gradient(90deg, ${s.from}, ${s.to})` }}
      />

      <div className="px-5 pb-5 pt-6">
        {/* Identity */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_8px_16px_-8px_rgba(79,70,229,0.55)]"
              style={{ background: gradient }}
            >
              <ServiceIcon name={s.icon} />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-[15px] font-medium text-slate-900 dark:text-white">{s.name}</h3>
              <p className={`mt-1 flex items-center gap-1.5 text-[9px] text-slate-400 dark:text-slate-500 ${mono}`}>
                {s.code}
                <span aria-hidden="true" className="h-[3px] w-[3px] rounded-full bg-slate-300 dark:bg-slate-600" />
                <span className="font-sans text-[10px]">{s.category}</span>
              </p>
            </div>
          </div>

          <span
            className={
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] " +
              (active
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"
                : "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300")
            }
          >
            <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-emerald-500" : "bg-amber-500"}`} />
            {s.status}
          </span>
        </div>

        {/* Description */}
        <p className="mt-5 min-h-[40px] text-[12.5px] font-light leading-[1.6] text-slate-500 dark:text-slate-400">
          {s.description}
        </p>

        {/* Capabilities */}
        <p className={`mt-5 text-[9px] uppercase tracking-[0.12em] text-slate-400 dark:text-slate-500 ${mono}`}>
          Required capabilities
        </p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {s.capabilities.map((c) => (
            <span
              key={c}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200/80 bg-slate-50/70 px-2 py-1 text-[10.5px] text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300"
            >
              <span className="text-violet-500">
                <CheckIcon />
              </span>
              {c}
            </span>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
        <button
          type="button"
          className="inline-flex h-8 items-center gap-2 rounded-lg px-1 text-[11.5px] text-slate-500 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 dark:text-slate-400 dark:hover:text-white"
        >
          <EyeIcon />
          Details
        </button>
        <button
          type="button"
          aria-label={`Configure ${s.name}`}
          className="inline-flex h-9 items-center gap-2 rounded-lg bg-violet-50 px-3.5 text-[11.5px] font-medium text-violet-700 transition-colors hover:bg-violet-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 dark:bg-violet-500/10 dark:text-violet-300 dark:hover:bg-violet-500/20"
        >
          Configure service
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
  const [tab, setTab] = useState<Tab>("All services");
  const [page, setPage] = useState(1);

  const counts = useMemo(() => {
    const c: Record<Tab, number> = { "All services": SERVICES.length, Entertainment: 0, Business: 0, Social: 0 };
    SERVICES.forEach((s) => {
      c[s.category] += 1;
    });
    return c;
  }, []);

  const activeCount = SERVICES.filter((s) => s.status === "Active").length;

  const filtered = useMemo(
    () => (tab === "All services" ? SERVICES : SERVICES.filter((s) => s.category === tab)),
    [tab]
  );

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="relative bg-[#F7F6FC] dark:bg-transparent">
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
              Define and manage the Value-Added Services offered on the platform.
            </p>
          </div>
          <button
            type="button"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-gradient-to-b from-violet-500 to-violet-600 px-4 text-[12px] text-white shadow-[0_10px_22px_-8px_rgba(109,40,217,0.75)] transition-[filter] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50 focus-visible:ring-offset-2"
          >
            <PlusIcon />
            Create new service
          </button>
        </header>

        {/* Tabs + summary */}
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-slate-200/70 dark:border-slate-800">
          <div role="tablist" aria-label="Service category" className="-mb-px flex overflow-x-auto">
            {TABS.map((t) => {
              const on = tab === t;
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
                  {t}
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
                    {counts[t]}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="flex items-center gap-2 pb-3 text-[11px] text-slate-400 dark:text-slate-500">
            {SERVICES.length} services
            <span aria-hidden="true" className="h-[3px] w-[3px] rounded-full bg-slate-300 dark:bg-slate-600" />
            {activeCount} active
          </p>
        </div>

        {/* Grid */}
        {visible.length > 0 ? (
          <section
            key={`${tab}-${current}`}
            aria-label="Services"
            className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
          >
            {visible.map((s, i) => (
              <ServiceCard key={s.code} s={s} index={i} />
            ))}
          </section>
        ) : (
          <p className="rounded-2xl bg-white py-16 text-center text-[13px] text-slate-400 dark:bg-slate-900">
            No services in this category yet. Create one to get started.
          </p>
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
    </div>
  );
}