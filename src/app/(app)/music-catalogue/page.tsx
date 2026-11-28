"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  ArrowRight,
  AudioLines,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Disc3,
  Eye,
  Layers,
  ListMusic,
  Loader2,
  MoreHorizontal,
  Music,
  Music2,
  Music3,
  Music4,
  Pause,
  Pencil,
  Play,
  Plus,
  Power,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  UploadCloud,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { MusicLoader } from "@/components/MusicLoader";
import { useToast } from "@/components/toast";
import { NewTrackInput, UploadTrackPage } from "@/components/UploadTrackPage";
import {
  useActivateMusicTrack,
  useCreateMusicStyle,
  useDeactivateMusicTrack,
  useMusicCatalogueSummary,
  useMusicStyles,
  useMusicTracks,
  usePrepareMusicTrack,
  useRevokeMusicTrackLicence,
  useSetMusicStyleActive,
  useUpdateMusicStyle,
  useUpdateMusicTrackLicence,
  useUpdateMusicTrackMetadata,
  useUploadMusicTrack,
  useVerifyMusicTrackLicence,
} from "@/hooks/use-music-catalogue";
import type { MusicStyleApi, MusicTrackApi } from "@/types/music-catalogue";

/* ────────────────────────────── Types ────────────────────────────── */

type Prep = "READY" | "PROCESSING" | "PENDING" | "FAILED";
type LicenceStatus = "VERIFIED" | "UNVERIFIED";
type TabId = "overview" | "tracks" | "styles";
type DrawerTab = "overview" | "licence" | "preparation";
type Range = "7D" | "30D" | "90D";

interface MusicStyle {
  id: string;
  name: string;
  code: string;
  description: string;
  active: boolean;
  displayOrder: number;
  createdAt: string;
  from: string;
  to: string;
  icon: keyof typeof STYLE_ICONS;
}

interface Track {
  id: string;
  code: string;
  title: string;
  description: string;
  styleId: string;
  bpm: number;
  key: string;
  loopable: boolean;
  prep: Prep;
  licence: LicenceStatus;
  licenceType: string;
  attribution: string;
  reference: string;
  commercialUse: boolean;
  active: boolean;
  durationSec: number;
  audioUrl: string;
  createdAt: string;
  updatedAt: string;
}

interface MenuItem {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  danger?: boolean;
  hidden?: boolean;
}

/* ────────────────────────────── Sample data (replace with API hooks) ────────────────────────────── */

const STYLE_ICONS = { m1: Music, m2: Music2, m3: Music3, m4: Music4, wave: AudioLines, disc: Disc3 };

const STYLE_PALETTES: [string, string][] = [
  ["#8B5CF6", "#5B4CE6"],
  ["#D946EF", "#7C3AED"],
  ["#6366F1", "#2563EB"],
  ["#475A85", "#1B2540"],
  ["#F59E0B", "#EA580C"],
  ["#06B6D4", "#3B82F6"],
  ["#EC4899", "#8B5CF6"],
  ["#14B8A6", "#3B82F6"],
  ["#F97316", "#EC4899"],
  ["#84CC16", "#14B8A6"],
];

const formatMusicalKey = (k: string) =>
  k.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

const LICENCE_TYPE_TO_API: Record<string, string> = {
  "Royalty Free": "ROYALTY_FREE",
  Licensed: "LICENSED",
  "Creative Commons": "CREATIVE_COMMONS",
};
const LICENCE_TYPE_FROM_API: Record<string, string> = {
  ROYALTY_FREE: "Royalty Free",
  LICENSED: "Licensed",
  CREATIVE_COMMONS: "Creative Commons",
};

/* ────────────────────────────── API → UI mapping ────────────────────────────── */

/* ────────────────────────────── Helpers ────────────────────────────── */

const mono = "font-mono";
const PAGE_SIZE = 8;

const dtf = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "UTC",
});
const dayFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const fmtDate = (iso: string) => dtf.format(new Date(iso)).replace(/, (\d{2}:\d{2})$/, " $1");
const fmtTime = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function toUiStyle(s: MusicStyleApi): MusicStyle {
  const h = hashStr(s.id);
  const palette = STYLE_PALETTES[h % STYLE_PALETTES.length];
  const icons = Object.keys(STYLE_ICONS) as MusicStyle["icon"][];
  return {
    id: s.id,
    name: s.name,
    code: s.code,
    description: s.description || "No description yet.",
    active: s.active,
    displayOrder: s.displayOrder ?? 0,
    createdAt: s.createdAt,
    from: palette[0],
    to: palette[1],
    icon: icons[h % icons.length],
  };
}

function toUiTrack(t: MusicTrackApi): Track {
  const status = t.preparation?.status;
  const prep: Prep = status === "READY" || status === "PROCESSING" || status === "FAILED" ? status : "PENDING";
  const durationMs = t.preparedAsset?.durationMs ?? t.originalAsset?.durationMs ?? 0;
  return {
    id: t.id,
    code: t.code,
    title: t.title,
    description: t.description || "",
    styleId: t.style?.id ?? "",
    bpm: t.bpm ?? 0,
    key: formatMusicalKey(t.musicalKey ?? ""),
    loopable: !!t.loopable,
    prep,
    licence: t.licence?.verified ? "VERIFIED" : "UNVERIFIED",
    licenceType: LICENCE_TYPE_FROM_API[t.licence?.type ?? ""] ?? t.licence?.type ?? "—",
    attribution: t.licence?.attribution ?? "",
    reference: t.licence?.reference ?? "",
    commercialUse: !!t.licence?.commercialUseAllowed,
    active: !!t.active,
    durationSec: Math.round(durationMs / 1000),
    audioUrl: t.preparedAsset?.mediaUrl ?? t.originalAsset?.mediaUrl ?? "",
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
  };
}

function growthSeries(range: Range, total: number) {
  const n = range === "7D" ? 7 : range === "30D" ? 30 : 90;
  const r0 = range === "7D" ? 0.95 : range === "30D" ? 0.78 : 0.5;
  const end = Date.parse("2026-11-27T00:00:00Z");
  let prev = 0;
  const values = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const wobble = Math.sin(i * 1.7) * 0.012;
    const v = Math.round(total * (r0 + (1 - r0) * Math.pow(t, 0.9) + wobble * (1 - t)));
    prev = Math.max(prev, v);
    return i === n - 1 ? total : prev;
  });
  const labels = Array.from({ length: n }, (_, i) => dayFmt.format(new Date(end - (n - 1 - i) * 86_400_000)));
  return { values, labels };
}

function smoothPath(pts: [number, number][]) {
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
  }
  return d;
}

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function useCountUp(target: number, duration = 1000) {
  const [value, setValue] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => {
        setValue(target);
        prev.current = target;
      });
      return () => cancelAnimationFrame(id);
    }
    const from = prev.current;
    const start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setValue(Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
      else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value;
}

/* Shared styles */
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40";
const panel =
  "rounded-2xl border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(30,27,75,0.04)] dark:border-white/[0.08] dark:bg-[#0A0F1E]";
const inputCls =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200";
const btnPrimary = `inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-violet-500 to-violet-600 px-4 text-[13px] font-medium text-white shadow-[0_8px_20px_-8px_rgba(124,58,237,0.7)] transition hover:from-violet-500 hover:to-violet-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${focusRing}`;
const btnSecondary = `inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06] ${focusRing}`;

const PREP = {
  READY: { label: "Ready", chip: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300", color: "#10B981", icon: CheckCircle2 },
  PROCESSING: { label: "Processing", chip: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300", color: "#3B82F6", icon: Loader2 },
  PENDING: { label: "Pending", chip: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300", color: "#F59E0B", icon: Clock },
  FAILED: { label: "Failed", chip: "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300", color: "#F43F5E", icon: AlertCircle },
} as const;

/* ────────────────────────────── Music-flavoured visuals ────────────────────────────── */

function Equalizer({ playing, className = "h-4" }: { playing: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-end gap-[2px] ${className}`} aria-hidden="true">
      {[0.9, 0.5, 1, 0.65, 0.8].map((d, i) => (
        <span
          key={i}
          className={`mc-eq w-[3px] rounded-full bg-current ${playing ? "" : "mc-paused"}`}
          style={{ height: "100%", ["--d" as string]: `${0.55 + d * 0.5}s`, ["--dl" as string]: `${i * -0.17}s`, transform: playing ? undefined : "scaleY(.3)" } as CSSProperties}
        />
      ))}
    </span>
  );
}

function AmbientWave({ playing }: { playing: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 hidden w-[55%] items-center justify-end gap-[5px] pr-6 sm:flex"
      style={{ maskImage: "linear-gradient(to left, black 15%, transparent 95%)", WebkitMaskImage: "linear-gradient(to left, black 15%, transparent 95%)" }}
    >
      {Array.from({ length: 42 }, (_, i) => {
        const h = 22 + Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21)) * 78;
        return (
          <span
            key={i}
            className="mc-eq w-[4px] shrink-0 rounded-full bg-gradient-to-t from-violet-500/50 to-fuchsia-400/60"
            style={{
              height: `${h}%`,
              transformOrigin: "center",
              ["--d" as string]: `${(playing ? 0.8 : 2.6) + (i % 7) * 0.13}s`,
              ["--dl" as string]: `${-i * 0.11}s`,
            } as CSSProperties}
          />
        );
      })}
    </div>
  );
}

function Waveform({
  seed,
  progress,
  bars = 56,
  height = 44,
  onSeek,
}: {
  seed: string;
  progress: number;
  bars?: number;
  height?: number;
  onSeek?: (p: number) => void;
}) {
  const heights = useMemo(() => {
    const h = hashStr(seed);
    return Array.from({ length: bars }, (_, i) => 0.22 + 0.78 * Math.abs(Math.sin((h % 97) + i * 0.55) * Math.cos((h % 31) + i * 0.23)));
  }, [seed, bars]);
  return (
    <div
      role={onSeek ? "slider" : "img"}
      aria-label="Audio waveform"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      tabIndex={onSeek ? 0 : -1}
      onClick={(e) => {
        if (!onSeek) return;
        const r = e.currentTarget.getBoundingClientRect();
        onSeek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)));
      }}
      onKeyDown={(e) => {
        if (!onSeek) return;
        if (e.key === "ArrowRight") onSeek(Math.min(1, progress + 0.05));
        if (e.key === "ArrowLeft") onSeek(Math.max(0, progress - 0.05));
      }}
      className={`flex w-full items-center gap-[2px] ${onSeek ? "cursor-pointer" : ""} ${focusRing} rounded`}
      style={{ height }}
    >
      {heights.map((h, i) => (
        <span
          key={i}
          className={`flex-1 rounded-full transition-colors duration-150 ${i / bars < progress ? "bg-violet-500" : "bg-slate-200 dark:bg-white/15"}`}
          style={{ height: `${h * 100}%` }}
        />
      ))}
    </div>
  );
}

function StyleGlyph({ style, size = 36, playing = false }: { style?: MusicStyle; size?: number; playing?: boolean }) {
  const Icon = STYLE_ICONS[style?.icon ?? "m2"];
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden text-white"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        background: `linear-gradient(135deg, ${style?.from ?? "#8B5CF6"}, ${style?.to ?? "#5B4CE6"})`,
        boxShadow: `0 8px 16px -8px ${style?.to ?? "#5B4CE6"}`,
      }}
    >
      {playing ? <Equalizer playing className="h-[45%]" /> : <Icon style={{ width: size * 0.46, height: size * 0.46 }} />}
    </span>
  );
}

function Vinyl({ style, spinning }: { style?: MusicStyle; spinning: boolean }) {
  return (
    <div className={`mc-spin relative h-40 w-40 rounded-full shadow-[0_24px_40px_-16px_rgba(30,27,75,0.6)] ${spinning ? "" : "mc-paused"}`}
      style={{ background: "repeating-radial-gradient(circle at center, #0d0e1c 0 2px, #1b1c33 2px 4px)" }}>
      <div className="absolute inset-0 rounded-full" style={{ background: "conic-gradient(from 20deg, transparent 0, rgba(255,255,255,.14) 12%, transparent 30%, transparent 55%, rgba(255,255,255,.1) 68%, transparent 85%)" }} />
      <div className="absolute inset-[33%] rounded-full" style={{ background: `linear-gradient(135deg, ${style?.from ?? "#8B5CF6"}, ${style?.to ?? "#5B4CE6"})` }} />
      <div className="absolute inset-[47%] rounded-full bg-[#F7F6FC] dark:bg-[#0A0F1E]" />
    </div>
  );
}

/* ────────────────────────────── Small shared pieces ────────────────────────────── */

function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ${focusRing} disabled:opacity-50 ${checked ? "bg-violet-600" : "bg-slate-300 dark:bg-slate-700"}`}
    >
      <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] ${checked ? "translate-x-5" : ""}`} />
    </button>
  );
}

function PrepChip({ prep }: { prep: Prep }) {
  const c = PREP[prep];
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${c.chip}`}>
      <Icon className={`h-3 w-3 ${prep === "PROCESSING" ? "animate-spin" : ""}`} />
      {c.label}
    </span>
  );
}

function LicenceChip({ status }: { status: LicenceStatus }) {
  const ok = status === "VERIFIED";
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${ok ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400"}`}>
      {ok ? <ShieldCheck className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
      {ok ? "Verified" : "Unverified"}
    </span>
  );
}

function StyleChip({ style }: { style?: MusicStyle }) {
  if (!style) return <span className="text-slate-400">—</span>;
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium" style={{ background: `${style.from}1A`, color: style.from }}>
      {style.name}
    </span>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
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
  const choose = (o: { value: string; label: string }) => {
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
      <span className="sr-only">{label}</span>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => (open ? setOpen(false) : openList())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className={`${inputCls} flex cursor-pointer items-center justify-between gap-2 text-left`}
      >
        <span className="truncate">{selected?.label}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute left-0 top-full z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.3)] dark:border-white/[0.08] dark:bg-[#0F1526]"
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
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors ${
                i === active ? "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300" : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <span className="truncate">{o.label}</span>
              {o.value === value && <Check className="h-3.5 w-3.5 shrink-0 text-violet-500" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SegmentedTabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: string; count?: number; icon: LucideIcon }[]; value: T; onChange: (v: T) => void }) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });
  const measure = useCallback(() => {
    const el = refs.current[value];
    if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth, ready: true });
  }, [value]);
  useIsoLayoutEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  return (
    <div role="tablist" aria-label="Music catalogue sections" className="relative inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-100/80 p-1 [scrollbar-width:none] dark:bg-white/[0.05]">
      <span
        aria-hidden="true"
        className="absolute bottom-1 top-1 rounded-md bg-gradient-to-b from-violet-500 to-violet-600 shadow-[0_6px_16px_-6px_rgba(124,58,237,0.7)] transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)]"
        style={{ left: pill.left, width: pill.width, opacity: pill.ready ? 1 : 0 }}
      />
      {tabs.map(({ id, label, count, icon: Icon }) => {
        const on = value === id;
        return (
          <button
            key={id}
            ref={(el) => {
              refs.current[id] = el;
            }}
            role="tab"
            type="button"
            aria-selected={on}
            onClick={() => onChange(id)}
            className={`relative cursor-pointer z-10 inline-flex h-9 shrink-0 items-center gap-2 rounded-xl px-4 text-[13px] font-light transition-colors duration-300 ${focusRing} ${on ? "text-white" : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"}`}
          >
            <Icon className="h-4 w-4" />
            {label}
            {count !== undefined && (
              <span className={`rounded-full px-1.5 py-px text-[10px] tabular-nums transition-colors duration-300 ${on ? "bg-white/20 text-white" : "bg-slate-200/80 text-slate-500 dark:bg-white/[0.08] dark:text-slate-400"}`}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function RowMenu({ items, label }: { items: MenuItem[]; label: string }) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const visible = items.filter((i) => !i.hidden);

  useEffect(() => {
    if (!pos) return;
    const close = () => setPos(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", onKey);
    };
  }, [pos]);

  const open = (e: ReactMouseEvent) => {
    e.stopPropagation();
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const h = visible.length * 38 + 12;
    setPos({ top: r.bottom + h > window.innerHeight - 12 ? r.top - h - 6 : r.bottom + 6, left: Math.max(8, r.right - 208) });
  };

  return (
    <>
      <button ref={btn} type="button" onClick={open} aria-label={label} aria-haspopup="menu" aria-expanded={!!pos} className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200 ${focusRing}`}>
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {pos &&
        createPortal(
          <div className="fixed inset-0 z-[60]" onMouseDown={() => setPos(null)}>
            <div role="menu" onMouseDown={(e) => e.stopPropagation()} className="mc-pop absolute w-52 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-2xl dark:border-white/[0.08] dark:bg-[#0F1526]" style={{ top: pos.top, left: pos.left }}>
              {visible.map((it) => (
                <button
                  key={it.label}
                  role="menuitem"
                  type="button"
                  onClick={() => {
                    setPos(null);
                    it.onSelect();
                  }}
                  className={`flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[12.5px] font-medium transition-colors ${it.danger ? "text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/10" : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-white/[0.06]"}`}
                >
                  <it.icon className="h-4 w-4 opacity-70" />
                  {it.label}
                </button>
              ))}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

function ModalShell({ labelId, title, subtitle, onClose, children, maxWidth = "sm:max-w-lg" }: { labelId: string; title: string; subtitle?: string; onClose: () => void; children: ReactNode; maxWidth?: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/55 backdrop-blur-sm">
      <div className="flex min-h-full items-end justify-center sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
        <div role="dialog" aria-modal="true" aria-labelledby={labelId} className={`mc-pop relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200/80 bg-white shadow-2xl sm:rounded-2xl dark:border-white/[0.08] dark:bg-[#0A0F1E] ${maxWidth}`}>
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-white/[0.06]">
            <div>
              <h3 id={labelId} className="text-[16px] font-semibold tracking-tight text-slate-900 dark:text-white">{title}</h3>
              {subtitle && <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
            <button type="button" onClick={onClose} aria-label="Close" className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] ${focusRing}`}>
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </div>
      </div>
    </div>,
    document.body
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] font-medium text-slate-700 dark:text-slate-300">{label}</span>
      {children}
    </label>
  );
}

/* ────────────────────────────── Overview widgets ────────────────────────────── */

function StatCard({ icon: Icon, label, value, hint, tone, delay, trend }: { icon: LucideIcon; label: string; value: number; hint: string; tone: "violet" | "indigo" | "amber" | "sky"; delay: number; trend?: string }) {
  const shown = useCountUp(value);
  const ref = useRef<HTMLDivElement>(null);
  const tones = {
    violet: "bg-violet-50 text-violet-500 ring-violet-100 dark:bg-violet-500/10 dark:text-violet-300 dark:ring-violet-500/20",
    indigo: "bg-indigo-50 text-indigo-500 ring-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-300 dark:ring-indigo-500/20",
    amber: "bg-amber-50 text-amber-500 ring-amber-100 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-500/20",
    sky: "bg-sky-50 text-sky-500 ring-sky-100 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-500/20",
  };
  const move = (e: ReactMouseEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <div ref={ref} onMouseMove={move} className={`${panel} mc-rise group relative overflow-hidden px-5 py-4 transition duration-300 hover:-translate-y-0.5 hover:border-slate-200 hover:shadow-[0_16px_32px_-20px_rgba(79,70,229,0.45)] dark:hover:border-white/[0.12]`} style={{ animationDelay: `${delay}ms` }}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: "radial-gradient(200px circle at var(--mx, 50%) var(--my, 50%), rgba(139,92,246,0.12), transparent 70%)" }} />
      <div className="relative flex items-center gap-3.5">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 transition-transform duration-300 group-hover:scale-105 ${tones[tone]}`}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400 dark:text-slate-500">{label}</p>
            {trend && (
              <span className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-3 w-3" strokeWidth={2.2} />
                {trend}
              </span>
            )}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-[26px] font-medium leading-none tracking-tight tabular-nums text-slate-900 dark:text-white">{shown}</span>
          </div>
          <p className="mt-1.5 truncate text-[11.5px] text-slate-400 dark:text-slate-500">{hint}</p>
        </div>
      </div>
    </div>
  );
}

function GrowthChart({ values, labels }: { values: number[]; labels: string[] }) {
  const W = 640, H = 240, L = 36, R = 14, T = 16, B = 28;
  const n = values.length;
  const min = Math.min(...values), max = Math.max(...values);
  const pad = Math.max(2, (max - min) * 0.15);
  const lo = Math.max(0, Math.floor((min - pad) / 5) * 5);
  const hi = Math.max(lo + 5, Math.ceil((max + pad) / 5) * 5);
  const x = (i: number) => L + ((W - L - R) * i) / (n - 1);
  const y = (v: number) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const pts: [number, number][] = values.map((v, i) => [x(i), y(v)]);
  const line = smoothPath(pts);
  const area = `${line} L${x(n - 1)},${H - B} L${x(0)},${H - B} Z`;
  const ticks = [0, 1, 2, 3].map((k) => Math.round(lo + ((hi - lo) * k) / 3));
  const xLabels = Array.from({ length: 6 }, (_, k) => Math.round(((n - 1) * k) / 5));
  const [hover, setHover] = useState<number | null>(null);
  const idx = hover ?? n - 1;
  const leftPct = Math.min(88, Math.max(12, (x(idx) / W) * 100));

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-none"
        role="img"
        aria-label={`Catalogue growth chart, ${values[n - 1]} tracks`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const vx = ((e.clientX - r.left) / r.width) * W;
          setHover(Math.min(n - 1, Math.max(0, Math.round(((vx - L) / (W - L - R)) * (n - 1)))));
        }}
        onPointerLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="mc-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="mc-line" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} className="stroke-slate-200 dark:stroke-white/10" strokeDasharray="3 5" />
            <text x={L - 8} y={y(t) + 3.5} textAnchor="end" className="fill-slate-400 text-[10px]">{t}</text>
          </g>
        ))}
        <path d={area} fill="url(#mc-area)" className="mc-fade" />
        <path d={line} fill="none" stroke="url(#mc-line)" strokeWidth="2.6" strokeLinecap="round" pathLength={1} className="mc-draw" />
        {hover !== null && <line x1={x(idx)} x2={x(idx)} y1={T} y2={H - B} className="stroke-violet-400/50" strokeDasharray="3 3" />}
        {xLabels.map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} className="fill-slate-400 text-[10px]">{labels[i]}</text>
        ))}
      </svg>

      <div aria-hidden="true" className="pointer-events-none absolute" style={{ left: `${(x(idx) / W) * 100}%`, top: `${(y(values[idx]) / H) * 100}%` }}>
        <span className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full bg-violet-500 opacity-70" style={{ animation: "mc-ping 1.8s cubic-bezier(0,0,.2,1) infinite" }} />
        <span className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full border-2 border-white bg-violet-600 shadow dark:border-[#0A0F1E]" />
      </div>
      <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-medium text-white shadow-lg transition-[left,top] duration-150 dark:bg-violet-500" style={{ left: `${leftPct}%`, top: `calc(${(y(values[idx]) / H) * 100}% - 12px)` }}>
        {values[idx]} tracks <span className="ml-1 text-white/60">{labels[idx]}</span>
      </div>
    </div>
  );
}

function PrepDonut({ counts, total }: { counts: Record<Prep, number>; total: number }) {
  const R = 62, C = 2 * Math.PI * R, gap = 3;
  const [on, setOn] = useState(false);
  const [hover, setHover] = useState<Prep | null>(null);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  const order: Prep[] = ["READY", "PROCESSING", "PENDING", "FAILED"];
  const centre = useCountUp(hover ? counts[hover] : total, 500);
  let acc = 0;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-center xl:flex-col">
      <div className="relative h-[170px] w-[170px] shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
          <circle cx="80" cy="80" r={R} fill="none" strokeWidth="14" className="stroke-slate-100 dark:stroke-white/[0.06]" />
          {order.map((k, i) => {
            const len = total ? (counts[k] / total) * C : 0;
            const seg = (
              <circle
                key={k}
                cx="80"
                cy="80"
                r={R}
                fill="none"
                stroke={PREP[k].color}
                strokeWidth={hover === k ? 17 : 14}
                strokeDasharray={`${on ? Math.max(0, len - gap) : 0} ${C}`}
                strokeDashoffset={-acc}
                style={{ transition: `stroke-dasharray 1.1s cubic-bezier(.22,1,.36,1) ${i * 120}ms, stroke-width .25s, opacity .25s`, opacity: hover && hover !== k ? 0.25 : 1 }}
              />
            );
            acc += len;
            return seg;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[30px] font-semibold leading-none tabular-nums tracking-tight">{centre}</span>
          <span className="mt-1 text-[10px] font-medium tracking-[0.14em] text-slate-400">{hover ? PREP[hover].label.toUpperCase() : "TRACKS"}</span>
        </div>
      </div>

      <ul className="w-full max-w-xs space-y-1 sm:flex-1 xl:flex-none">
        {order.map((k) => (
          <li key={k} onMouseEnter={() => setHover(k)} onMouseLeave={() => setHover(null)} className={`flex items-center gap-3 rounded-lg px-2.5 py-1.5 text-[12.5px] transition-colors ${hover === k ? "bg-slate-50 dark:bg-white/[0.04]" : ""}`}>
            <span className="h-2 w-2 rounded-full" style={{ background: PREP[k].color }} />
            <span className="flex-1 text-slate-600 dark:text-slate-300">{PREP[k].label}</span>
            <span className="font-semibold tabular-nums">{counts[k]}</span>
            <span className="w-12 text-right tabular-nums text-slate-400">{total ? ((counts[k] / total) * 100).toFixed(1) : "0.0"}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ────────────────────────────── Track table ────────────────────────────── */

function TrackTable({
  rows,
  styleMap,
  playingId,
  isPlaying,
  selected,
  onSelect,
  onSelectAll,
  onOpen,
  onPlay,
  onToggleActive,
  menuFor,
}: {
  rows: Track[];
  styleMap: Map<string, MusicStyle>;
  playingId: string | null;
  isPlaying: boolean;
  selected?: Set<string>;
  onSelect?: (id: string) => void;
  onSelectAll?: (checked: boolean) => void;
  onOpen: (t: Track) => void;
  onPlay: (t: Track) => void;
  onToggleActive: (t: Track, v: boolean) => void;
  menuFor: (t: Track) => MenuItem[];
}) {
  const selectable = !!selected;
  const allSelected = selectable && rows.length > 0 && rows.every((r) => selected!.has(r.id));
  const th = "whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400";
  return (
    <div className="overflow-x-auto [scrollbar-width:thin]">
      <table className="w-full min-w-[920px] border-collapse text-left">
        <thead className="bg-slate-50/70 dark:bg-white/[0.02]">
          <tr className="border-b border-slate-100 dark:border-white/[0.06]">
            {/* {selectable && (
              <th className="w-10 py-3 pl-5 pr-1">
                <input type="checkbox" aria-label="Select all tracks on this page" checked={allSelected} onChange={(e) => onSelectAll?.(e.target.checked)} className="h-4 w-4 cursor-pointer accent-violet-600" />
              </th>
            )} */}
            <th className={`${th} ${selectable ? "" : "pl-5"}`}>Track</th>
            <th className={th}>Style</th>
            <th className={th}>BPM</th>
            <th className={th}>Key</th>
            <th className={th}>Preparation</th>
            <th className={th}>Licence</th>
            <th className={th}>Active</th>
            <th className={th}>Updated</th>
            <th className={`${th} pr-5 text-right`}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-[13px] dark:divide-white/[0.06]">
          {rows.map((t, i) => {
            const current = playingId === t.id;
            const playing = current && isPlaying;
            const style = styleMap.get(t.styleId);
            return (
              <tr
                key={t.id}
                onClick={() => onOpen(t)}
                className={`mc-rise group cursor-pointer transition-colors ${current ? "bg-violet-50/60 dark:bg-violet-500/[0.07]" : "hover:bg-slate-50/70 dark:hover:bg-white/[0.03]"}`}
                style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}
              >
                {/* {selectable && (
                  <td className="py-3 pl-5 pr-1" onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" aria-label={`Select ${t.code}`} checked={selected!.has(t.id)} onChange={() => onSelect?.(t.id)} className="h-4 w-4 cursor-pointer accent-violet-600" />
                  </td>
                )} */}
                <td className={`px-3 py-3 ${selectable ? "" : "pl-5"}`}>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlay(t);
                      }}
                      aria-label={playing ? `Pause ${t.title}` : `Play ${t.title}`}
                      className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition duration-300 active:scale-90 ${focusRing} ${current ? "bg-violet-600 text-white shadow-[0_6px_14px_-4px_rgba(124,58,237,0.7)]" : "bg-violet-100 text-violet-600 group-hover:scale-110 group-hover:bg-violet-600 group-hover:text-white dark:bg-violet-500/15 dark:text-violet-300"}`}
                    >
                      {playing ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />}
                    </button>
                    <div className="min-w-0">
                      <p className={`truncate text-[12.5px] font-semibold tracking-wide ${mono}`}>{t.code}</p>
                      <p className="mt-0.5 flex max-w-[240px] items-center gap-2 truncate text-[12px] text-slate-500 dark:text-slate-400">
                        {playing && <Equalizer playing className="h-3 text-violet-500" />}
                        <span className="truncate">{t.title}</span>
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3"><StyleChip style={style} /></td>
                <td className="px-3 py-3 tabular-nums text-slate-600 dark:text-slate-300">{t.bpm}</td>
                <td className="whitespace-nowrap px-3 py-3 text-slate-600 dark:text-slate-300">{t.key}</td>
                <td className="px-3 py-3"><PrepChip prep={t.prep} /></td>
                <td className="px-3 py-3"><LicenceChip status={t.licence} /></td>
                <td className="px-3 py-3"><Switch checked={t.active} onChange={(v) => onToggleActive(t, v)} label={`${t.active ? "Deactivate" : "Activate"} ${t.code}`} /></td>
                <td className="whitespace-nowrap px-3 py-3 text-[12px] tabular-nums text-slate-500 dark:text-slate-400">{fmtDate(t.updatedAt)}</td>
                <td className="py-3 pl-3 pr-5 text-right"><RowMenu items={menuFor(t)} label={`Actions for ${t.code}`} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Pagination({ current, pages, from, total, onPage }: { current: number; pages: number; from: number; total: number; onPage: (p: number) => void }) {
  const size = Math.min(5, pages);
  let start = Math.max(1, current - Math.floor(size / 2));
  if (start + size - 1 > pages) start = pages - size + 1;
  const nums = Array.from({ length: size }, (_, i) => start + i);
  const btn = `flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 ${focusRing}`;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 dark:border-white/[0.06]">
      <p className="text-[12px] text-slate-400">
        Showing <b className="font-medium text-slate-700 dark:text-slate-300">{total ? from + 1 : 0}</b> to <b className="font-medium text-slate-700 dark:text-slate-300">{Math.min(from + PAGE_SIZE, total)}</b> of <b className="font-medium text-slate-700 dark:text-slate-300">{total}</b> tracks
      </p>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          <button type="button" aria-label="Previous page" disabled={current === 1} onClick={() => onPage(current - 1)} className={btn}><ChevronLeft className="h-4 w-4" /></button>
          {nums.map((p) => (
            <button key={p} type="button" onClick={() => onPage(p)} aria-current={p === current ? "page" : undefined} className={`h-9 min-w-9 rounded-lg px-2.5 text-[12.5px] font-medium tabular-nums transition ${focusRing} ${p === current ? "bg-violet-600 text-white shadow-[0_6px_14px_-6px_rgba(124,58,237,0.7)]" : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/[0.06]"}`}>{p}</button>
          ))}
          <button type="button" aria-label="Next page" disabled={current === pages} onClick={() => onPage(current + 1)} className={btn}><ChevronRight className="h-4 w-4" /></button>
        </nav>
      )}
    </div>
  );
}

/* ────────────────────────────── Track drawer ────────────────────────────── */

function TrackDrawer({
  track,
  style,
  tab,
  setTab,
  isCurrent,
  isPlaying,
  progress,
  onPlay,
  onSeek,
  onClose,
  onPrepare,
  onToggleActive,
  onVerify,
  onEdit,
  onEditLicence,
}: {
  track: Track;
  style?: MusicStyle;
  tab: DrawerTab;
  setTab: (t: DrawerTab) => void;
  isCurrent: boolean;
  isPlaying: boolean;
  progress: number;
  onPlay: () => void;
  onSeek: (p: number) => void;
  onClose: () => void;
  onPrepare: () => void;
  onToggleActive: (v: boolean) => void;
  onVerify: () => void;
  onEdit: () => void;
  onEditLicence: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const eligible = track.prep === "READY" && track.licence === "VERIFIED" && track.active;
  const reasons = [track.prep !== "READY" && "Audio isn't prepared yet", track.licence !== "VERIFIED" && "Licence isn't verified", !track.active && "Track is inactive"].filter(Boolean) as string[];
  const created = Date.parse(track.createdAt);
  const steps = [
    { label: "Track uploaded", desc: "Original audio received and analysed.", at: created, state: "done" as const },
    { label: "Preparation started", desc: "Audio normalisation and processing initiated.", at: created + 60_000, state: track.prep === "PENDING" ? ("todo" as const) : ("done" as const) },
    {
      label: track.prep === "FAILED" ? "Preparation failed" : "Preparation completed",
      desc: track.prep === "FAILED" ? "Validation failed. Retry preparation to try again." : "Audio prepared, validated and ready for composition.",
      at: created + 120_000,
      state: track.prep === "READY" ? ("done" as const) : track.prep === "FAILED" ? ("fail" as const) : track.prep === "PROCESSING" ? ("busy" as const) : ("todo" as const),
    },
  ];
  const elapsed = progress * track.durationSec;

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside role="dialog" aria-modal="true" aria-label={`${track.title} details`} className="mc-slide flex h-full w-full max-w-[480px] flex-col bg-[#F7F6FC] shadow-2xl dark:bg-[#0A0F1E]">
        {/* Hero */}
        <div className="relative shrink-0 overflow-hidden px-6 pb-5 pt-5" style={{ background: `linear-gradient(160deg, ${style?.from ?? "#8B5CF6"}22, transparent 70%)` }}>
          <button type="button" onClick={onClose} aria-label="Close details" className={`absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-lg bg-white/70 text-slate-500 transition hover:text-slate-900 dark:bg-white/10 dark:text-slate-300 ${focusRing}`}>
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-5 pt-4">
            <div className="-ml-3 shrink-0 scale-[0.8]"><Vinyl style={style} spinning={isCurrent && isPlaying} /></div>
            <div className="min-w-0 -ml-2">
              <p className={`truncate text-[11px] tracking-wide text-slate-400 ${mono}`}>{track.code}</p>
              <h3 className="mt-1 text-[19px] font-semibold leading-tight tracking-tight text-slate-900 dark:text-white">{track.title}</h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5"><StyleChip style={style} /><PrepChip prep={track.prep} /><LicenceChip status={track.licence} /></div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/80 p-3 backdrop-blur dark:border-white/[0.08] dark:bg-white/[0.04]">
            <button type="button" onClick={onPlay} aria-label={isCurrent && isPlaying ? "Pause" : "Play"} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-600 text-white shadow-[0_8px_16px_-6px_rgba(124,58,237,0.7)] transition active:scale-90 ${focusRing}`}>
              {isCurrent && isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </button>
            <div className="min-w-0 flex-1"><Waveform seed={track.code} progress={isCurrent ? progress : 0} bars={48} height={36} onSeek={track.prep === "READY" ? onSeek : undefined} /></div>
            <span className="w-[72px] shrink-0 text-right text-[11px] tabular-nums text-slate-400">{fmtTime(isCurrent ? elapsed : 0)} / {fmtTime(track.durationSec)}</span>
          </div>
        </div>

        {/* Tabs */}
        <div role="tablist" className="flex shrink-0 gap-1 border-b border-slate-200/70 px-6 dark:border-white/[0.08]">
          {(["overview", "licence", "preparation"] as DrawerTab[]).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)} className={`relative px-3 py-3 text-[13px] font-medium capitalize transition-colors ${focusRing} ${tab === t ? "text-violet-700 dark:text-violet-300" : "text-slate-500 hover:text-slate-800 dark:text-slate-400"}`}>
              {t}
              <span className={`absolute inset-x-2 -bottom-px h-[2px] rounded-full bg-violet-500 transition-transform duration-300 ${tab === t ? "scale-x-100" : "scale-x-0"}`} />
            </button>
          ))}
        </div>

        {/* Body */}
        <div key={tab} className="mc-rise min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5 text-[13px]">
          {tab === "overview" && (
            <>
              <p className="leading-relaxed text-slate-600 dark:text-slate-300">{track.description}</p>
              <dl className={`${panel} grid grid-cols-2 gap-px overflow-hidden bg-slate-200/70 dark:bg-white/[0.06]`}>
                {([["BPM", track.bpm], ["Musical key", track.key], ["Loopable", track.loopable ? "Yes" : "No"], ["Duration", fmtTime(track.durationSec)], ["Created", fmtDate(track.createdAt)], ["Updated", fmtDate(track.updatedAt)]] as [string, ReactNode][]).map(([k, v]) => (
                  <div key={k} className="bg-white p-3.5 dark:bg-[#0A0F1E]"><dt className="text-[11px] text-slate-400">{k}</dt><dd className="mt-1 font-medium">{v}</dd></div>
                ))}
              </dl>
              <div className={`flex items-start gap-3 rounded-2xl border p-4 ${eligible ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300" : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300"}`}>
                {eligible ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                <div>
                  <p className="font-semibold">Composition eligibility</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed opacity-90">{eligible ? "This track meets every requirement and is available for NameTune, SmartBiz and BdayHype." : `Not available for composition: ${reasons.join(", ").toLowerCase()}.`}</p>
                </div>
              </div>
            </>
          )}

          {tab === "licence" && (
            <>
              <dl className={`${panel} divide-y divide-slate-100 px-4 dark:divide-white/[0.06]`}>
                {([["Licence type", track.licenceType], ["Attribution", track.attribution], ["Commercial use", track.commercialUse ? "Allowed" : "Not allowed"], ["Verification", <LicenceChip key="v" status={track.licence} />]] as [string, ReactNode][]).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-4 py-3"><dt className="text-slate-400">{k}</dt><dd className="font-medium">{v}</dd></div>
                ))}
                <div className="flex items-center justify-between gap-4 py-3"><dt className="text-slate-400">Reference</dt><dd className={`truncate text-[12px] text-violet-600 dark:text-violet-300 ${mono}`}>{track.reference}</dd></div>
              </dl>
              <div className="flex gap-2.5">
                <button type="button" onClick={onEditLicence} className={`${btnSecondary} flex-1`}><Pencil className="h-4 w-4" />Edit licence</button>
                {track.licence === "UNVERIFIED" && <button type="button" onClick={onVerify} className={`${btnPrimary} flex-1`}><ShieldCheck className="h-4 w-4" />Verify licence</button>}
              </div>
            </>
          )}

          {tab === "preparation" && (
            <ol className={`${panel} space-y-0 p-5`}>
              {steps.map((s, i) => {
                const palette = s.state === "done" ? "bg-emerald-500 text-white" : s.state === "fail" ? "bg-rose-500 text-white" : s.state === "busy" ? "bg-sky-500 text-white" : "bg-slate-200 text-slate-400 dark:bg-white/10";
                return (
                  <li key={s.label} className="relative flex gap-3.5 pb-6 last:pb-0">
                    {i < steps.length - 1 && <span className={`absolute left-[11px] top-6 h-[calc(100%-1.5rem)] w-px ${s.state === "done" ? "bg-emerald-300" : "bg-slate-200 dark:bg-white/10"}`} />}
                    <span className={`relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${palette}`}>
                      {s.state === "done" ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : s.state === "fail" ? <X className="h-3.5 w-3.5" /> : s.state === "busy" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Clock className="h-3 w-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3"><p className="font-semibold">{s.label}</p>{s.state === "done" && <span className="shrink-0 text-[11px] tabular-nums text-slate-400">{fmtDate(new Date(s.at).toISOString())}</span>}</div>
                      <p className="mt-0.5 text-[12px] text-slate-500 dark:text-slate-400">{s.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200/70 bg-white px-6 py-4 dark:border-white/[0.08] dark:bg-[#0A0F1E]">
          <label className="flex items-center gap-2.5 text-[12.5px] font-medium">
            <Switch checked={track.active} onChange={onToggleActive} label="Active" />
            {track.active ? "Active" : "Inactive"}
          </label>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onEdit} className={btnSecondary}><Pencil className="h-4 w-4" />Edit metadata</button>
            {(track.prep === "FAILED" || track.prep === "PENDING") && (
              <button type="button" onClick={onPrepare} className={btnPrimary}><RotateCcw className="h-4 w-4" />{track.prep === "FAILED" ? "Retry preparation" : "Prepare now"}</button>
            )}
          </div>
        </div>
      </aside>
    </div>,
    document.body
  );
}

/* ────────────────────────────── Upload & style modals ────────────────────────────── */

const TRACK_KEYS = ["C Minor", "C Major", "A Minor", "F Major", "D Major", "G Minor", "E Minor", "B♭ Major"];

function StyleModal({ onClose, onCreate, existing, initial }: { onClose: () => void; onCreate: (s: { name: string; code: string; description: string }) => void; existing: string[]; initial?: { name: string; code: string; description: string } }) {
  const editing = !!initial;
  const [name, setName] = useState(initial?.name ?? "");
  const [code, setCode] = useState(initial?.code ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const finalCode = (code || name).toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "");
  const dup = existing.includes(finalCode);
  return (
    <ModalShell labelId="style-title" title={editing ? "Edit music style" : "Create music style"} subtitle="Styles group instrumental tracks in the catalogue." onClose={onClose}>
      <form className="space-y-4 p-6 text-[13px]" onSubmit={(e) => { e.preventDefault(); if (name.trim() && finalCode && !dup) onCreate({ name: name.trim(), code: finalCode, description: description.trim() }); }}>
        <Field label="Name"><input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Highlife" className={inputCls} /></Field>
        <Field label="Code"><input value={code} onChange={(e) => setCode(e.target.value)} placeholder={finalCode || "HIGHLIFE"} className={`${inputCls} ${mono}`} /></Field>
        {dup && <p className="text-[12px] text-rose-600">A style with the code {finalCode} already exists.</p>}
        <Field label="Description"><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={`${inputCls} h-auto resize-none py-2.5`} placeholder="A short description for admins" /></Field>
        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-5 dark:border-white/[0.06]"><button type="button" onClick={onClose} className={btnSecondary}>Cancel</button><button type="submit" disabled={!name.trim() || dup} className={btnPrimary}>{editing ? "Save changes" : "Create style"}</button></div>
      </form>
    </ModalShell>
  );
}

function EditTrackModal({ track, onClose, onSubmit }: { track: Track; onClose: () => void; onSubmit: (d: { title: string; description: string; bpm: number; key: string; loopable: boolean }) => void }) {
  const [title] = useState(track.title);
  const [description] = useState(track.description);
  const [bpm, setBpm] = useState(String(track.bpm));
  const [key, setKey] = useState(track.key || TRACK_KEYS[0]);
  const [loopable, setLoopable] = useState(track.loopable);
  const bpmNum = Number(bpm);
  const bpmValid = bpmNum >= 40 && bpmNum <= 240;
  return (
    <ModalShell labelId="track-edit-title" title="Edit track metadata" subtitle={`${track.code} · update title, tempo, key and loop settings.`} onClose={onClose}>
      <form
        className="space-y-4 p-6 text-[13px]"
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim() && bpmValid) onSubmit({ title: title.trim(), description: description.trim(), bpm: bpmNum, key, loopable });
        }}
      >
        {track.active && (
          <p className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12px] text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            This track is active. The API requires it to be deactivated before metadata can be modified.
          </p>
        )}
        {/* <Field label="Title"><input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} /></Field>
        <Field label="Description"><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className={`${inputCls} h-auto resize-none py-2.5`} /></Field> */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="BPM"><input inputMode="numeric" value={bpm} onChange={(e) => setBpm(e.target.value.replace(/\D/g, "").slice(0, 3))} className={inputCls} />{!bpmValid && <p className="mt-1.5 text-[11.5px] text-rose-500">BPM must be between 40 and 240.</p>}</Field>
          <Field label="Musical key">
            <FilterSelect label="Musical key" value={key} onChange={setKey} options={TRACK_KEYS.map((k) => ({ value: k, label: k }))} />
          </Field>
        </div>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 px-4 py-3 dark:border-white/[0.08]">
          <div>
            <p className="text-[13px] font-medium text-slate-800 dark:text-slate-200">Loopable</p>
            <p className="text-[12px] text-slate-400">Track can be looped seamlessly in compositions.</p>
          </div>
          <Switch checked={loopable} onChange={setLoopable} label="Loopable" />
        </div>
        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-5 dark:border-white/[0.06]"><button type="button" onClick={onClose} className={btnSecondary}>Cancel</button><button type="submit" disabled={!title.trim() || !bpmValid} className={btnPrimary}>Save changes</button></div>
      </form>
    </ModalShell>
  );
}

const LICENCE_TYPE_OPTIONS = [
  { value: "ROYALTY_FREE", label: "Royalty Free" },
  { value: "LICENSED", label: "Licensed" },
  { value: "CREATIVE_COMMONS", label: "Creative Commons" },
];

function EditLicenceModal({ track, onClose, onSubmit }: { track: Track; onClose: () => void; onSubmit: (d: { licenceType: string; licenceReference: string | null; attribution: string | null; commercialUseAllowed: boolean }) => void }) {
  const [licenceType, setLicenceType] = useState(LICENCE_TYPE_TO_API[track.licenceType] ?? "ROYALTY_FREE");
  const [reference, setReference] = useState(track.reference);
  const [attribution, setAttribution] = useState(track.attribution);
  const [commercialUse, setCommercialUse] = useState(track.commercialUse);
  return (
    <ModalShell labelId="licence-edit-title" title="Edit track licence" subtitle={`${track.code} · licence type, reference, attribution and commercial use.`} onClose={onClose}>
      <form
        className="space-y-4 p-6 text-[13px]"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ licenceType, licenceReference: reference.trim() || null, attribution: attribution.trim() || null, commercialUseAllowed: commercialUse });
        }}
      >
        {track.active && (
          <p className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[12px] text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            This track is active. The API requires it to be deactivated before the licence can be modified.
          </p>
        )}
        <Field label="Licence type">
          <FilterSelect label="Licence type" value={licenceType} onChange={setLicenceType} options={LICENCE_TYPE_OPTIONS} />
        </Field>
        <Field label="Licence reference">
          <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="https://…" className={inputCls} />
        </Field>
        <Field label="Attribution">
          <input value={attribution} onChange={(e) => setAttribution(e.target.value)} placeholder="e.g. Kiravale" className={inputCls} />
        </Field>
        <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 px-4 py-3 dark:border-white/[0.08]">
          <div>
            <p className="text-[13px] font-medium text-slate-800 dark:text-slate-200">Commercial use allowed</p>
            <p className="text-[12px] text-slate-400">Track may be used in commercial compositions.</p>
          </div>
          <Switch checked={commercialUse} onChange={setCommercialUse} label="Commercial use allowed" />
        </div>
        <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-5 dark:border-white/[0.06]"><button type="button" onClick={onClose} className={btnSecondary}>Cancel</button><button type="submit" className={btnPrimary}>Save changes</button></div>
      </form>
    </ModalShell>
  );
}

/* ────────────────────────────── Page ────────────────────────────── */

export default function MusicCataloguePage() {
  const { toast } = useToast();

  const stylesQuery = useMusicStyles();
  const tracksQuery = useMusicTracks();
  const summaryQuery = useMusicCatalogueSummary();
  const summary = summaryQuery.data;

  const styles = useMemo(() => (stylesQuery.data ?? []).map(toUiStyle), [stylesQuery.data]);
  const tracks = useMemo(() => (tracksQuery.data?.content ?? []).map(toUiTrack), [tracksQuery.data]);
  const styleMap = useMemo(() => new Map(styles.map((s) => [s.id, s])), [styles]);

  const [tab, setTab] = useState<TabId>("overview");
  const [range, setRange] = useState<Range>("30D");

  // Tracks tab filters
  const [q, setQ] = useState("");
  const [fStyle, setFStyle] = useState("ALL");
  const [fPrep, setFPrep] = useState("ALL");
  const [fLicence, setFLicence] = useState("ALL");
  const [fActive, setFActive] = useState("ALL");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // Styles tab
  const [styleQ, setStyleQ] = useState("");
  const [styleFilter, setStyleFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  // Overlays
  const [openId, setOpenId] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>("overview");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [styleModalOpen, setStyleModalOpen] = useState(false);
  const [editingStyle, setEditingStyle] = useState<MusicStyle | null>(null);
  const [editingTrack, setEditingTrack] = useState<Track | null>(null);
  const [editingLicence, setEditingLicence] = useState<Track | null>(null);

  // Player (real playback via HTMLAudioElement fed by the track's media URL)
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const playingTrack = tracks.find((t) => t.id === playingId) ?? null;
  const openTrack = tracks.find((t) => t.id === openId) ?? null;
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    const onTime = () => setProgress(audio.duration ? audio.currentTime / audio.duration : 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      setProgress(0);
    };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audioRef.current = audio;
    return () => {
      audio.pause();
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audioRef.current = null;
    };
  }, []);

  /* ----- derived ----- */
  const counts = useMemo(() => {
    const c: Record<Prep, number> = { READY: 0, PROCESSING: 0, PENDING: 0, FAILED: 0 };
    tracks.forEach((t) => c[t.prep]++);
    return c;
  }, [tracks]);
  const total = tracks.length;
  const activeCount = tracks.filter((t) => t.active).length;
  const series = useMemo(() => growthSeries(range, total), [range, total]);
  const growth = series.values[series.values.length - 1] - series.values[0];

  const recent = useMemo(() => [...tracks].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5), [tracks]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return tracks.filter((t) => {
      if (fStyle !== "ALL" && t.styleId !== fStyle) return false;
      if (fPrep !== "ALL" && t.prep !== fPrep) return false;
      if (fLicence !== "ALL" && t.licence !== fLicence) return false;
      if (fActive === "ACTIVE" && !t.active) return false;
      if (fActive === "INACTIVE" && t.active) return false;
      return !s || t.code.toLowerCase().includes(s) || t.title.toLowerCase().includes(s);
    });
  }, [tracks, q, fStyle, fPrep, fLicence, fActive]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const from = (current - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(from, from + PAGE_SIZE);
  const hasFilters = q !== "" || fStyle !== "ALL" || fPrep !== "ALL" || fLicence !== "ALL" || fActive !== "ALL";

  const styleRows = useMemo(() => {
    const s = styleQ.trim().toLowerCase();
    return styles.filter((st) => (styleFilter === "ALL" || (styleFilter === "ACTIVE") === st.active) && (!s || st.name.toLowerCase().includes(s) || st.code.toLowerCase().includes(s)));
  }, [styles, styleQ, styleFilter]);
  const styleCounts = useMemo(() => {
    const m = new Map<string, number>();
    tracks.forEach((t) => m.set(t.styleId, (m.get(t.styleId) || 0) + 1));
    return m;
  }, [tracks]);
  const maxStyleCount = Math.max(1, ...styleCounts.values());

  /* ----- mutations ----- */
  const createStyle = useCreateMusicStyle();
  const setStyleActive = useSetMusicStyleActive();
  const uploadTrack = useUploadMusicTrack();
  const prepareTrack = usePrepareMusicTrack();
  const activateTrack = useActivateMusicTrack();
  const deactivateTrack = useDeactivateMusicTrack();
  const verifyLicence = useVerifyMusicTrackLicence();
  const revokeLicence = useRevokeMusicTrackLicence();
  const updateStyle = useUpdateMusicStyle();
  const updateMetadata = useUpdateMusicTrackMetadata();
  const updateLicence = useUpdateMusicTrackLicence();

  const onApiError = (title: string) => (e: unknown) =>
    toast({ variant: "error", title, description: e instanceof Error ? e.message : "Please try again." });

  /* ----- actions ----- */
  const prepare = (t: Track) => {
    prepareTrack.mutate(t.id, {
      onSuccess: () => toast({ variant: "success", title: "Preparation started", description: `${t.code} is being prepared for composition.` }),
      onError: onApiError("Preparation failed"),
    });
  };

  const toggleActive = (t: Track, v: boolean) => {
    if (v && (t.prep !== "READY" || t.licence !== "VERIFIED")) {
      toast({ variant: "error", title: "Can't activate track", description: "Only prepared tracks with a verified licence can be activated." });
      return;
    }
    (v ? activateTrack : deactivateTrack).mutate(t.id, {
      onSuccess: () => toast({ variant: "success", title: v ? "Track activated" : "Track deactivated", description: t.code }),
      onError: onApiError(v ? "Activation failed" : "Deactivation failed"),
    });
  };

  const verify = (t: Track) => {
    verifyLicence.mutate(t.id, {
      onSuccess: () => toast({ variant: "success", title: "Licence verified", description: t.code }),
      onError: onApiError("Licence verification failed"),
    });
  };

  const revoke = (t: Track) => {
    revokeLicence.mutate(t.id, {
      onSuccess: () => toast({ variant: "success", title: "Licence revoked", description: `${t.code} was deactivated.` }),
      onError: onApiError("Licence revocation failed"),
    });
  };

  const play = (t: Track) => {
    if (t.prep !== "READY") {
      toast({ variant: "error", title: "Track isn't ready", description: "Prepare the track before previewing it." });
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (playingId === t.id) {
      if (audio.paused) {
        if (audio.ended || audio.currentTime >= audio.duration - 0.1) audio.currentTime = 0;
        void audio.play().catch(() => toast({ variant: "error", title: "Playback failed", description: "Couldn't play this track." }));
      } else {
        audio.pause();
      }
    } else {
      if (!t.audioUrl) {
        toast({ variant: "error", title: "No audio available", description: `${t.code} has no playable audio file.` });
        return;
      }
      audio.src = t.audioUrl;
      audio.currentTime = 0;
      setPlayingId(t.id);
      setProgress(0);
      void audio.play().catch(() => toast({ variant: "error", title: "Playback failed", description: "Couldn't play this track." }));
    }
  };

  const seek = (p: number) => {
    const audio = audioRef.current;
    if (audio && playingTrack && audio.duration) {
      audio.currentTime = p * audio.duration;
    } else {
      setProgress(p);
    }
  };

  const openDrawer = (t: Track, dt: DrawerTab = "overview") => {
    setOpenId(t.id);
    setDrawerTab(dt);
  };

  const menuFor = (t: Track): MenuItem[] => [
    { label: "View details", icon: Eye, onSelect: () => openDrawer(t) },
    { label: "Edit metadata", icon: Pencil, onSelect: () => setEditingTrack(t) },
    { label: "Manage licence", icon: ShieldCheck, onSelect: () => openDrawer(t, "licence") },
    { label: t.prep === "FAILED" ? "Retry preparation" : "Prepare track", icon: RotateCcw, hidden: t.prep === "READY" || t.prep === "PROCESSING", onSelect: () => prepare(t) },
    { label: t.active ? "Deactivate" : "Activate", icon: Power, onSelect: () => toggleActive(t, !t.active) },
    { label: "Verify licence", icon: ShieldCheck, hidden: t.licence === "VERIFIED", onSelect: () => verify(t) },
    { label: "Revoke licence", icon: ShieldAlert, danger: true, hidden: t.licence !== "VERIFIED", onSelect: () => revoke(t) },
  ];

  const nextCode = (styleId: string) => {
    const st = styleMap.get(styleId);
    return `${st?.code ?? "TRACK"}_${String((styleCounts.get(styleId) || 0) + 1).padStart(3, "0")}`;
  };

  const goToTracks = (styleId?: string) => {
    setFStyle(styleId ?? "ALL");
    setPage(1);
    setTab("tracks");
  };

  const bulk = (kind: "retry" | "deactivate") => {
    const ids = [...selected];
    if (kind === "deactivate") ids.forEach((id) => deactivateTrack.mutate(id));
    else tracks.filter((t) => ids.includes(t.id) && (t.prep === "FAILED" || t.prep === "PENDING")).forEach(prepare);
    toast({ variant: "success", title: kind === "retry" ? "Preparation queued" : "Tracks deactivated", description: `${ids.length} track${ids.length === 1 ? "" : "s"} updated.` });
    setSelected(new Set());
  };

  const setFilter = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
    setSelected(new Set());
  };

  const prepared = counts.READY;

  if (stylesQuery.isLoading || tracksQuery.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <MusicLoader label="Loading catalogue" />
      </div>
    );
  }

  if (uploadOpen) {
    return (
      <UploadTrackPage
        styles={styles}
        nextCode={nextCode}
        onClose={() => setUploadOpen(false)}
        onCreate={(d: NewTrackInput) =>
          uploadTrack.mutateAsync({
            metadata: {
              styleCode: styleMap.get(d.styleId)?.code ?? "",
              code: d.code,
              title: d.title,
              description: d.description || undefined,
              bpm: d.bpm,
              musicalKey: d.key,
              loopable: d.loopable,
              licenceType: LICENCE_TYPE_TO_API[d.licenceType] ?? "ROYALTY_FREE",
              licenceReference: d.reference || null,
              attribution: d.attribution || null,
              commercialUseAllowed: d.commercialUse,
            },
            file: d.file,
            prepareImmediately: true,
          }).then(() => {
            setUploadOpen(false);
            toast({ variant: "success", title: "Track uploaded", description: `${d.code} was uploaded and is being prepared.` });
            goToTracks(d.styleId);
          }).catch(onApiError("Upload failed"))
        }
      />
    );
  }

  return (
    <div className="relative min-h-full bg-[#F7F6FC] dark:bg-transparent">
      <style>{`
        @keyframes mc-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        .mc-rise{opacity:0;animation:mc-rise .6s cubic-bezier(.22,1,.36,1) forwards}
        @keyframes mc-eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
        .mc-eq{transform-origin:50% 100%;animation:mc-eq var(--d,1s) ease-in-out var(--dl,0s) infinite}
        .mc-paused{animation-play-state:paused}
        @keyframes mc-draw{to{stroke-dashoffset:0}}
        .mc-draw{stroke-dasharray:1;stroke-dashoffset:1;animation:mc-draw 1.4s cubic-bezier(.65,0,.35,1) forwards}
        @keyframes mc-fade{from{opacity:0}to{opacity:1}}
        .mc-fade{opacity:0;animation:mc-fade .9s ease .5s forwards}
        @keyframes mc-spin{to{transform:rotate(360deg)}}
        .mc-spin{animation:mc-spin 4.5s linear infinite}
        @keyframes mc-ping{75%,100%{transform:scale(2.6);opacity:0}}
        @keyframes mc-dock{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:none}}
        .mc-dock{animation:mc-dock .5s cubic-bezier(.22,1,.36,1) both}
        @keyframes mc-slide{from{opacity:0;transform:translateX(28px)}to{opacity:1;transform:none}}
        .mc-slide{animation:mc-slide .45s cubic-bezier(.22,1,.36,1) both}
        @keyframes mc-pop{from{opacity:0;transform:scale(.96) translateY(6px)}to{opacity:1;transform:none}}
        .mc-pop{animation:mc-pop .22s ease both}
        @media (prefers-reduced-motion: reduce){
          .mc-rise,.mc-fade,.mc-dock,.mc-slide,.mc-pop{animation:none;opacity:1}
          .mc-draw{animation:none;stroke-dashoffset:0}
          .mc-eq,.mc-spin{animation:none}
        }
      `}</style>

      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-6 p-5 sm:p-6">
        {/* Header */}
        <header className="mc-rise relative overflow-hidden rounded-3xl border border-slate-200/70 bg-white p-6 shadow-[0_1px_2px_rgba(30,27,75,0.04),0_20px_40px_-28px_rgba(79,70,229,0.35)] sm:p-8 dark:border-white/[0.08] dark:bg-[#0A0F1E]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(520px circle at 100% 0%, rgba(139,92,246,0.14), transparent 60%), radial-gradient(420px circle at 0% 100%, rgba(217,70,239,0.08), transparent 60%)" }} />
          <AmbientWave playing={isPlaying} />
          <div className="relative flex flex-wrap items-start justify-between gap-5">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-[11.5px] font-medium text-violet-700 dark:bg-violet-500/10 dark:text-violet-300">
                <Equalizer playing={isPlaying} className="h-3" />
                Audio management
              </span>
              <h1 className="mt-3 text-[32px] font-semibold leading-tight tracking-tight text-[#12111F] sm:text-[38px] dark:text-white">
                Music <span className="bg-gradient-to-r from-violet-600 via-violet-500 to-fuchsia-500 bg-clip-text text-transparent">Catalogue</span>
              </h1>
              <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed font-light text-slate-400 dark:text-slate-400">Manage instrumental tracks, music styles, preparation and commercial licensing for personalised audio composition.</p>
            </div>
            <button type="button" onClick={() => setUploadOpen(true)} className={`${btnPrimary} group h-11 px-5`}>
              <UploadCloud className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5" />
              Upload music track
            </button>
          </div>
          <div className="relative mt-7">
            <SegmentedTabs<TabId>
              value={tab}
              onChange={setTab}
              tabs={[
                { id: "overview", label: "Overview", icon: Layers },
                { id: "tracks", label: "Music tracks", icon: ListMusic, count: total },
                { id: "styles", label: "Music styles", icon: Disc3, count: styles.length },
              ]}
            />
          </div>
        </header>

        <div key={tab} className="mc-rise flex flex-col gap-6">
          {/* ───────────── Overview ───────────── */}
          {tab === "overview" && (
            <>
              <section aria-label="Catalogue summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={Music2} tone="violet" label="Total tracks" value={summary?.totalTracks ?? total} trend={`+${growth} in ${range}`} hint="In the catalogue" delay={0} />
                <StatCard icon={Layers} tone="indigo" label="Prepared tracks" value={summary?.readyTracks ?? prepared} hint={`${total ? (((summary?.readyTracks ?? prepared) / total) * 100).toFixed(1) : 0}% of catalogue`} delay={70} />
                <StatCard icon={Zap} tone="amber" label="Active tracks" value={summary?.activeTracks ?? activeCount} hint={`${total ? (((summary?.activeTracks ?? activeCount) / total) * 100).toFixed(1) : 0}% enabled for composition`} delay={140} />
                <StatCard icon={Disc3} tone="sky" label="Music styles" value={summary?.totalStyles ?? styles.length} hint={`${summary?.activeStyles ?? styles.filter((s) => s.active).length} active`} delay={210} />
              </section>

              <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                <div className={`${panel} p-5 sm:p-6`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[17px] font-medium">Catalogue growth</h2>
                      <p className="mt-0.5 text-[12px] text-slate-400">Total tracks over time</p>
                    </div>
                    <div role="radiogroup" aria-label="Date range" className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/[0.05]">
                      {(["7D", "30D", "90D"] as Range[]).map((r) => (
                        <button key={r} type="button" role="radio" aria-checked={range === r} onClick={() => setRange(r)} className={`h-8 rounded-lg px-3 text-[12px] font-medium transition ${focusRing} ${range === r ? "bg-white text-violet-700 shadow-sm dark:bg-violet-500/20 dark:text-violet-300" : "text-slate-500 hover:text-slate-800 dark:text-slate-400"}`}>{r}</button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4" key={range}><GrowthChart values={series.values} labels={series.labels} /></div>
                </div>

                <div className={`${panel} p-5 sm:p-6`}>
                  <h2 className="text-[17px] font-medium">Preparation status</h2>
                  <p className="mt-0.5 text-[13px] text-slate-400">Hover a status to focus it</p>
                  <div className="mt-5"><PrepDonut counts={counts} total={total} /></div>
                </div>
              </section>

              <section className={`${panel} overflow-hidden`}>
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div>
                    <h2 className="text-[17px] font-medium">Recent Tracks</h2>
                    <p className="mt-0.5 text-[12px] text-slate-400">Latest instrumental tracks added or updated in the catalogue.</p>
                  </div>
                  <button type="button" onClick={() => goToTracks()} className={`group inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12.5px] font-medium text-violet-600 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-500/10 ${focusRing}`}>
                    View all tracks <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
                <TrackTable rows={recent} styleMap={styleMap} playingId={playingId} isPlaying={isPlaying} onOpen={(t) => openDrawer(t)} onPlay={play} onToggleActive={toggleActive} menuFor={menuFor} />
              </section>
            </>
          )}

          {/* ───────────── Tracks ───────────── */}
          {tab === "tracks" && (
            <section className={`${panel} overflow-hidden`}>
              <div className="space-y-3 border-b border-slate-100 p-4 sm:p-5 dark:border-white/[0.06]">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.4fr)]">
                  <FilterSelect label="Style" value={fStyle} onChange={setFilter(setFStyle)} options={[{ value: "ALL", label: "All styles" }, ...styles.map((s) => ({ value: s.id, label: s.name }))]} />
                  <FilterSelect label="Preparation" value={fPrep} onChange={setFilter(setFPrep)} options={[{ value: "ALL", label: "All statuses" }, ...(Object.keys(PREP) as Prep[]).map((p) => ({ value: p, label: PREP[p].label }))]} />
                  <FilterSelect label="Licence" value={fLicence} onChange={setFilter(setFLicence)} options={[{ value: "ALL", label: "All licences" }, { value: "VERIFIED", label: "Verified" }, { value: "UNVERIFIED", label: "Unverified" }]} />
                  <FilterSelect label="Active" value={fActive} onChange={setFilter(setFActive)} options={[{ value: "ALL", label: "Active (all)" }, { value: "ACTIVE", label: "Active only" }, { value: "INACTIVE", label: "Inactive only" }]} />
                  <label className="relative block">
                    <span className="sr-only">Search tracks</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input type="search" value={q} onChange={(e) => setFilter(setQ)(e.target.value)} placeholder="Search by title or code" className={`${inputCls} pl-9`} />
                  </label>
                </div>

                {selected.size > 0 && (
                  <div className="mc-pop flex flex-wrap items-center justify-between gap-3 rounded-xl bg-violet-600 px-4 py-2.5 text-white shadow-[0_10px_24px_-12px_rgba(124,58,237,0.8)]">
                    <p className="text-[13px] font-medium">{selected.size} selected</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" onClick={() => bulk("retry")} className={`inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-[12px] font-medium transition hover:bg-white/25 ${focusRing}`}><RotateCcw className="h-3.5 w-3.5" />Retry preparation</button>
                      <button type="button" onClick={() => bulk("deactivate")} className={`inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/15 px-3 text-[12px] font-medium transition hover:bg-white/25 ${focusRing}`}><Power className="h-3.5 w-3.5" />Deactivate</button>
                      <button type="button" onClick={() => setSelected(new Set())} className={`inline-flex h-8 items-center rounded-lg px-2.5 text-[12px] font-medium text-white/80 hover:text-white ${focusRing}`}>Clear</button>
                    </div>
                  </div>
                )}
              </div>

              {pageRows.length > 0 ? (
                <TrackTable
                  rows={pageRows}
                  styleMap={styleMap}
                  playingId={playingId}
                  isPlaying={isPlaying}
                  selected={selected}
                  onSelect={(id) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; })}
                  onSelectAll={(c) => setSelected((s) => { const n = new Set(s); pageRows.forEach((r) => (c ? n.add(r.id) : n.delete(r.id))); return n; })}
                  onOpen={(t) => openDrawer(t)}
                  onPlay={play}
                  onToggleActive={toggleActive}
                  menuFor={menuFor}
                />
              ) : (
                <div className="flex h-64 flex-col items-center justify-center gap-3 px-6 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-500 dark:bg-violet-500/10"><Search className="h-6 w-6" /></span>
                  <div><p className="text-[14px] font-semibold">No tracks found</p><p className="mt-1 text-[12.5px] text-slate-400">Nothing matches the current filters.</p></div>
                  {hasFilters && <button type="button" className={btnSecondary} onClick={() => { setQ(""); setFStyle("ALL"); setFPrep("ALL"); setFLicence("ALL"); setFActive("ALL"); setPage(1); }}>Clear filters</button>}
                </div>
              )}
              <Pagination current={current} pages={pages} from={from} total={filtered.length} onPage={(p) => { setPage(p); setSelected(new Set()); }} />
            </section>
          )}

          {/* ───────────── Styles ───────────── */}
          {tab === "styles" && (
            <section className={`${panel} overflow-hidden`}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5 dark:border-white/[0.06]">
                <div className="flex flex-1 flex-wrap items-center gap-3">
                  <label className="relative block w-full sm:w-72">
                    <span className="sr-only">Search styles</span>
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input type="search" value={styleQ} onChange={(e) => setStyleQ(e.target.value)} placeholder="Search styles by name or code" className={`${inputCls} pl-9`} />
                  </label>
                  <div role="radiogroup" aria-label="Status" className="flex gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/[0.05]">
                    {(["ALL", "ACTIVE", "INACTIVE"] as const).map((f) => (
                      <button key={f} type="button" role="radio" aria-checked={styleFilter === f} onClick={() => setStyleFilter(f)} className={`h-8 rounded-lg px-3 text-[12px] font-medium capitalize transition ${focusRing} ${styleFilter === f ? "bg-white text-violet-700 shadow-sm dark:bg-violet-500/20 dark:text-violet-300" : "text-slate-500 hover:text-slate-800 dark:text-slate-400"}`}>{f.toLowerCase()}</button>
                    ))}
                  </div>
                </div>
                <button type="button" onClick={() => setStyleModalOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" />Create music style</button>
              </div>

              {styleRows.length === 0 ? (
                <p className="py-16 text-center text-[13px] text-slate-400">No styles match your search.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-white/[0.06]">
                  {styleRows.map((s, i) => {
                    const n = styleCounts.get(s.id) || 0;
                    return (
                      <li key={s.id} className="mc-rise group flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 transition-colors hover:bg-slate-50/70 dark:hover:bg-white/[0.03]" style={{ animationDelay: `${i * 45}ms` }}>
                        <div className="flex min-w-[220px] flex-1 items-center gap-3.5">
                          <div className="transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"><StyleGlyph style={s} size={44} /></div>
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold">{s.name}</p>
                            <p className="mt-0.5 truncate text-[12px] text-slate-500 dark:text-slate-400">{s.description}</p>
                          </div>
                        </div>
                        <span className={`rounded-md bg-slate-100 px-2 py-1 text-[10.5px] text-slate-500 dark:bg-white/[0.06] dark:text-slate-400 ${mono}`}>{s.code}</span>
                        <button type="button" onClick={() => goToTracks(s.id)} title="View tracks in this style" className={`group/n w-40 rounded-lg p-1 text-left ${focusRing}`}>
                          <span className="flex items-baseline justify-between text-[12px]"><span className="text-[15px] font-semibold tabular-nums">{n}</span><span className="inline-flex items-center gap-1 text-slate-400 transition-colors group-hover/n:text-violet-600">tracks <ArrowRight className="h-3 w-3" /></span></span>
                          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10"><span className="block h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${(n / maxStyleCount) * 100}%`, background: `linear-gradient(90deg, ${s.from}, ${s.to})` }} /></span>
                        </button>
                        <span className={`inline-flex w-[88px] items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${s.active ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400"}`}><span className={`h-1.5 w-1.5 rounded-full ${s.active ? "bg-emerald-500" : "bg-slate-400"}`} />{s.active ? "Active" : "Inactive"}</span>
                        <span className="hidden w-[130px] text-[12px] tabular-nums text-slate-400 lg:block">{fmtDate(s.createdAt)}</span>
                        <button type="button" onClick={() => setEditingStyle(s)} title={`Edit ${s.name}`} aria-label={`Edit ${s.name}`} className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200 ${focusRing}`}><Pencil className="h-3.5 w-3.5" /></button>
                        <Switch checked={s.active} disabled={setStyleActive.isPending} onChange={(v) => setStyleActive.mutate({ id: s.id, active: v }, { onError: onApiError("Style update failed") })} label={`${s.active ? "Deactivate" : "Activate"} ${s.name}`} />
                      </li>
                    );
                  })}
                </ul>
              )}
              <p className="border-t border-slate-100 px-5 py-3.5 text-[12px] text-slate-400 dark:border-white/[0.06]">Showing {styleRows.length} of {styles.length} styles</p>
            </section>
          )}
        </div>

        {/* Now playing dock */}
        {playingTrack && (
          <div className="mc-dock sticky bottom-4 z-30 mx-auto w-full max-w-3xl">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/95 p-3 pr-4 text-white shadow-[0_24px_48px_-16px_rgba(30,27,75,0.7)] backdrop-blur-xl sm:gap-4">
              <StyleGlyph style={styleMap.get(playingTrack.styleId)} size={44} playing={isPlaying} />
              <div className="min-w-0 sm:w-44">
                <p className="truncate text-[13px] font-semibold">{playingTrack.title}</p>
                <p className={`truncate text-[10.5px] text-white/50 ${mono}`}>{playingTrack.code}</p>
              </div>
              <button type="button" onClick={() => play(playingTrack)} aria-label={isPlaying ? "Pause" : "Play"} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-slate-900 transition active:scale-90 ${focusRing}`}>
                {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
              </button>
              <div className="hidden min-w-0 flex-1 sm:block"><Waveform seed={playingTrack.code} progress={progress} bars={64} height={32} onSeek={seek} /></div>
              <span className="hidden w-[78px] shrink-0 text-right text-[11px] tabular-nums text-white/50 md:block">{fmtTime(progress * playingTrack.durationSec)} / {fmtTime(playingTrack.durationSec)}</span>
              <button type="button" onClick={() => { audioRef.current?.pause(); setPlayingId(null); setProgress(0); }} aria-label="Close player" className={`ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/50 transition hover:bg-white/10 hover:text-white ${focusRing}`}><X className="h-4 w-4" /></button>
            </div>
          </div>
        )}
      </div>

      {/* Overlays */}
      {openTrack && (
        <TrackDrawer
          track={openTrack}
          style={styleMap.get(openTrack.styleId)}
          tab={drawerTab}
          setTab={setDrawerTab}
          isCurrent={playingId === openTrack.id}
          isPlaying={isPlaying}
          progress={progress}
          onPlay={() => play(openTrack)}
          onSeek={seek}
          onClose={() => setOpenId(null)}
          onPrepare={() => prepare(openTrack)}
          onToggleActive={(v) => toggleActive(openTrack, v)}
          onVerify={() => verify(openTrack)}
          onEdit={() => setEditingTrack(openTrack)}
          onEditLicence={() => setEditingLicence(openTrack)}
        />
      )}

      {(styleModalOpen || editingStyle) && (
        <StyleModal
          initial={editingStyle ? { name: editingStyle.name, code: editingStyle.code, description: editingStyle.description } : undefined}
          existing={styles.map((s) => s.code).filter((c) => c !== editingStyle?.code)}
          onClose={() => {
            setStyleModalOpen(false);
            setEditingStyle(null);
          }}
          onCreate={(d) => {
            if (editingStyle) {
              updateStyle.mutate(
                { id: editingStyle.id, payload: { code: d.code, name: d.name, description: d.description || undefined, displayOrder: editingStyle.displayOrder } },
                {
                  onSuccess: () => {
                    setEditingStyle(null);
                    toast({ variant: "success", title: "Style updated", description: `${d.name} was saved.` });
                  },
                  onError: onApiError("Style update failed"),
                }
              );
            } else {
              createStyle.mutate(
                { code: d.code, name: d.name, description: d.description || undefined, displayOrder: styles.length + 1 },
                {
                  onSuccess: () => {
                    setStyleModalOpen(false);
                    toast({ variant: "success", title: "Style created", description: `${d.name} is ready for tracks.` });
                  },
                  onError: onApiError("Style creation failed"),
                }
              );
            }
          }}
        />
      )}

      {editingLicence && (
        <EditLicenceModal
          track={editingLicence}
          onClose={() => setEditingLicence(null)}
          onSubmit={(d) => {
            updateLicence.mutate(
              { id: editingLicence.id, payload: d },
              {
                onSuccess: () => {
                  setEditingLicence(null);
                  toast({ variant: "success", title: "Licence updated", description: `${editingLicence.code} licence was saved.` });
                },
                onError: onApiError("Licence update failed"),
              }
            );
          }}
        />
      )}

      {editingTrack && (
        <EditTrackModal
          track={editingTrack}
          onClose={() => setEditingTrack(null)}
          onSubmit={(d) => {
            updateMetadata.mutate(
              { id: editingTrack.id, payload: { title: d.title, description: d.description || undefined, bpm: d.bpm, musicalKey: d.key, loopable: d.loopable } },
              {
                onSuccess: () => {
                  setEditingTrack(null);
                  toast({ variant: "success", title: "Track updated", description: `${editingTrack.code} metadata was saved.` });
                },
                onError: onApiError("Track update failed"),
              }
            );
          }}
        />
      )}
    </div>
  );
}