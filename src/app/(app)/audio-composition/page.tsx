"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Ban,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  FileText,
  FolderOpen,
  GitBranch,
  Globe,
  Headphones,
  Info,
  KeyRound,
  Layers,
  ListMusic,
  Loader2,
  Mic,
  MoreHorizontal,
  Music2,
  Package,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Timer,
  Users,
  Volume2,
  X,
  XCircle,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { MusicLoader } from "@/components/MusicLoader";
import { useToast } from "@/components/toast";
import { useCompositionJobs, useCompositionSummary } from "@/hooks/use-audio-composition";
import type { CompositionJob as ApiCompositionJob } from "@/types/audio-composition";

/* ────────────────────────────── Routes: point these at your real paths ────────────────────────────── */

const ROUTES = {
  overview: "/audio-composition",
  jobs: "/audio-composition/jobs",
  create: "/audio-composition/create",
  recovery: "/audio-composition/recovery",
  profiles: "/audio-composition/profiles",
  details: (id: string) => `/audio-composition/jobs/${id}`,
};

/* ────────────────────────────── Design tokens (same as the rest of the app) ────────────────────────────── */

const mono = "font-mono";
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40";
const panel =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(30,27,75,0.04)] dark:border-white/[0.08] dark:bg-[#0A0F1E]";
const inputCls =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:disabled:bg-white/[0.02]";
const btnPrimary = `inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-violet-500 to-violet-600 px-4 text-[13px] font-medium text-white shadow-[0_8px_20px_-8px_rgba(124,58,237,0.7)] transition hover:from-violet-500 hover:to-violet-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${focusRing}`;
const btnSecondary = `inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06] ${focusRing}`;
const th = "whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400";

const CSS = `
@keyframes ac-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.ac-rise{opacity:0;animation:ac-rise .6s cubic-bezier(.22,1,.36,1) forwards}
@keyframes ac-eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
.ac-eq{transform-origin:50% 50%;animation:ac-eq var(--d,1.4s) ease-in-out var(--dl,0s) infinite}
@keyframes ac-grow{from{transform:scaleY(0);opacity:.3}to{transform:scaleY(1);opacity:1}}
.ac-grow{transform-box:fill-box;transform-origin:50% 100%;animation:ac-grow .75s cubic-bezier(.22,1,.36,1) both}
@keyframes ac-scalex{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.ac-scalex{transform-origin:0 50%;animation:ac-scalex .8s cubic-bezier(.22,1,.36,1) both}
@keyframes ac-ping{75%,100%{transform:scale(2.2);opacity:0}}
.ac-ping{animation:ac-ping 1.8s cubic-bezier(0,0,.2,1) infinite}
@keyframes ac-pop{from{opacity:0;transform:scale(.96) translateY(6px)}to{opacity:1;transform:none}}
.ac-pop{animation:ac-pop .22s ease both}
@keyframes ac-toast{from{opacity:0;transform:translate(-50%,16px)}to{opacity:1;transform:translate(-50%,0)}}
.ac-toast{animation:ac-toast .4s cubic-bezier(.22,1,.36,1) both}
@keyframes ac-shimmer{from{background-position:0 0}to{background-position:40px 0}}
@keyframes ac-orbit{0%,100%{transform:translate3d(0,0,0) rotate(0deg)}50%{transform:translate3d(0,-9px,0) rotate(4deg)}}
@keyframes ac-glow{0%,100%{opacity:.45;transform:scale(.96)}50%{opacity:.8;transform:scale(1.04)}}
@keyframes ac-line{from{transform:scaleX(0);opacity:.2}to{transform:scaleX(1);opacity:1}}
.ac-hero{isolation:isolate;background:linear-gradient(118deg,#17122f 0%,#211747 48%,#30205f 100%);box-shadow:0 24px 60px -38px rgba(48,32,95,.8)}
.ac-hero:before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 78% 12%,rgba(168,85,247,.28),transparent 36%),radial-gradient(ellipse at 12% 100%,rgba(99,102,241,.22),transparent 42%)}
.ac-hero-grid{background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:34px 34px;mask-image:linear-gradient(90deg,transparent,black 55%,black)}
.ac-hero-orbit{animation:ac-orbit 7s ease-in-out infinite}
.ac-hero-glow{animation:ac-glow 5s ease-in-out infinite}
.ac-overview-card{border:1px solid rgba(226,232,240,.8);background:rgba(255,255,255,.92);box-shadow:0 8px 30px -24px rgba(30,27,75,.32);transition:transform .28s cubic-bezier(.22,1,.36,1),box-shadow .28s,border-color .28s}
.ac-overview-card:hover{transform:translateY(-3px);border-color:rgba(167,139,250,.5);box-shadow:0 18px 38px -26px rgba(79,70,229,.35)}
.ac-section-kicker{letter-spacing:.14em}
@media(prefers-reduced-motion:reduce){.ac-hero-orbit,.ac-hero-glow{animation:none}.ac-overview-card{transition:none}.ac-overview-card:hover{transform:none}}

.ac-shimmer{background-image:linear-gradient(45deg,rgba(255,255,255,.28) 25%,transparent 25%,transparent 50%,rgba(255,255,255,.28) 50%,rgba(255,255,255,.28) 75%,transparent 75%);background-size:40px 40px;animation:ac-shimmer 1s linear infinite}
@media (prefers-reduced-motion: reduce){.ac-rise,.ac-pop,.ac-toast,.ac-grow,.ac-scalex{animation:none;opacity:1}.ac-eq,.ac-ping,.ac-shimmer{animation:none}}
`;

/* ────────────────────────────── Sample data (replace with API hooks) ────────────────────────────── */

type JobStatus = "COMPLETED" | "PROCESSING" | "FAILED" | "CANCELLED";
interface Job {
  id: string;
  product: string;
  reason: "CUSTOMER_REGENERATION" | "INITIAL_GENERATION";
  trackCode: string;
  duration: number;
  status: JobStatus;
  progress?: number;
  created: string;
  completed?: string;
  processingSec?: number;
}

const TRACK_TITLES: Record<string, string> = {
  AFROBEATS_001: "Afrobeats Instrumental 001",
  AFROBEATS_002: "Afrobeats Instrumental 002",
  AFROBEATS_003: "kulakovka afrobeat 277584",
};

const JOBS: Job[] = [
  { id: "78dce631-cfc0-43fb-8aa5-bf3089cab8b6", product: "NAME_TUNE", reason: "CUSTOMER_REGENERATION", trackCode: "AFROBEATS_001", duration: 15, status: "COMPLETED", created: "2026-11-27T17:08:14Z", completed: "2026-11-27T17:08:20Z", processingSec: 6 },
  { id: "0d5a5dc1-70ea-4cc3-9a41-2c6f8d0e7b12", product: "NAME_TUNE", reason: "CUSTOMER_REGENERATION", trackCode: "AFROBEATS_002", duration: 15, status: "COMPLETED", created: "2026-11-27T17:00:32Z", completed: "2026-11-27T17:00:38Z", processingSec: 6 },
  { id: "e77eb712-fc69-4456-b7c2-5a1d93e04f88", product: "NAME_TUNE", reason: "INITIAL_GENERATION", trackCode: "AFROBEATS_002", duration: 15, status: "COMPLETED", created: "2026-11-27T16:51:52Z", completed: "2026-11-27T16:52:03Z", processingSec: 11 },
  { id: "91c0e8d2-2a6e-4c21-8f3b-d7a60c19e5a4", product: "NAME_TUNE", reason: "CUSTOMER_REGENERATION", trackCode: "AFROBEATS_003", duration: 15, status: "PROCESSING", progress: 62, created: "2026-11-27T17:12:06Z" },
  { id: "4c8f7e91-9b7a-4d1e-a2c5-6e0b3f8d1297", product: "NAME_TUNE", reason: "INITIAL_GENERATION", trackCode: "AFROBEATS_001", duration: 15, status: "FAILED", created: "2026-11-27T16:40:19Z" },
  { id: "b2a7c9e0-f3d4-4f57-9e18-0a5c6d2b7f34", product: "NAME_TUNE", reason: "CUSTOMER_REGENERATION", trackCode: "AFROBEATS_002", duration: 15, status: "CANCELLED", created: "2026-11-27T16:38:02Z" },
  { id: "6f2d48a9-1c7e-4b8d-b6a0-93e5c1d7f208", product: "NAME_TUNE", reason: "INITIAL_GENERATION", trackCode: "AFROBEATS_001", duration: 15, status: "COMPLETED", created: "2026-11-26T22:14:07Z", completed: "2026-11-26T22:14:15Z", processingSec: 8 },
  { id: "3d90e5f8-7a1b-4e0c-8d52-f4b1a6c9e073", product: "NAME_TUNE", reason: "INITIAL_GENERATION", trackCode: "AFROBEATS_002", duration: 15, status: "COMPLETED", created: "2026-11-26T21:57:33Z", completed: "2026-11-26T21:57:42Z", processingSec: 9 },
];

interface Day { label: string; completed: number; processing: number; failed: number }
const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

const toJobStatus = (s: string): JobStatus =>
  s === "COMPLETED" ? "COMPLETED" : s === "FAILED" ? "FAILED" : s === "CANCELLED" ? "CANCELLED" : "PROCESSING";

const TERMINAL = new Set(["COMPLETED", "FAILED", "CANCELLED"]);

const toUiJob = (j: ApiCompositionJob): Job => {
  const params = j.compositionParameters;
  return {
    id: j.id,
    product: j.productCode || "—",
    reason: j.generationReason,
    trackCode: params?.musicTrackCode || j.musicTrackId || "—",
    duration: params?.compositionDurationMs ? params.compositionDurationMs / 1000 : 0,
    status: toJobStatus(j.status),
    progress: TERMINAL.has(j.status) ? undefined : j.progressPercentage,
    created: j.createdAt,
    completed: j.completedAt,
  };
};

function dailySeries(days: number, jobs: Job[]): Day[] {
  const end = Date.now();
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(end - (days - 1 - i) * 86_400_000);
    const key = d.toISOString().slice(0, 10);
    const js = jobs.filter((j) => j.created.startsWith(key));
    return {
      label: dayLabel.format(d),
      completed: js.filter((j) => j.status === "COMPLETED").length,
      processing: js.filter((j) => j.status === "PROCESSING").length,
      failed: js.filter((j) => j.status === "FAILED").length,
    };
  });
}

const STYLE_OPTIONS = [
  { id: "AFROBEATS", name: "Afrobeats", desc: "Vibrant, rhythmic African energy", hue: "#8B5CF6" },
  { id: "AMAPIANO", name: "Amapiano", desc: "Deep, percussive house groove", hue: "#D946EF" },
  { id: "HIGHLIFE", name: "Highlife", desc: "Melodic West African vibes", hue: "#14B8A6" },
  { id: "HIPHOP", name: "Hip-Hop", desc: "Contemporary urban beat", hue: "#F59E0B" },
  { id: "POP", name: "Pop", desc: "Upbeat and versatile", hue: "#EC4899" },
];

interface CatalogueTrack { code: string; title: string; style: string; bpm: number; key: string; prepared: number }
const CATALOGUE: CatalogueTrack[] = [
  { code: "AFROBEATS_001", title: "Afrobeats Instrumental 001", style: "AFROBEATS", bpm: 110, key: "C Minor", prepared: 60 },
  { code: "AFROBEATS_002", title: "Afrobeats Instrumental 002", style: "AFROBEATS", bpm: 105, key: "C Major", prepared: 60 },
  { code: "AFROBEATS_003", title: "kulakovka afrobeat 277584", style: "AFROBEATS", bpm: 120, key: "A Minor", prepared: 58 },
  { code: "AMAPIANO_001", title: "Amapiano Groove 001", style: "AMAPIANO", bpm: 112, key: "F Major", prepared: 60 },
  { code: "HIGHLIFE_001", title: "Highlife Sunrise 001", style: "HIGHLIFE", bpm: 98, key: "D Major", prepared: 45 },
  { code: "HIPHOP_001", title: "Hip Hop Beat 001", style: "HIPHOP", bpm: 92, key: "G Minor", prepared: 60 },
  { code: "POP_001", title: "Pop Sparkle 001", style: "POP", bpm: 124, key: "E Major", prepared: 52 },
];

interface Artifact { id: string; customer: string; product: string; text: string; voice: string; lang: string; duration: number; created: string; checksum: string; status: "AVAILABLE" | "RECOVERED" | "PROCESSING" }
const ARTIFACTS: Artifact[] = [
  { id: "9ff906be-f5ac-4e06-8ce7-9943937b2466", customer: "Telemagic", product: "NAME_TUNE", text: "Welcome to NameTune, your personalised brand jingle…", voice: "Bae", lang: "en-GB", duration: 5.544, created: "2026-11-27T16:48:15Z", checksum: "f2ab468c1f3b31013a3833c7e1d0", status: "AVAILABLE" },
  { id: "3a1d8c2e-09b7-4b5e-a9f2-cd8e8f6e7a21", customer: "Acme Corp", product: "NAME_TUNE", text: "Your business, your sound. Create a unique tune today…", voice: "Ayo", lang: "en-GB", duration: 4.98, created: "2026-11-26T14:20:33Z", checksum: "6d9e1a7c3b8f26e9c5d7a3d1f0b2", status: "AVAILABLE" },
  { id: "d4c3a9f7-1234-4e8a-b8d1-4f7e9c2a1b55", customer: "Beta Stores", product: "NAME_TUNE", text: "Get your NameTune jingle in minutes…", voice: "Kemi", lang: "en-NG", duration: 6.12, created: "2026-11-25T11:08:09Z", checksum: "a1e889f4d2c7e6b0f9d8719c4a62", status: "RECOVERED" },
  { id: "b7e2d0a4-88c9-4e1a-9b63-5c1d9e0f7d44", customer: "Telemagic", product: "NAME_TUNE", text: "NameTune helps you turn your name into a catchy tune…", voice: "Tola", lang: "en-GB", duration: 5.21, created: "2026-11-23T09:44:27Z", checksum: "c9f08a7d1b3e4589d2f6c0a1e7b3", status: "AVAILABLE" },
  { id: "f1a9b4e9-6cde-43b2-907d-2e1c8f6a9e77", customer: "Acme Corp", product: "NAME_TUNE", text: "A unique audio identity for your brand…", voice: "Bae", lang: "en-GB", duration: 5.763, created: "2026-11-21T16:30:12Z", checksum: "d2f7c4b9e5a1c8f0d3e9b6a24c71", status: "PROCESSING" },
];

interface Profile { id: string; name: string; initials: string; code: string; product: string; revision: number; style: string; tracks: string[]; bpm: number; key: string; intro: number; ducking: string; fadeOut: number; format: string; licensing: "LICENSED" | "PENDING" | "NOT_LICENSED"; jobs: number }
const PROFILES: Profile[] = [
  { id: "p1", name: "NameTune", initials: "NT", code: "NAMETUNE_DEFAULT", product: "NAME_TUNE", revision: 1, style: "AFROBEATS", tracks: ["AFROBEATS_001", "AFROBEATS_002"], bpm: 105, key: "C Major", intro: 1.5, ducking: "6.0 : 1", fadeOut: 2.0, format: "MP3", licensing: "LICENSED", jobs: 3 },
  { id: "p2", name: "SmartBiz", initials: "SB", code: "SMARTBIZ_DEFAULT", product: "SMART_BIZ", revision: 1, style: "AFROBEATS", tracks: ["AFROBEATS_002"], bpm: 110, key: "C Minor", intro: 2.0, ducking: "5.0 : 1", fadeOut: 2.0, format: "MP3", licensing: "PENDING", jobs: 0 },
  { id: "p3", name: "BdayHype", initials: "BH", code: "BDAYHYPE_DEFAULT", product: "BDAY_HYPE", revision: 1, style: "AFROBEATS", tracks: ["AFROBEATS_003"], bpm: 120, key: "A Minor", intro: 1.0, ducking: "4.0 : 1", fadeOut: 1.5, format: "MP3", licensing: "NOT_LICENSED", jobs: 0 },
];

/* ────────────────────────────── Helpers ────────────────────────────── */

const dt = (iso?: string) => (iso ? `${iso.slice(0, 10)} ${iso.slice(11, 19)}` : "—");
const reasonLabel = (r: string) => r.split("_").map((w) => w[0] + w.slice(1).toLowerCase()).join(" ");
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = prev.current;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = reduced ? 1 : Math.min(1, (t - start) / duration);
      setValue(Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/* ────────────────────────────── Shared building blocks ────────────────────────────── */

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-full bg-[#F7F6FC] dark:bg-transparent">
      <style>{CSS}</style>
      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-6 p-5 sm:p-6">{children}</div>
    </div>
  );
}

function Spectrum({ active = false }: { active?: boolean }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 items-center justify-end gap-[5px] pr-6 sm:flex" style={{ maskImage: "linear-gradient(to left, black 10%, transparent 95%)", WebkitMaskImage: "linear-gradient(to left, black 10%, transparent 95%)" }}>
      {Array.from({ length: 40 }, (_, i) => (
        <span key={i} className="ac-eq w-[4px] shrink-0 rounded-full bg-gradient-to-t from-violet-500/45 to-fuchsia-400/55" style={{ height: `${20 + Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21)) * 75}%`, ["--d" as string]: `${(active ? 0.9 : 2.6) + (i % 7) * 0.13}s`, ["--dl" as string]: `${-i * 0.11}s` } as CSSProperties} />
      ))}
    </div>
  );
}

function PageHeader({ icon: Icon, title, subtitle, action, back, children }: { icon: LucideIcon; title: string; subtitle: string; action?: ReactNode; back?: string; children?: ReactNode }) {
  return (
    <header className="ac-rise relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(30,27,75,0.04),0_20px_40px_-30px_rgba(79,70,229,0.35)] sm:p-6 dark:border-white/[0.08] dark:bg-[#0A0F1E]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(480px circle at 100% 0%, rgba(139,92,246,0.13), transparent 60%), radial-gradient(380px circle at 0% 100%, rgba(217,70,239,0.07), transparent 60%)" }} />
      <Spectrum />
      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {back && (
            <Link href={back} aria-label="Back" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:-translate-x-0.5 hover:bg-slate-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 ${focusRing}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          )}
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-[0_12px_24px_-10px_rgba(99,102,241,0.8)]">
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-semibold leading-tight tracking-tight text-[#12111F] sm:text-[28px] dark:text-white">{title}</h1>
              {children}
            </div>
            <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
        </div>
        {action}
      </div>
    </header>
  );
}

function StatTile({ icon: Icon, label, value, decimals = 0, suffix = "", hint, tone, delay = 0 }: { icon: LucideIcon; label: string; value: number; decimals?: number; suffix?: string; hint?: string; tone: "violet" | "sky" | "emerald" | "rose" | "slate" | "amber"; delay?: number }) {
  const f = 10 ** decimals;
  const shown = useCountUp(Math.round(value * f)) / f;
  const tones = {
    violet: "bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300",
    sky: "bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300",
    emerald: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300",
    slate: "bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400",
    amber: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-300",
  };
  return (
    <div className={`${panel} ac-rise group flex items-center gap-4 p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-24px_rgba(79,70,229,0.5)]`} style={{ animationDelay: `${delay}ms` }}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${tones[tone]}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[12px] text-slate-500 dark:text-slate-400">{label}</p>
        <p className="mt-0.5 text-[24px] font-semibold leading-none tracking-tight tabular-nums">{shown.toFixed(decimals)}{suffix}</p>
        {hint && <p className="mt-1 truncate text-[11px] text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

const STATUS = {
  COMPLETED: { label: "Completed", cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300", icon: CheckCircle2 },
  PROCESSING: { label: "Processing", cls: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300", icon: Loader2 },
  FAILED: { label: "Failed", cls: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300", icon: AlertCircle },
  CANCELLED: { label: "Cancelled", cls: "bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400", icon: XCircle },
} as const;

function StatusChip({ status, progress }: { status: JobStatus; progress?: number }) {
  const c = STATUS[status];
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${c.cls}`}>
      <Icon className={`h-3 w-3 ${status === "PROCESSING" ? "animate-spin" : ""}`} />
      {c.label}
      {status === "PROCESSING" && progress != null && ` (${progress}%)`}
    </span>
  );
}

function Tag({ children, tone = "violet" }: { children: ReactNode; tone?: "violet" | "slate" | "emerald" | "amber" | "rose" | "sky" }) {
  const tones = {
    violet: "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
    slate: "bg-slate-100 text-slate-600 dark:bg-white/[0.06] dark:text-slate-300",
    emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
    rose: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300",
    sky: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300",
  };
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${tones[tone]}`}>{children}</span>;
}

const Code = ({ children }: { children: ReactNode }) => (
  <span className={`inline-block whitespace-nowrap rounded-md bg-violet-50 px-2 py-1 text-[10.5px] font-medium tracking-wide text-violet-700 dark:bg-violet-500/10 dark:text-violet-300 ${mono}`}>{children}</span>
);

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const { toast } = useToast();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard?.writeText(text);
        setDone(true);
        toast({ variant: "success", title: "Copied to clipboard", description: text.length > 40 ? `${text.slice(0, 36)}…` : text });
        window.setTimeout(() => setDone(false), 1500);
      }}
      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] ${focusRing}`}
    >
      {done ? <Check className="ac-pop h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

function IdCell({ id, href }: { id: string; href?: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      {href ? (
        <Link href={href} onClick={(e) => e.stopPropagation()} className={`max-w-[150px] truncate text-[12px] font-medium text-violet-600 hover:underline dark:text-violet-300 ${mono} ${focusRing} rounded`}>{id}</Link>
      ) : (
        <span className={`max-w-[150px] truncate text-[12px] ${mono}`}>{id}</span>
      )}
      <CopyButton text={id} label="Copy ID" />
    </span>
  );
}

function TrackCell({ code }: { code: string }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/10 dark:text-violet-300"><Music2 className="h-4 w-4" /></span>
      <span className="min-w-0">
        <span className="block truncate text-[12.5px] font-semibold">{code}</span>
        <span className="block max-w-[190px] truncate text-[11px] text-slate-400">{TRACK_TITLES[code] ?? ""}</span>
      </span>
    </span>
  );
}

function Waveform({ seed, progress = 0, bars = 40, height = 32 }: { seed: string; progress?: number; bars?: number; height?: number }) {
  const hs = useMemo(() => {
    const h = hashStr(seed);
    return Array.from({ length: bars }, (_, i) => 0.22 + 0.78 * Math.abs(Math.sin((h % 97) + i * 0.55) * Math.cos((h % 31) + i * 0.23)));
  }, [seed, bars]);
  return (
    <div className="flex w-full items-center gap-[2px]" style={{ height }} aria-hidden="true">
      {hs.map((h, i) => (
        <span key={i} className={`flex-1 rounded-full transition-colors duration-150 ${i / bars < progress ? "bg-violet-500" : "bg-slate-200 dark:bg-white/15"}`} style={{ height: `${h * 100}%` }} />
      ))}
    </div>
  );
}

/* Simulated preview player: pass an audio URL and swap the timer for an <audio> element in production */
function MiniPlayer({ seed, duration, bars = 40, label, compact = false }: { seed: string; duration: number; bars?: number; label?: string; compact?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setP((x) => {
        const n = x + 0.1 / duration;
        if (n >= 1) {
          setPlaying(false);
          return 0;
        }
        return n;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [playing, duration]);
  return (
    <div className={`flex items-center gap-3 ${compact ? "" : "rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-white/[0.08] dark:bg-white/[0.03]"}`}>
      <button type="button" onClick={() => setPlaying((v) => !v)} aria-label={`${playing ? "Pause" : "Play"}${label ? ` ${label}` : ""}`} className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white shadow-[0_6px_14px_-4px_rgba(124,58,237,0.7)] transition active:scale-90 ${focusRing}`}>
        {playing ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />}
      </button>
      <span className="w-[64px] shrink-0 text-[11px] tabular-nums text-slate-400">{mmss(p * duration)} / {mmss(duration)}</span>
      <div className="min-w-0 flex-1"><Waveform seed={seed} progress={p} bars={bars} height={26} /></div>
      <Volume2 className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" />
    </div>
  );
}

function Sel({ label, value, onChange, options, icon: Icon, className = "" }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; icon?: LucideIcon; className?: string }) {
  return (
    <label className={`relative block ${className}`}>
      <span className="sr-only">{label}</span>
      {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />}
      <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} appearance-none pr-9 ${Icon ? "pl-9" : ""}`}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    </label>
  );
}

function SearchBox({ value, onChange, placeholder, className = "" }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <label className={`relative block ${className}`}>
      <span className="sr-only">{placeholder}</span>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${inputCls} pl-9`} />
    </label>
  );
}

function Pager({ page, pages, size, total, noun, onPage, onSize }: { page: number; pages: number; size: number; total: number; noun: string; onPage: (p: number) => void; onSize: (n: number) => void }) {
  const from = (page - 1) * size;
  const n = Math.min(5, pages);
  let start = Math.max(1, page - Math.floor(n / 2));
  if (start + n - 1 > pages) start = pages - n + 1;
  const btn = `flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 ${focusRing}`;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 dark:border-white/[0.06]">
      <p className="text-[12px] text-slate-400">Showing <b className="font-medium text-slate-700 dark:text-slate-300">{total ? from + 1 : 0}–{Math.min(from + size, total)}</b> of <b className="font-medium text-slate-700 dark:text-slate-300">{total}</b> {noun}</p>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Previous page" disabled={page === 1} onClick={() => onPage(page - 1)} className={btn}><ChevronLeft className="h-4 w-4" /></button>
        {Array.from({ length: n }, (_, i) => start + i).map((p) => (
          <button key={p} type="button" aria-current={p === page ? "page" : undefined} onClick={() => onPage(p)} className={`h-9 min-w-9 rounded-lg px-2.5 text-[12.5px] font-medium tabular-nums transition ${focusRing} ${p === page ? "bg-violet-600 text-white shadow-[0_6px_14px_-6px_rgba(124,58,237,0.7)]" : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]"}`}>{p}</button>
        ))}
        <button type="button" aria-label="Next page" disabled={page === pages} onClick={() => onPage(page + 1)} className={btn}><ChevronRight className="h-4 w-4" /></button>
        <Sel label="Rows per page" value={String(size)} onChange={(v) => onSize(Number(v))} options={[10, 20, 50].map((n) => ({ value: String(n), label: `${n} / page` }))} className="ml-2 w-[112px]" />
      </div>
    </div>
  );
}

function UnderlineTabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; icon: LucideIcon }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-slate-200/70 [scrollbar-width:none] dark:border-white/[0.08]">
      {tabs.map(({ id, label, icon: Icon }) => {
        const on = value === id;
        return (
          <button key={id} role="tab" type="button" aria-selected={on} onClick={() => onChange(id)} className={`relative inline-flex shrink-0 items-center gap-2 px-4 py-3 text-[13px] font-medium transition-colors ${focusRing} ${on ? "text-violet-700 dark:text-violet-300" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"}`}>
            <Icon className="h-4 w-4" />
            {label}
            <span className={`absolute inset-x-2 -bottom-px h-[2px] origin-center rounded-full bg-violet-500 transition-transform duration-300 ${on ? "scale-x-100" : "scale-x-0"}`} />
          </button>
        );
      })}
    </div>
  );
}

interface MenuItem { label: string; icon: LucideIcon; onSelect: () => void; danger?: boolean }
function RowMenu({ items, label }: { items: MenuItem[]; label: string }) {
  const [open, setOpen] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(null);
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <span className="relative inline-block">
      <button ref={btn} type="button" aria-label={label} aria-haspopup="menu" aria-expanded={!!open} onClick={(e) => { e.stopPropagation(); const r = btn.current?.getBoundingClientRect(); if (!r) return; const h = items.length * 38 + 12; setOpen({ top: r.bottom + h > window.innerHeight - 12 ? r.top - h - 6 : r.bottom + 6, left: Math.max(8, r.right - 208) }); }} className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200 ${focusRing}`}>
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div className="fixed inset-0 z-[60]" onMouseDown={() => setOpen(null)}>
          <div role="menu" onMouseDown={(e) => e.stopPropagation()} className="ac-pop absolute w-52 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-2xl dark:border-white/[0.08] dark:bg-[#0F1526]" style={{ top: open.top, left: open.left }}>
            {items.map((it) => (
              <button key={it.label} role="menuitem" type="button" onClick={() => { setOpen(null); it.onSelect(); }} className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[12.5px] font-medium transition-colors ${it.danger ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10" : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/[0.06]"}`}>
                <it.icon className="h-4 w-4 opacity-70" />{it.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </span>
  );
}

function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 disabled:opacity-50 ${focusRing} ${checked ? "bg-violet-600" : "bg-slate-300 dark:bg-slate-700"}`}>
      <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] ${checked ? "translate-x-5" : ""}`} />
    </button>
  );
}

function Section({ n, title, desc, children, action }: { n: number; title: string; desc: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="ac-rise border-b border-slate-100 p-5 last:border-0 sm:p-6 dark:border-white/[0.06]" style={{ animationDelay: `${n * 50}ms` }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-violet-600 text-[12px] font-semibold text-white shadow-[0_6px_14px_-4px_rgba(124,58,237,0.6)]">{n}</span>
          <div><h2 className="text-[15px] font-semibold tracking-tight">{title}</h2><p className="mt-0.5 text-[12px] text-slate-400">{desc}</p></div>
        </div>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function KV({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="divide-y divide-slate-100 text-[12.5px] dark:divide-white/[0.06]">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between gap-4 py-2.5"><dt className="shrink-0 text-slate-400">{k}</dt><dd className="min-w-0 truncate text-right font-medium">{v}</dd></div>
      ))}
    </dl>
  );
}

/* ────────────────────────────── Production timeline (redesigned chart) ────────────────────────────── */

const SERIES = [
  { key: "completed", label: "Completed", from: "#34D399", to: "#10B981" },
  { key: "processing", label: "Processing", from: "#7DD3FC", to: "#3B82F6" },
  { key: "failed", label: "Failed", from: "#FDA4AF", to: "#F43F5E" },
] as const;
type SKey = (typeof SERIES)[number]["key"];

function ProductionTimeline({ data }: { data: Day[] }) {
  const [hidden, setHidden] = useState<SKey[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const visible = SERIES.filter((series) => !hidden.includes(series.key));
  const sum = (key: SKey) => data.reduce((total, day) => total + day[key], 0);
  const totals = data.map((day) => visible.reduce((total, series) => total + day[series.key], 0));
  const maxValue = Math.max(1, ...totals);
  const grand = SERIES.reduce((total, series) => total + sum(series.key), 0);
  const completed = sum("completed");
  const rate = grand ? Math.round((completed / grand) * 100) : 0;
  const toggle = (key: SKey) => setHidden((current) => current.includes(key)
    ? current.filter((item) => item !== key)
    : visible.length > 1 ? [...current, key] : current);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Toggle timeline tracks">
          {SERIES.map((series) => {
            const inactive = hidden.includes(series.key);
            return (
              <button key={series.key} type="button" aria-pressed={!inactive} onClick={() => toggle(series.key)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-all hover:-translate-y-0.5 ${focusRing} ${inactive ? "border-slate-200 bg-transparent text-slate-400 dark:border-white/10" : "border-slate-200/80 bg-white text-slate-700 shadow-sm dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-200"}`}>
                <span className="h-2 w-2 rounded-full" style={{ background: series.to, boxShadow: inactive ? "none" : `0 0 10px ${series.to}88` }} />
                {series.label}<span className="tabular-nums text-slate-400">{sum(series.key)}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-3 text-right">
          <div><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Success rate</p><p className="text-[18px] font-semibold tracking-tight text-emerald-600 dark:text-emerald-400">{rate}%</p></div>
          <div className="h-8 w-px bg-slate-200 dark:bg-white/10" />
          <div><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-400">Total sessions</p><p className="text-[18px] font-semibold tracking-tight tabular-nums">{grand}</p></div>
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b from-slate-50 to-white px-3 pb-3 pt-4 dark:border-white/[0.08] dark:from-[#0c1426] dark:to-[#0a1020] sm:px-5">
        <div className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/50 to-transparent" />
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-400"><AudioLines className="h-3.5 w-3.5 text-violet-500" /> Output activity</div>
          <span className="text-[10px] text-slate-400">Daily mix · {data.length} days</span>
        </div>
        <div className="relative grid items-end gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
          {[0, .25, .5, .75, 1].map((fraction) => (
            <div key={fraction} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-200/80 dark:border-white/[0.07]" style={{ bottom: `calc(24px + ${fraction * 132}px)` }} />
          ))}
          {data.map((day, index) => {
            const total = totals[index];
            const isActive = hover === index;
            const height = total ? Math.max(10, (total / maxValue) * 132) : 4;
            return (
              <button key={`${day.label}-${index}`} type="button" aria-label={`${day.label}: ${day.completed} completed, ${day.processing} processing, ${day.failed} failed`}
                onMouseEnter={() => setHover(index)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(index)} onBlur={() => setHover(null)}
                className="group relative z-[1] flex min-w-0 flex-col items-center justify-end gap-2 rounded-lg px-0.5 pb-0.5 outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50"
                style={{ height: 174 }}>
                {isActive && <span className="absolute -top-1 z-20 min-w-[42px] -translate-y-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-[10px] font-semibold text-slate-700 shadow-lg dark:border-white/10 dark:bg-[#18223a] dark:text-white">{total} jobs</span>}
                <span className={`relative flex w-full max-w-[30px] flex-col-reverse overflow-hidden rounded-full border p-[2px] transition-all duration-200 ${isActive ? "border-violet-300 bg-violet-100/70 shadow-[0_0_18px_rgba(139,92,246,.18)] dark:border-violet-400/40 dark:bg-violet-500/10" : "border-slate-200/80 bg-slate-100/80 group-hover:border-violet-200 dark:border-white/10 dark:bg-white/[0.04]"}`} style={{ height: 138 }}>
                  <span className="relative flex w-full flex-col-reverse overflow-hidden rounded-full" style={{ height: `${height}px` }}>
                    {visible.map((series) => {
                      const value = day[series.key];
                      if (!value) return null;
                      const segment = (value / Math.max(1, total)) * 100;
                      return <span key={series.key} className="block w-full transition-all duration-500" style={{ height: `${segment}%`, minHeight: 3, background: `linear-gradient(180deg, ${series.from}, ${series.to})`, boxShadow: `inset 0 1px 0 rgba(255,255,255,.25)` }} />;
                    })}
                  </span>
                  {isActive && <span className="pointer-events-none absolute inset-x-1 top-2 h-1 rounded-full bg-white/70" />}
                </span>
                <span className={`max-w-full truncate text-[9px] tabular-nums transition-colors sm:text-[10px] ${isActive ? "font-semibold text-violet-600 dark:text-violet-300" : "text-slate-400"}`}>{day.label}</span>
              </button>
            );
          })}
        </div>
        <div
          className="grid transition-[grid-template-rows,opacity,transform,margin] duration-300 ease-out"
          style={{
            gridTemplateRows: hover !== null ? "1fr" : "0fr",
            opacity: hover !== null ? 1 : 0,
            transform: hover !== null ? "translateY(0)" : "translateY(-6px)",
            marginTop: hover !== null ? 12 : 0,
            pointerEvents: hover !== null ? "auto" : "none",
          }}
          aria-hidden={hover === null}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200/70 bg-white/80 p-2.5 dark:border-white/[0.07] dark:bg-white/[0.025]">
              {SERIES.map((series) => <div key={series.key} className="flex items-center gap-2"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: series.to }} /><span className="truncate text-[10px] text-slate-500">{series.label}</span><b className="ml-auto text-[11px] tabular-nums">{hover !== null ? data[hover][series.key] : 0}</b></div>)}
            </div>
          </div>
        </div>
        {grand === 0 && <p className="absolute inset-0 flex items-center justify-center bg-white/70 text-[13px] text-slate-400 dark:bg-[#0a1020]/70">No jobs in this period</p>}
      </div>
      <div className="flex items-center justify-between text-[10px] text-slate-400"><span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-violet-400" />Each column represents one day</span><span>Hover or focus a column for details</span></div>
    </div>
  );
}

/* ────────────────────────────── 1. Overview ────────────────────────────── */

const emptySubscribe = () => () => {};
const utcStamp = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone: "UTC" });

function CompositionOverviewPage() {
  const isMounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { toast } = useToast();
  const router = useRouter();
  const [range, setRange] = useState<7 | 14 | 30>(7);
  const { data: summary, isLoading, error } = useCompositionSummary();
  const jobsQuery = useCompositionJobs({ size: 100, sort: "createdAt,desc" });
  const [checked, setChecked] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const jobs = useMemo(() => {
    const d = jobsQuery.data;
    const list = Array.isArray(d) ? d : d?.content ?? [];
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(toUiJob);
  }, [jobsQuery.data]);

  const data = useMemo(() => (isMounted ? dailySeries(range, jobs) : []), [isMounted, range, jobs]);

  const stats = useMemo(() => {
    if (!summary) return { total: 0, processing: 0, completed: 0, failed: 0, avg: 0 };
    return {
      total: summary.totalJobs,
      processing: summary.processingJobs,
      completed: summary.completedJobs,
      failed: summary.failedJobs,
      avg: 0, // No avg processing time in summary - can be computed from job details if needed
    };
  }, [summary]);
  const pct = (n: number) => `${Math.round((n / Math.max(1, stats.total)) * 100)}% of total`;
  const recent = jobs.slice(0, 8);

  const services = [
    ["Composition Service", summary?.enabled ? "Online" : "Offline"],
    ["Music Catalogue", "Online"],
    ["Media Storage", "Online"],
    ["Processing Workers", summary?.workerProcessing ? "Active" : "Idle"],
  ];
  const refresh = () => {
    setRefreshing(true);
    window.setTimeout(() => {
      setChecked(`${utcStamp.format(new Date()).replace(/, (\d{2}:\d{2}:\d{2})$/, ", $1")} UTC`);
      setRefreshing(false);
    }, 900);
  };

  if (isLoading) {
    return (
      <Shell>
        <div className="flex items-center justify-center py-20">
          <MusicLoader label="Loading overview" />
        </div>
      </Shell>
    );
  }

  if (error) {
    return (
      <Shell>
        <div className="flex flex-col items-center justify-center py-20">
          <AlertCircle className="h-12 w-12 text-rose-500" />
          <p className="mt-4 text-slate-600 dark:text-slate-400">Failed to load composition summary</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <section className="ac-hero ac-rise relative overflow-hidden rounded-[28px] border border-white/10 px-6 py-7 text-white sm:px-8 sm:py-9">
        <div aria-hidden="true" className="ac-hero-grid pointer-events-none absolute inset-0 opacity-70" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-violet-300/15" />
        <div aria-hidden="true" className="ac-hero-orbit pointer-events-none absolute right-[12%] top-1/2 hidden h-48 w-48 -translate-y-1/2 rounded-full border border-violet-200/15 sm:block" />
        <div aria-hidden="true" className="ac-hero-glow pointer-events-none absolute right-[17%] top-[18%] hidden h-32 w-32 rounded-full bg-fuchsia-400/15 blur-3xl sm:block" />
        <div className="relative z-10 flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
          <div className="max-w-[650px]">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.16em] text-emerald-200">
              <span className="relative flex h-2 w-2"><span className="ac-ping absolute inset-0 rounded-full bg-emerald-300" /><span className="relative h-2 w-2 rounded-full bg-emerald-300" /></span>
              Audio studio · {summary?.enabled ? "System operational" : "System offline"}
            </div>
            <p className="ac-section-kicker text-[10px] font-semibold uppercase text-violet-200/70">Composition workspace</p>
            <h1 className="mt-2 text-[30px] font-semibold leading-[1.08] tracking-[-.04em] sm:text-[38px]">Audio Composition <span className="text-violet-300">Overview</span></h1>
            <p className="mt-3 max-w-[540px] text-[13px] leading-6 text-violet-100/70 sm:text-[14px]">Your creative operations, in perfect sync. Create, monitor and manage composed audio by mixing generated speech with music.</p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href={ROUTES.create} className="group inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-[13px] font-semibold text-[#25194b] shadow-[0_10px_24px_-12px_rgba(0,0,0,.65)] transition duration-300 hover:-translate-y-0.5 hover:bg-violet-50 active:scale-[.98]">
                <Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />New composition job
              </Link>
              <Link href={ROUTES.jobs} className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/[.06] px-4 text-[13px] font-medium text-white/85 transition hover:border-white/30 hover:bg-white/10">
                <ListMusic className="h-4 w-4" />Browse all jobs<ArrowRight className="h-3.5 w-3.5 opacity-60" />
              </Link>
            </div>
          </div>
          <div className="relative hidden min-w-[260px] items-center justify-center pr-4 lg:flex">
            <div className="relative flex h-36 w-36 items-center justify-center rounded-full border border-white/10 bg-white/[.04] shadow-[0_0_70px_-24px_rgba(167,139,250,.55)] backdrop-blur-sm">
              <div className="absolute inset-3 rounded-full border border-dashed border-violet-200/20" />
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-400 to-fuchsia-500 shadow-[0_12px_35px_-12px_rgba(217,70,239,.8)]"><AudioLines className="h-8 w-8 text-white" /></div>
              <span className="absolute -right-1 top-7 flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-[#30205f] text-violet-200"><Music2 className="h-4 w-4" /></span>
              <span className="absolute -bottom-1 left-3 flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-[#30205f] text-fuchsia-200"><Headphones className="h-4 w-4" /></span>
            </div>
            <div className="absolute bottom-1 right-0 w-28 opacity-80"><Waveform seed="overview-hero-wave" bars={22} height={34} /></div>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[48%] items-center justify-end opacity-40 md:flex"><Spectrum active={summary?.workerProcessing} /></div>
      </section>

      <section aria-label="Summary" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-5">
        <StatTile icon={Music2} tone="violet" label="Total compositions" value={stats.total} hint="All time" delay={0} />
        <StatTile icon={Settings2} tone="sky" label="Processing" value={stats.processing} hint={pct(stats.processing)} delay={60} />
        <StatTile icon={CheckCircle2} tone="emerald" label="Completed" value={stats.completed} hint={pct(stats.completed)} delay={120} />
        <StatTile icon={XCircle} tone="rose" label="Failed" value={stats.failed} hint={pct(stats.failed)} delay={180} />
        <StatTile icon={Users} tone="amber" label="Active profiles" value={summary?.activeProfiles || 0} hint="Currently in use" delay={240} />
      </section>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className={`${panel} ac-overview-card ac-rise overflow-hidden p-5 sm:p-6`} style={{ animationDelay: "120ms" }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-violet-500">System monitor</p><h2 className="mt-1 flex items-center gap-2 text-[15px] font-semibold"><ShieldCheck className="h-[18px] w-[18px] text-violet-500" />Composition engine health</h2></div>
            <div className="flex items-center gap-2"><Tag tone="emerald"><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />All systems normal</Tag><button type="button" onClick={refresh} aria-label="Refresh health check" className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] ${focusRing}`}><RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin text-violet-500" : ""}`} /></button></div>
          </div>
          <div className="mt-5 rounded-2xl border border-emerald-200/70 bg-gradient-to-br from-emerald-50/90 via-white to-teal-50/50 p-4 dark:border-emerald-400/15 dark:from-emerald-500/[0.08] dark:via-white/[0.02] dark:to-teal-500/[0.04]">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-white text-emerald-600 shadow-sm dark:border-emerald-400/15 dark:bg-emerald-500/10 dark:text-emerald-300"><AudioLines className="h-5 w-5" /></div>
              <div className="min-w-0 flex-1"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-emerald-700/70 dark:text-emerald-300/70">Engine status</p><p className="text-[17px] font-semibold tracking-tight text-emerald-700 dark:text-emerald-300">Operational</p></div>
              <div className="hidden text-right sm:block"><p className="text-[10px] text-slate-400">Last verified</p><p className="mt-0.5 text-[11px] font-medium tabular-nums text-slate-600 dark:text-slate-300">{checked}</p></div>
            </div>
            <div className="mt-4 grid grid-cols-4 gap-1.5" aria-hidden="true">{Array.from({ length: 28 }, (_, i) => <span key={i} className={`h-1.5 rounded-full ${i < 28 ? "bg-emerald-400/80 dark:bg-emerald-400/70" : "bg-slate-200"}`} />)}</div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-x-5 sm:grid-cols-2">
            {services.map(([name, state], index) => (
              <div key={name} className={`flex items-center justify-between gap-3 border-b border-slate-100 py-3 text-[12px] dark:border-white/[0.06] ${index > 1 ? "sm:border-b-0" : ""}`}><span className="text-slate-500 dark:text-slate-400">{name}</span><span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{state}</span></div>
            ))}
          </div>
          <p className="mt-3 text-[10px] text-slate-400 sm:hidden">Last verified · {checked}</p>
        </div>

        <div className={`${panel} ac-overview-card ac-rise p-5 sm:p-6`} style={{ animationDelay: "180ms" }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h2 className="text-[15px] font-semibold">Production timeline</h2><p className="mt-0.5 text-[12px] text-slate-400">Jobs per day by status. Hover a day for the breakdown.</p></div>
            <div role="radiogroup" aria-label="Date range" className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/[0.05]">
              {([7, 14, 30] as const).map((r) => (
                <button key={r} type="button" role="radio" aria-checked={range === r} onClick={() => setRange(r)} className={`h-8 rounded-lg px-3 text-[12px] font-medium transition ${focusRing} ${range === r ? "bg-white text-violet-700 shadow-sm dark:bg-violet-500/20 dark:text-violet-300" : "text-slate-500 hover:text-slate-800 dark:text-slate-400"}`}>{r} days</button>
              ))}
            </div>
          </div>
          <div className="mt-4"><ProductionTimeline data={data} /></div>
        </div>
      </section>

      <section className={`${panel} ac-overview-card ac-rise overflow-hidden`} style={{ animationDelay: "240ms" }}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div><h2 className="text-[15px] font-semibold">Recent composition jobs</h2><p className="mt-0.5 text-[12px] text-slate-400">The latest audio composition jobs and their processing status.</p></div>
          <Link href={ROUTES.jobs} className={`group inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-violet-600 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-500/10 ${focusRing}`}>View all jobs<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></Link>
        </div>
        <div className="overflow-x-auto [scrollbar-width:thin]">
          <table className="w-full min-w-[980px] border-collapse text-left text-[13px]">
            <thead className="bg-slate-50/70 dark:bg-white/[0.02]"><tr className="border-b border-slate-100 dark:border-white/[0.06]">
              <th className={`${th} pl-5`}><span className="sr-only">Play</span></th><th className={th}>Job ID</th><th className={th}>Reason</th><th className={th}>Music track</th><th className={th}>Duration</th><th className={th}>Status</th><th className={th}>Created at</th><th className={th}>Completed at</th><th className={`${th} pr-5 text-right`}>Output</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
              {jobsQuery.isLoading && (
                <tr>
                  <td colSpan={9} className="px-5 py-10">
                    <MusicLoader label="" />
                  </td>
                </tr>
              )}
              {!jobsQuery.isLoading && recent.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-5 py-14 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-500 dark:bg-violet-500/10 dark:text-violet-300">
                      <ListMusic className="h-6 w-6" />
                    </div>
                    <p className="mt-3 text-[13.5px] font-medium text-slate-700 dark:text-slate-200">No composition jobs yet</p>
                    <p className="mt-1 text-[12px] text-slate-400">Composition jobs you create will appear here.</p>
                    <Link href={ROUTES.create} className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 text-[12.5px] font-medium text-white transition hover:bg-violet-700">
                      <Plus className="h-3.5 w-3.5" />Create your first job
                    </Link>
                  </td>
                </tr>
              )}
              {recent.map((j, i) => (
                <tr key={j.id} onClick={() => router.push(ROUTES.details(j.id))} className="ac-rise cursor-pointer transition-colors hover:bg-slate-50/70 dark:hover:bg-white/[0.03]" style={{ animationDelay: `${i * 45}ms` }}>
                  <td className="py-3 pl-5 pr-1"><PlayDot disabled={j.status !== "COMPLETED"} /></td>
                  <td className="px-3 py-3"><IdCell id={j.id} href={ROUTES.details(j.id)} /></td>
                  <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{reasonLabel(j.reason)}</td>
                  <td className="px-3 py-3"><TrackCell code={j.trackCode} /></td>
                  <td className="whitespace-nowrap px-3 py-3 tabular-nums"><Clock className="mr-1.5 inline h-3.5 w-3.5 text-slate-400" />{j.duration.toFixed(3)} s</td>
                  <td className="px-3 py-3"><StatusChip status={j.status} progress={j.progress} /></td>
                  <td className="whitespace-nowrap px-3 py-3 text-[12px] tabular-nums text-slate-500">{dt(j.created)}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-[12px] tabular-nums text-slate-500">{dt(j.completed)}</td>
                  <td className="py-3 pl-3 pr-5 text-right"><button type="button" disabled={j.status !== "COMPLETED"} aria-label="Download output" onClick={(e) => { e.stopPropagation(); toast({ variant: "success", title: "Download started", description: j.id }); }} className={`inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-violet-600 disabled:opacity-30 dark:hover:bg-white/[0.06] ${focusRing}`}><Download className="h-4 w-4" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </Shell>
  );
}

function PlayDot({ disabled }: { disabled?: boolean }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return;
    const t = window.setTimeout(() => setOn(false), 3000);
    return () => window.clearTimeout(t);
  }, [on]);
  return (
    <button type="button" disabled={disabled} aria-label={on ? "Pause preview" : "Play preview"} onClick={(e) => { e.stopPropagation(); setOn((v) => !v); }} className={`flex h-9 w-9 items-center justify-center rounded-full transition duration-300 active:scale-90 disabled:opacity-30 ${focusRing} ${on ? "bg-violet-600 text-white shadow-[0_6px_14px_-4px_rgba(124,58,237,0.7)]" : "bg-violet-100 text-violet-600 hover:bg-violet-600 hover:text-white dark:bg-violet-500/15 dark:text-violet-300"}`}>
      {on ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />}
    </button>
  );
}

/* ────────────────────────────── 2. Composition jobs ────────────────────────────── */

function CompositionJobsPage() {
  const { toast } = useToast();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [product, setProduct] = useState("ALL");
  const [style, setStyle] = useState("ALL");
  const [reason, setReason] = useState("ALL");
  const [asc, setAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [spin, setSpin] = useState(false);

  const counts = useMemo(() => ({ total: JOBS.length, completed: JOBS.filter((j) => j.status === "COMPLETED").length, processing: JOBS.filter((j) => j.status === "PROCESSING").length, failed: JOBS.filter((j) => j.status === "FAILED").length, cancelled: JOBS.filter((j) => j.status === "CANCELLED").length }), []);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return JOBS.filter((j) => (status === "ALL" || j.status === status) && (product === "ALL" || j.product === product) && (style === "ALL" || j.trackCode.startsWith(style)) && (reason === "ALL" || j.reason === reason) && (!s || j.id.toLowerCase().includes(s))).sort((a, b) => (asc ? a.created.localeCompare(b.created) : b.created.localeCompare(a.created)));
  }, [q, status, product, style, reason, asc]);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const cur = Math.min(page, pages);
  const view = rows.slice((cur - 1) * size, cur * size);
  const allOn = view.length > 0 && view.every((j) => sel.has(j.id));
  const f = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); setSel(new Set()); };

  return (
    <Shell>
      <PageHeader icon={Music2} title="Composition jobs" subtitle="Monitor and manage audio composition jobs that mix generated speech with music." action={<Link href={ROUTES.create} className={`${btnPrimary} group h-11 px-5`}><Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />Create composition</Link>} />

      <section aria-label="Summary" className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatTile icon={Music2} tone="violet" label="Total jobs" value={counts.total} delay={0} />
        <StatTile icon={CheckCircle2} tone="emerald" label="Completed" value={counts.completed} delay={50} />
        <StatTile icon={Loader2} tone="sky" label="Processing" value={counts.processing} delay={100} />
        <StatTile icon={AlertCircle} tone="rose" label="Failed" value={counts.failed} delay={150} />
        <StatTile icon={XCircle} tone="slate" label="Cancelled" value={counts.cancelled} delay={200} />
      </section>

      <section className={`${panel} ac-rise overflow-hidden`} style={{ animationDelay: "120ms" }}>
        <div className="space-y-3 border-b border-slate-100 p-4 sm:p-5 dark:border-white/[0.06]">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))_auto_auto]">
            <SearchBox value={q} onChange={f(setQ)} placeholder="Search by job ID or idempotency key…" />
            <Sel label="Status" value={status} onChange={f(setStatus)} options={[{ value: "ALL", label: "All statuses" }, ...(Object.keys(STATUS) as JobStatus[]).map((s) => ({ value: s, label: STATUS[s].label }))]} />
            <Sel label="Product" value={product} onChange={f(setProduct)} options={[{ value: "ALL", label: "All products" }, { value: "NAME_TUNE", label: "NAME_TUNE" }]} />
            <Sel label="Music style" value={style} onChange={f(setStyle)} options={[{ value: "ALL", label: "All music styles" }, { value: "AFROBEATS", label: "Afrobeats" }]} />
            <Sel label="Reason" value={reason} onChange={f(setReason)} options={[{ value: "ALL", label: "All reasons" }, { value: "INITIAL_GENERATION", label: "Initial generation" }, { value: "CUSTOMER_REGENERATION", label: "Customer regeneration" }]} />
            <div className={`${inputCls} flex w-auto items-center gap-2 whitespace-nowrap`}><Calendar className="h-4 w-4 text-slate-400" /><span className="tabular-nums">2026-11-20 – 2026-11-27</span></div>
            <button type="button" aria-label="Refresh jobs" onClick={() => { setSpin(true); window.setTimeout(() => setSpin(false), 800); }} className={`${btnSecondary} w-10 px-0`}><RefreshCw className={`h-4 w-4 ${spin ? "animate-spin text-violet-500" : ""}`} /></button>
          </div>
          {sel.size > 0 && (
            <div className="ac-pop flex flex-wrap items-center justify-between gap-3 rounded-xl bg-violet-600 px-4 py-2.5 text-white shadow-[0_10px_24px_-12px_rgba(124,58,237,0.8)]">
              <p className="text-[13px] font-medium">{sel.size} selected</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => { toast({ variant: "success", title: "Export started", description: `${sel.size} jobs` }); setSel(new Set()); }} className={`inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-[12px] font-medium transition hover:bg-white/25 ${focusRing}`}><Download className="h-3.5 w-3.5" />Export</button>
                <button type="button" onClick={() => setSel(new Set())} className={`inline-flex h-8 items-center rounded-lg px-2.5 text-[12px] font-medium text-white/80 hover:text-white ${focusRing}`}>Clear</button>
              </div>
            </div>
          )}
        </div>

        {view.length === 0 ? (
          <div className="flex h-60 flex-col items-center justify-center gap-3 text-center"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-500 dark:bg-violet-500/10"><Search className="h-6 w-6" /></span><p className="text-[14px] font-semibold">No jobs found</p><button type="button" className={btnSecondary} onClick={() => { setQ(""); setStatus("ALL"); setProduct("ALL"); setStyle("ALL"); setReason("ALL"); }}>Clear filters</button></div>
        ) : (
          <div className="overflow-x-auto [scrollbar-width:thin]">
            <table className="w-full min-w-[1080px] border-collapse text-left text-[13px]">
              <thead className="bg-slate-50/70 dark:bg-white/[0.02]"><tr className="border-b border-slate-100 dark:border-white/[0.06]">
                <th className="w-10 py-3 pl-5 pr-1"><input type="checkbox" aria-label="Select all jobs on this page" checked={allOn} onChange={(e) => setSel((s) => { const n = new Set(s); view.forEach((j) => (e.target.checked ? n.add(j.id) : n.delete(j.id))); return n; })} className="h-4 w-4 cursor-pointer accent-violet-600" /></th>
                <th className={th}>Job ID</th><th className={th}>Product</th><th className={th}>Generation reason</th><th className={th}>Music track</th><th className={th}>Duration</th><th className={th}>Status</th>
                <th className={th}><button type="button" onClick={() => setAsc((v) => !v)} className={`inline-flex items-center gap-1 uppercase tracking-wider hover:text-violet-600 ${focusRing} rounded`}>Created<ChevronDown className={`h-3.5 w-3.5 transition-transform ${asc ? "rotate-180" : ""}`} /></button></th>
                <th className={`${th} pr-5 text-right`}>Actions</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                {view.map((j, i) => (
                  <tr key={j.id} onClick={() => router.push(ROUTES.details(j.id))} className={`ac-rise cursor-pointer transition-colors ${j.status === "PROCESSING" ? "bg-sky-50/50 dark:bg-sky-500/[0.05]" : "hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"}`} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                    <td className="py-3 pl-5 pr-1" onClick={(e) => e.stopPropagation()}><input type="checkbox" aria-label={`Select job ${j.id}`} checked={sel.has(j.id)} onChange={() => setSel((s) => { const n = new Set(s); if (n.has(j.id)) n.delete(j.id); else n.add(j.id); return n; })} className="h-4 w-4 cursor-pointer accent-violet-600" /></td>
                    <td className="px-3 py-3"><IdCell id={j.id} href={ROUTES.details(j.id)} /></td>
                    <td className="px-3 py-3"><Code>{j.product}</Code></td>
                    <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{reasonLabel(j.reason)}</td>
                    <td className="px-3 py-3"><TrackCell code={j.trackCode} /></td>
                    <td className="whitespace-nowrap px-3 py-3 tabular-nums"><Clock className="mr-1.5 inline h-3.5 w-3.5 text-slate-400" />{j.duration.toFixed(3)} s</td>
                    <td className="px-3 py-3">
                      <div className="w-[128px]"><StatusChip status={j.status} progress={j.progress} />
                        {j.status === "PROCESSING" && <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-sky-100 dark:bg-sky-500/20"><div className="ac-shimmer h-full rounded-full bg-sky-500" style={{ width: `${j.progress}%` }} /></div>}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-[12px] tabular-nums text-slate-500">{dt(j.created).replace(" ", "\n").split("\n").map((p, k) => <span key={k} className="block">{p}</span>)}</td>
                    <td className="py-3 pl-3 pr-5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        {j.status === "COMPLETED" && <><PlayDot /><button type="button" aria-label="Download" onClick={() => toast({ variant: "success", title: "Download started", description: j.id })} className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-violet-600 dark:hover:bg-white/[0.06] ${focusRing}`}><Download className="h-4 w-4" /></button></>}
                        {j.status === "PROCESSING" && <span className="flex h-9 w-9 items-center justify-center text-sky-500"><AudioLines className="h-4 w-4 animate-pulse" /></span>}
                        {j.status === "FAILED" && <Link href={ROUTES.details(j.id)} className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 px-2.5 text-[12px] font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:hover:bg-rose-500/10 ${focusRing}`}><AlertCircle className="h-3.5 w-3.5" />View error</Link>}
                        {j.status === "CANCELLED" && <Link href={ROUTES.details(j.id)} className={`inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-[12px] font-medium text-slate-600 hover:bg-slate-50 dark:border-white/[0.08] dark:text-slate-300 dark:hover:bg-white/[0.06] ${focusRing}`}><FileText className="h-3.5 w-3.5" />View details</Link>}
                        <RowMenu label={`Actions for job ${j.id}`} items={[{ label: "View details", icon: FileText, onSelect: () => router.push(ROUTES.details(j.id)) }, { label: "Regenerate", icon: RotateCcw, onSelect: () => toast({ variant: "success", title: "Regeneration queued", description: j.id }) }, { label: "Cancel job", icon: Ban, danger: true, onSelect: () => toast({ variant: "error", title: "Only queued or processing jobs can be cancelled" }) }]} />
                      </div>
                    </td>
                    
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager page={cur} pages={pages} size={size} total={rows.length} noun="jobs" onPage={(p) => { setPage(p); setSel(new Set()); }} onSize={(n) => { setSize(n); setPage(1); }} />
      </section>
    </Shell>
  );
}

export default function AudioCompositionPage() {
  return <CompositionOverviewPage />;
}