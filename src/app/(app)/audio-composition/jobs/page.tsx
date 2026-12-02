"use client";

/*
  Composition Jobs — "Studio" direction
  A calm, editorial tracklist instead of a data table.
  · Your indigo / violet + slate palette on soft lavender mist (light and dark via CSS variables, `.dark` class)
  · Serif numerals and title, quiet sans for everything else
  · Status "meter" ribbon that doubles as the filter
  · Jobs grouped by day, each with generated cover art and a mini waveform
  · Floating "now playing" dock for previews
*/

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  AlertCircle, AlertTriangle, ArrowUpDown, AudioLines, Calendar, Check, CheckCircle2, ChevronDown,
  ChevronLeft, ChevronRight, Clock, Copy, Download, FileText, Loader2, MoreHorizontal, Music2, Pause,
  Play, Plus, RefreshCw, RotateCcw, Search, X, XCircle, type LucideIcon,
} from "lucide-react";

import { MusicLoader } from "@/components/MusicLoader";
import { useCompositionJobs, useCompositionSummary, useCreateCompositionJob } from "@/hooks/use-audio-composition";
import { useCanMutate } from "@/hooks/use-permissions";
import { getCompositionJobOutput } from "@/api/audio-composition";
import { useMusicTracks } from "@/hooks/use-music-catalogue";
import type { CompositionJob as ApiCompositionJob } from "@/types/audio-composition";

type JobStatus = "Completed" | "Processing" | "Failed" | "Cancelled";
type CompositionJob = {
  id: string; product: string; reason: "Initial Generation" | "Customer Regeneration";
  track: string; subtitle: string; duration: string; status: JobStatus; progress?: number; createdAt: string;
};

const toUiStatus = (s: string): JobStatus =>
  s === "COMPLETED" ? "Completed" : s === "FAILED" ? "Failed" : s === "CANCELLED" ? "Cancelled" : "Processing";

const REASON_LABEL: Record<string, CompositionJob["reason"]> = {
  INITIAL_GENERATION: "Initial Generation",
  CUSTOMER_REGENERATION: "Customer Regeneration",
};

const fmtJobDate = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
};

const toUiJob = (j: ApiCompositionJob, trackTitles: Map<string, string>): CompositionJob => {
  const params = j.compositionParameters;
  const trackCode = params?.musicTrackCode || j.musicTrackId || "—";
  return {
    id: j.id,
    product: j.productCode || "—",
    reason: REASON_LABEL[j.generationReason] ?? "Initial Generation",
    track: trackCode,
    subtitle: trackTitles.get(trackCode) ?? params?.musicKey ?? "",
    duration: params?.compositionDurationMs ? `${(params.compositionDurationMs / 1000).toFixed(3)} s` : "—",
    status: toUiStatus(j.status),
    progress: j.status === "COMPLETED" || j.status === "FAILED" || j.status === "CANCELLED" ? undefined : j.progressPercentage,
    createdAt: fmtJobDate(j.createdAt),
  };
};

/* ───────── Tokens ───────── */
const STATUS: Record<JobStatus, { v: string; icon: LucideIcon }> = {
  Completed: { v: "--ok", icon: CheckCircle2 },
  Processing: { v: "--run", icon: Loader2 },
  Failed: { v: "--bad", icon: AlertCircle },
  Cancelled: { v: "--off", icon: XCircle },
};
const soft = (v: string, pct = 12) => `color-mix(in srgb, var(${v}) ${pct}%, transparent)`;
const serif = "font-[family-name:var(--cj-serif)]";
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50";
const COLS = "xl:grid-cols-[64px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1.1fr)_112px_72px_132px]";

const CSS = `
.cj{--cj-serif:ui-serif,"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif;
 --bg:#F7F6FC;--paper:#FFFFFF;--soft:#F4F3FB;--ink:#12111F;--mute:#64748B;--line:#E4E2F0;--accent:#4F46E5;
 --ok:#10B981;--run:#0EA5E9;--bad:#F43F5E;--off:#94A3B8;
 background:var(--bg);color:var(--ink);font-feature-settings:"tnum" 1}
.dark .cj{--bg:#070B17;--paper:#0B1020;--soft:#11162A;--ink:#F1F5F9;--mute:#94A3B8;--line:#1C2236;--accent:#818CF8;
 --ok:#34D399;--run:#38BDF8;--bad:#FB7185;--off:#94A3B8}
@keyframes cj-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
.cj-in{opacity:0;animation:cj-in .9s cubic-bezier(.22,1,.36,1) forwards}
@keyframes cj-row{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.cj-row{opacity:0;animation:cj-row .55s cubic-bezier(.22,1,.36,1) forwards}
@keyframes cj-seg{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.cj-seg{transform-origin:0 50%;animation:cj-seg 1.1s cubic-bezier(.22,1,.36,1) both}
@keyframes cj-pop{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}
.cj-pop{animation:cj-pop .16s ease both}
@keyframes cj-dock{from{opacity:0;transform:translate(-50%,24px) scale(.97)}to{opacity:1;transform:translate(-50%,0) scale(1)}}
.cj-dock{animation:cj-dock .5s cubic-bezier(.34,1.3,.5,1) both}
@keyframes cj-toast{from{opacity:0;transform:translate(-50%,-12px)}to{opacity:1;transform:translate(-50%,0)}}
.cj-toast{animation:cj-toast .35s cubic-bezier(.22,1,.36,1) both}
@keyframes cj-eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
.cj-eq{transform-origin:50% 100%;animation:cj-eq var(--d,1.2s) ease-in-out var(--dl,0s) infinite}
@keyframes cj-drift{to{transform:translateX(-50%)}}
.cj-drift{animation:cj-drift var(--s,48s) linear infinite}
@keyframes cj-ping{75%,100%{transform:scale(2.4);opacity:0}}
.cj-ping{animation:cj-ping 1.9s cubic-bezier(0,0,.2,1) infinite}
@keyframes cj-breathe{0%,100%{opacity:.55}50%{opacity:1}}
.cj-breathe{animation:cj-breathe 2.4s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.cj-in,.cj-row,.cj-pop,.cj-dock,.cj-toast{animation:none;opacity:1}.cj-seg,.cj-eq,.cj-drift,.cj-ping,.cj-breathe{animation:none}}
`;

/* ───────── Helpers ───────── */
const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const dayFmt = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const dayLabel = (d: string) => dayFmt.format(new Date(`${d}T00:00:00Z`));
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const PREVIEW_SEC = 15;

const WAVE = (() => {
  let d = "";
  for (let x = 0; x <= 2400; x += 10) d += `${x ? "L" : "M"}${x} ${(30 + 9 * Math.sin((2 * Math.PI * x) / 400) + 5 * Math.sin((2 * Math.PI * x) / 150)).toFixed(1)}`;
  return d;
})();

function useBars(seed: string, n: number) {
  return useMemo(() => {
    const h = hashStr(seed);
    return Array.from({ length: n }, (_, i) => 0.22 + 0.78 * Math.abs(Math.sin((h % 97) + i * 0.5) * Math.cos((h % 31) + i * 0.21)));
  }, [seed, n]);
}

function useCountUp(target: number, duration = 800) {
  const [v, setV] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = prev.current, start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = reduced ? 1 : Math.min(1, (t - start) / duration);
      setV(Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick); else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

/* ───────── Small components ───────── */
function Eq({ color = "currentColor" }: { color?: string }) {
  return (
    <span aria-hidden="true" className="flex h-4 items-end gap-[2px]">
      {[0, 1, 2, 3].map((i) => <span key={i} className="cj-eq h-full w-[3px] rounded-full" style={{ background: color, ["--d" as string]: `${0.7 + i * 0.15}s`, ["--dl" as string]: `${-i * 0.2}s` } as CSSProperties} />)}
    </span>
  );
}

function Wave({ seed, bars = 36, height = 28, progress = 0, onSeek, idle = "var(--line)", fill = "var(--accent)" }: { seed: string; bars?: number; height?: number; progress?: number; onSeek?: (p: number) => void; idle?: string; fill?: string }) {
  const hs = useBars(seed, bars);
  return (
    <div className={`flex w-full items-center gap-[2px] ${onSeek ? "cursor-pointer" : ""}`} style={{ height }} onClick={(e) => { if (!onSeek) return; const r = e.currentTarget.getBoundingClientRect(); onSeek((e.clientX - r.left) / r.width); }} aria-hidden="true">
      {hs.map((h, i) => <span key={i} className="flex-1 rounded-full transition-colors duration-200" style={{ height: `${h * 100}%`, background: i / bars < progress ? fill : idle }} />)}
    </div>
  );
}

function Cover({ job, size = 56, playing = false }: { job: CompositionJob; size?: number; playing?: boolean }) {
  const h = hashStr(job.track);
  const a = 232 + (h % 70), b = a + 26;
  const bars = useBars(job.track, 5);
  const dim = job.status === "Failed" || job.status === "Cancelled";
  return (
    <span className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-2xl transition-[filter,opacity] duration-500 ${dim ? "opacity-50 saturate-50" : ""}`} style={{ width: size, height: size, background: `linear-gradient(145deg, hsl(${a} 78% 72%), hsl(${b} 70% 60%))` }}>
      <span aria-hidden="true" className="flex items-end gap-[3px]" style={{ height: size * 0.42 }}>
        {bars.map((v, i) => <span key={i} className="rounded-full bg-white/70" style={{ width: Math.max(3, size * 0.06), height: `${35 + v * 65}%` }} />)}
      </span>
      {job.status === "Processing" && <span className="absolute inset-0 grid place-items-center bg-black/10"><Loader2 className="h-5 w-5 animate-spin text-white" /></span>}
      {playing && <span className="absolute inset-0 grid place-items-center bg-black/35 text-white"><Eq color="#fff" /></span>}
    </span>
  );
}

function StatusChip({ status, progress }: { status: JobStatus; progress?: number }) {
  const { v, icon: Icon } = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium transition-colors duration-500" style={{ background: soft(v, 13), color: `var(${v})` }}>
      <Icon className={`h-3.5 w-3.5 ${status === "Processing" ? "animate-spin" : ""}`} />
      {status}{status === "Processing" && progress != null ? ` ${progress}%` : ""}
    </span>
  );
}

function Dropdown({ label, value, options, onChange, className = "" }: { label: string; value: string; options: string[]; onChange: (v: string) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node) && !triggerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  useEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setCoords({ top: rect.bottom + 4, left: rect.left, width: rect.width });
  }, [open]);

  const active = value !== options[0];
  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-10 w-full items-center justify-between gap-2 rounded-full border px-4 text-[13px] transition-colors ${focus} ${active ? "border-transparent font-medium" : "border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--mute)]/40"}`}
        style={active ? { background: soft("--accent", 14), color: "var(--accent)" } : undefined}
      >
        <span className="truncate">{value}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 opacity-60 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open &&
        createPortal(
          <>
            <div className="fixed inset-0 z-50" onClick={() => setOpen(false)} aria-hidden="true" />
            <ul
              ref={menuRef}
              role="listbox"
              aria-label={label}
              className="cj cj-pop fixed z-[60] mt-2 min-w-[180px] rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-1.5 shadow-[0_24px_48px_-20px_rgba(20,22,40,0.28)]"
              style={{ top: coords.top, left: coords.left, minWidth: coords.width }}
            >
              {options.map((o) => (
                <li key={o} role="option" aria-selected={o === value}>
                  <button type="button" onClick={() => { onChange(o); setOpen(false); }} className={`flex h-9 w-full items-center justify-between gap-6 rounded-xl px-3 text-left text-[13px] transition-colors hover:bg-[var(--soft)] ${o === value ? "font-medium text-[var(--accent)]" : ""}`}>
                    {o}{o === value && <Check className="h-4 w-4" />}
                  </button>
                </li>
              ))}
            </ul>
          </>,
          document.body
        )}
    </div>
  );
}

function Tab({ label, count, color, active, onClick, onHover, delay }: { label: string; count: number; color: string; active: boolean; onClick: () => void; onHover: (on: boolean) => void; delay: number }) {
  const n = useCountUp(count);
  return (
    <button type="button" aria-pressed={active} onClick={onClick} onMouseEnter={() => onHover(true)} onMouseLeave={() => onHover(false)} onFocus={() => onHover(true)} onBlur={() => onHover(false)} className={`cj-in group relative pb-3 pr-2 text-left ${focus} rounded-md`} style={{ animationDelay: `${delay}ms` }}>
      <span className={`block text-[30px] font-normal leading-none tracking-tight tabular-nums transition-colors ${serif} ${active ? "" : "text-[var(--ink)]/80 group-hover:text-[var(--ink)]"}`}>{n}</span>
      <span className="mt-2 flex items-center gap-2 text-[13px] text-[var(--mute)]">
        <span className="h-2 w-2 rounded-full" style={{ background: color }} />
        <span className={active ? "font-medium text-[var(--ink)]" : ""}>{label}</span>
      </span>
      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] origin-left rounded-full transition-transform duration-500 ease-out" style={{ background: color, transform: active ? "scaleX(1)" : "scaleX(0)" }} />
    </button>
  );
}

/* ───────── Page ───────── */
export default function CompositionJobsPage() {
  const router = useRouter();
  const jobsQuery = useCompositionJobs({ size: 100, sort: "createdAt,desc" });
  const summaryQuery = useCompositionSummary();
  const createJob = useCreateCompositionJob();
  const canMutate = useCanMutate();
  const tracksQuery = useMusicTracks();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All Statuses");
  const [product, setProduct] = useState("All Products");
  const [style, setStyle] = useState("All Music Styles");
  const [reason, setReason] = useState("All Reasons");
  const [sortNewest, setSortNewest] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [copiedId, setCopiedId] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [play, setPlay] = useState<{ id: string; p: number; dur: number } | null>(null);
  const [spin, setSpin] = useState(false);
  const [toast, setToast] = useState("");
  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [menu, setMenu] = useState<{ id: string; top: number; left: number } | null>(null);

  const say = (m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? "" : t)), 2400); };

  const apiJobs: ApiCompositionJob[] = useMemo(() => {
    const d = jobsQuery.data;
    return Array.isArray(d) ? d : d?.content ?? [];
  }, [jobsQuery.data]);

  const trackTitles = useMemo(() => {
    const m = new Map<string, string>();
    tracksQuery.data?.content?.forEach((t) => m.set(t.code, t.title));
    return m;
  }, [tracksQuery.data]);

  const trackStyles = useMemo(() => {
    const m = new Map<string, string>();
    tracksQuery.data?.content?.forEach((t) => { if (t.style?.code) m.set(t.code, t.style.code); });
    return m;
  }, [tracksQuery.data]);

  const jobs = useMemo(() => apiJobs.map((j) => toUiJob(j, trackTitles)), [apiJobs, trackTitles]);

  /* Real audio preview: fetch the composed output, then play it. */
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlCache = useRef(new Map<string, string>());
  const playId = play?.id;
  useEffect(() => () => { audioRef.current?.pause(); audioRef.current = null; }, []);
  useEffect(() => {
    if (!playId) return;
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setPlay((x) => (x && x.id === playId ? { ...x, p: audio.duration ? audio.currentTime / audio.duration : 0, dur: audio.duration || x.dur } : x));
    const onEnd = () => { setPlay(null); audioRef.current = null; };
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", onEnd);
    return () => { audio.removeEventListener("timeupdate", onTime); audio.removeEventListener("ended", onEnd); };
  }, [playId]);

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("scroll", close, true); window.addEventListener("resize", close); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("scroll", close, true); window.removeEventListener("resize", close); window.removeEventListener("keydown", key); };
  }, [menu]);

  const n = (s: JobStatus) => jobs.filter((j) => j.status === s).length;
  const sum = summaryQuery.data;
  const counts = sum
    ? {
        total: sum.totalJobs,
        completed: sum.completedJobs,
        processing: sum.pendingJobs + sum.processingJobs + sum.retryPendingJobs,
        failed: sum.failedJobs,
        cancelled: sum.cancelledJobs,
      }
    : { total: jobs.length, completed: n("Completed"), processing: n("Processing"), failed: n("Failed"), cancelled: n("Cancelled") };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs
      .filter((j) => status === "All Statuses" || j.status === status)
      .filter((j) => product === "All Products" || j.product === product)
      .filter((j) => style === "All Music Styles" || j.track.startsWith(style.toUpperCase()))
      .filter((j) => reason === "All Reasons" || j.reason === reason)
      .filter((j) => !q || [j.id, j.product, j.reason, j.track, j.subtitle].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => (sortNewest ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt)));
  }, [jobs, search, status, product, style, reason, sortNewest]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, totalPages);
  const visible = filtered.slice((cur - 1) * pageSize, cur * pageSize);
  const groups = useMemo(() => {
    const m = new Map<string, CompositionJob[]>();
    visible.forEach((j) => { const d = j.createdAt.slice(0, 10); m.set(d, [...(m.get(d) ?? []), j]); });
    return [...m.entries()];
  }, [visible]);
  const allOn = visible.length > 0 && visible.every((j) => sel.has(j.id));
  const dirty = status !== "All Statuses" || product !== "All Products" || style !== "All Music Styles" || reason !== "All Reasons" || search !== "";
  const playing = play ? jobs.find((j) => j.id === play.id) : undefined;

  const bump = () => { setPage(1); setSel(new Set()); };
  const pick = (set: (v: string) => void) => (v: string) => { set(v); bump(); };
  const reset = () => { setSearch(""); setStatus("All Statuses"); setProduct("All Products"); setStyle("All Music Styles"); setReason("All Reasons"); bump(); };
  const copyId = async (id: string) => { try { await navigator.clipboard.writeText(id); setCopiedId(id); say("Job ID copied"); window.setTimeout(() => setCopiedId(""), 1400); } catch { setCopiedId(""); } };
  const refresh = () => { setSpin(true); jobsQuery.refetch(); window.setTimeout(() => setSpin(false), 800); };
  const toggleSel = (id: string) => setSel((s) => { const x = new Set(s); if (x.has(id)) x.delete(id); else x.add(id); return x; });

  const togglePlay = async (id: string) => {
    if (play?.id === id) {
      audioRef.current?.pause();
      audioRef.current = null;
      setPlay(null);
      return;
    }
    const job = jobs.find((j) => j.id === id);
    if (!job || job.status !== "Completed") return;
    audioRef.current?.pause();
    let url = urlCache.current.get(id);
    if (!url) {
      try {
        const out = await getCompositionJobOutput(id);
        url = out.mediaUrl;
        urlCache.current.set(id, url);
      } catch {
        say("Couldn't load the audio preview");
        return;
      }
    }
    const audio = new Audio(url);
    audioRef.current = audio;
    setPlay({ id, p: 0, dur: 0 });
    audio.play().catch(() => { setPlay(null); audioRef.current = null; say("Playback was blocked by the browser"); });
  };

  const seekPlay = (p: number) => {
    const audio = audioRef.current;
    const clamped = Math.min(0.99, Math.max(0, p));
    if (audio?.duration) audio.currentTime = clamped * audio.duration;
    setPlay((x) => (x ? { ...x, p: clamped } : x));
  };

  const downloadJob = async (id: string) => {
    try {
      const out = await getCompositionJobOutput(id);
      const a = document.createElement("a");
      a.href = out.mediaUrl;
      a.download = out.mediaFileName || `${id}.${out.fileFormat?.toLowerCase() || "wav"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      say("Download started");
    } catch {
      say("Download failed");
    }
  };

  const regenerate = async (id: string) => {
    const aj = apiJobs.find((x) => x.id === id);
    if (!aj) return;
    const styleCode = trackStyles.get(aj.compositionParameters?.musicTrackCode ?? "");
    if (!styleCode) {
      say("Couldn't resolve the music style for this job");
      return;
    }
    try {
      await createJob.mutateAsync({
        conversationId: aj.conversationId,
        sourceAudioArtifactId: aj.sourceAudioArtifactId,
        styleSelection: styleCode,
        profileCode: aj.compositionParameters?.profileCode ?? null,
        previousCompositionJobId: aj.id,
        generationReason: "CUSTOMER_REGENERATION",
        idempotencyKey: crypto.randomUUID(),
      });
      say("Regeneration queued");
    } catch {
      say("Failed to queue regeneration");
    }
  };

  const sentence = `${counts.completed} of ${counts.total} compositions are ready to download${counts.processing ? `, ${counts.processing} ${counts.processing === 1 ? "is" : "are"} mixing now` : ""}${counts.failed ? `, and ${counts.failed} needs a look` : ""}.`;
  const tabs: [string, number, string, string][] = [
    ["All jobs", counts.total, "var(--ink)", "All Statuses"],
    ["Completed", counts.completed, "var(--ok)", "Completed"],
    ["Processing", counts.processing, "var(--run)", "Processing"],
    ["Failed", counts.failed, "var(--bad)", "Failed"],
    ["Cancelled", counts.cancelled, "var(--off)", "Cancelled"],
  ];
  const segs = [["Completed", counts.completed, "--ok"], ["Processing", counts.processing, "--run"], ["Failed", counts.failed, "--bad"], ["Cancelled", counts.cancelled, "--off"]] as const;
  let rowIndex = 0;

  const productOptions = ["All Products", ...new Set(jobs.map((j) => j.product).filter((p) => p && p !== "—"))];
  const styleOptions = ["All Music Styles", ...new Set(jobs.map((j) => j.track.split("_")[0]).filter((s) => s && s !== "—"))];
  const dateRange = useMemo(() => {
    if (!jobs.length) return "";
    const ds = jobs.map((j) => j.createdAt.slice(0, 10)).sort();
    return `${ds[0]} – ${ds[ds.length - 1]}`;
  }, [jobs]);

  if (jobsQuery.isLoading) {
    return (
      <div className="cj relative grid min-h-full place-items-center px-4 py-32">
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <MusicLoader label="Loading jobs" />
      </div>
    );
  }

  if (jobsQuery.isError) {
    return (
      <div className="cj relative grid min-h-full place-items-center px-4 py-32">
        <style dangerouslySetInnerHTML={{ __html: CSS }} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[420px]" style={{ background: "radial-gradient(600px circle at 85% -10%, color-mix(in srgb, var(--bad) 10%, transparent), transparent 70%)" }} />
        <div className="relative w-full max-w-[480px] rounded-3xl border border-dashed border-[var(--line)] bg-[var(--paper)]/60 px-6 py-14 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full" style={{ background: soft("--bad", 12), color: "var(--bad)" }}>
            <AlertCircle className="h-6 w-6" />
          </span>
          <p className={`mt-5 text-[22px] ${serif}`}>Couldn&rsquo;t load composition jobs</p>
          <p className="mx-auto mt-1.5 max-w-[38ch] text-[13.5px] leading-relaxed text-[var(--mute)]">
            {jobsQuery.error instanceof Error ? jobsQuery.error.message : "Something went wrong while fetching jobs. Check your connection and try again."}
          </p>
          <button type="button" onClick={() => jobsQuery.refetch()} className={`mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-indigo-600 px-5 text-[13px] font-medium text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.8)] transition hover:bg-indigo-700 ${focus}`}>
            <RefreshCw className="h-3.5 w-3.5" />Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="cj relative min-h-full overflow-hidden px-4 pb-28 pt-6 sm:px-6 xl:px-8">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[420px]" style={{ background: "radial-gradient(600px circle at 85% -10%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%), radial-gradient(500px circle at 5% 0%, color-mix(in srgb, var(--run) 10%, transparent), transparent 70%)" }} />

      <div className="relative mx-auto max-w-[1320px]">
        {/* Header */}
        <header className="cj-in relative">
          <div aria-hidden="true" className="pointer-events-none absolute -right-4 top-2 hidden h-16 w-[55%] overflow-hidden sm:block" style={{ maskImage: "linear-gradient(to right, transparent, black 40%, black 70%, transparent)", WebkitMaskImage: "linear-gradient(to right, transparent, black 40%, black 70%, transparent)" }}>
            {[{ s: "52s", o: 0.5, w: 1.4 }, { s: "34s", o: 0.25, w: 1 }].map((l, i) => (
              <svg key={i} viewBox="0 0 2400 60" preserveAspectRatio="none" className="cj-drift absolute left-0 top-0 h-full w-[200%]" style={{ ["--s" as string]: l.s, opacity: l.o, transform: i ? "scaleY(-0.8)" : undefined } as CSSProperties}>
                <path d={WAVE} fill="none" stroke="var(--accent)" strokeWidth={l.w} vectorEffect="non-scaling-stroke" />
              </svg>
            ))}
          </div>
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-[640px]">
              <p className="flex items-center gap-2 text-[13px] text-[var(--mute)]"><Music2 className="h-4 w-4 text-[var(--accent)]" />Audio composition</p>
              <h1 className={`mt-3 text-[34px] font-normal leading-[1.08] tracking-[-0.02em] sm:text-[42px] ${serif}`}>Composition jobs</h1>
              <p className="mt-4 max-w-[52ch] text-[15px] leading-relaxed text-[var(--mute)]">{sentence} Speech and music, blended and tracked from queue to download.</p>
            </div>
            <button type="button" onClick={() => router.push("/audio-composition/create")} disabled={!canMutate} title={!canMutate ? "You don't have permission to create compositions" : undefined} className={`group inline-flex h-12 items-center gap-2.5 rounded-full bg-gradient-to-b from-indigo-500 to-indigo-600 pl-5 pr-6 text-[14px] font-medium text-white shadow-[0_10px_24px_-10px_rgba(79,70,229,0.8)] transition duration-300 hover:-translate-y-px hover:shadow-[0_14px_28px_-10px_rgba(79,70,229,0.9)] active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${focus}`}>
              <span className="grid h-6 w-6 place-items-center rounded-full bg-white/20 text-white transition-transform duration-500 group-hover:rotate-180"><Plus className="h-3.5 w-3.5" /></span>
              Create composition
            </button>
          </div>
        </header>

        {/* Status meter + tabs */}
        <section aria-label="Composition job summary" className="mt-9">
          <div className="flex h-2.5 gap-[3px]" role="img" aria-label={`${counts.completed} completed, ${counts.processing} processing, ${counts.failed} failed, ${counts.cancelled} cancelled`}>
            {segs.filter(([, v]) => v > 0).map(([label, v, c], i) => (
              <span key={label} className="cj-seg rounded-full transition-opacity duration-300" style={{ flexGrow: v, background: `var(${c})`, opacity: hoverKey && hoverKey !== label ? 0.2 : 1, animationDelay: `${300 + i * 140}ms` }} />
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-x-9 gap-y-4">
            {tabs.map(([label, count, color, key], i) => (
              <Tab key={key} label={label} count={count} color={color} active={status === key} onClick={() => pick(setStatus)(key)} onHover={(on) => setHoverKey(on && key !== "All Statuses" ? key : null)} delay={500 + i * 70} />
            ))}
          </div>
        </section>

        {/* Toolbar */}
        <section className="cj-in mt-8 flex flex-wrap items-center gap-2.5" style={{ animationDelay: "700ms" }}>
          <label className="relative block min-w-[240px] flex-1 lg:max-w-[360px]">
            <span className="sr-only">Search jobs</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mute)]" />
            <input value={search} onChange={(e) => { setSearch(e.target.value); bump(); }} placeholder="Search by job ID or idempotency key" className={`h-10 w-full rounded-full border border-[var(--line)] bg-[var(--paper)] pl-10 pr-4 text-[13px] transition placeholder:text-[var(--mute)] hover:border-[var(--mute)]/40 focus:border-[var(--accent)] ${focus}`} />
          </label>
          <Dropdown label="Status" value={status} options={["All Statuses", "Completed", "Processing", "Failed", "Cancelled"]} onChange={pick(setStatus)} />
          <Dropdown label="Product" value={product} options={productOptions} onChange={pick(setProduct)} />
          <Dropdown label="Music style" value={style} options={styleOptions} onChange={pick(setStyle)} />
          <Dropdown label="Reason" value={reason} options={["All Reasons", "Initial Generation", "Customer Regeneration"]} onChange={pick(setReason)} />
          {dateRange && <span className="hidden h-10 items-center gap-2 whitespace-nowrap rounded-full border border-[var(--line)] bg-[var(--paper)] px-4 text-[13px] xl:inline-flex"><Calendar className="h-4 w-4 text-[var(--mute)]" /><span className="tabular-nums">{dateRange}</span></span>}
          <div className="ml-auto flex items-center gap-1">
            {dirty && <button type="button" onClick={reset} className={`cj-pop inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-[13px] text-[var(--mute)] transition hover:text-[var(--ink)] ${focus}`}><RotateCcw className="h-3.5 w-3.5" />Reset</button>}
            <button type="button" onClick={refresh} aria-label="Refresh jobs" className={`grid h-10 w-10 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--paper)] hover:text-[var(--ink)] ${focus}`}><RefreshCw className={`h-4 w-4 ${spin ? "animate-spin text-[var(--accent)]" : ""}`} /></button>
          </div>
        </section>

        {sel.size > 0 && (
          <div className="cj-pop sticky top-3 z-30 mt-4 flex items-center justify-between gap-3 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 py-2 pl-5 pr-2 text-white shadow-[0_18px_36px_-16px_rgba(79,70,229,0.8)]">
            <p className="text-[13px] font-medium">{sel.size} selected</p>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => { say(`Exporting ${sel.size} jobs`); setSel(new Set()); }} className={`inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-4 text-[13px] font-medium transition hover:bg-white/25 ${focus}`}><Download className="h-3.5 w-3.5" />Export</button>
              <button type="button" onClick={() => setSel(new Set())} aria-label="Clear selection" className={`grid h-9 w-9 place-items-center rounded-full transition hover:bg-white/15 ${focus}`}><X className="h-4 w-4" /></button>
            </div>
          </div>
        )}

        {/* Tracklist */}
        <section className="mt-6" aria-label="Composition jobs">
          <div className={`hidden items-center gap-3 px-2.5 pb-2 text-[11px] text-[var(--mute)] xl:grid ${COLS}`}>
            <button type="button" role="checkbox" aria-checked={allOn} aria-label="Select all visible jobs" onClick={() => setSel((s) => { const x = new Set(s); visible.forEach((j) => (allOn ? x.delete(j.id) : x.add(j.id))); return x; })} className={`grid h-4 w-4 place-items-center rounded-full border transition ${focus} ${allOn ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--paper)]" : "border-[var(--mute)]/40 hover:border-[var(--accent)]"}`}>{allOn && <Check className="h-2.5 w-2.5" />}</button>
            <span>Track</span><span>Reason</span><span>Preview</span><span>Status</span>
            <button type="button" onClick={() => { setSortNewest((v) => !v); bump(); }} className={`inline-flex items-center gap-1 justify-self-start rounded transition hover:text-[var(--ink)] ${focus}`}>{sortNewest ? "Newest" : "Oldest"}<ArrowUpDown className={`h-3 w-3 transition-transform duration-300 ${sortNewest ? "" : "rotate-180"}`} /></button>
            <span className="text-right">Actions</span>
          </div>

          <div>
            {groups.map(([day, list]) => (
              <div key={day} className="mb-5">
                <div className="mb-1.5 flex items-baseline gap-2 px-2.5">
                  <h2 className={`text-[15px] font-normal tracking-tight ${serif}`}>{dayLabel(day)}</h2>
                  <span className="text-[11px] text-[var(--mute)]">{list.length} {list.length === 1 ? "composition" : "compositions"}</span>
                  <span aria-hidden="true" className="h-px flex-1 bg-[var(--line)]" />
                </div>
                <ul>
                  {list.map((j) => {
                    const on = play?.id === j.id;
                    const picked = sel.has(j.id);
                    const ok = j.status === "Completed";
                    const idx = rowIndex++;
                    return (
                      <li key={j.id} className="cj-row" style={{ animationDelay: `${Math.min(idx, 10) * 45}ms` }}>
                        <div className={`group grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl px-2.5 py-2 transition-colors duration-300 ${COLS} ${on || picked ? "" : "hover:bg-[var(--paper)]"}`} style={on ? { background: soft("--accent", 9) } : picked ? { background: soft("--accent", 6) } : undefined}>
                          {/* Cover */}
                          <div className="group/cover relative">
                            <button type="button" disabled={!ok} onClick={() => void togglePlay(j.id)} aria-label={on ? `Pause ${j.track}` : `Play ${j.track}`} className={`relative block rounded-xl ${focus} disabled:cursor-default`}>
                              <Cover job={j} playing={on} size={44} />
                              {ok && !on && <span className="absolute inset-0 grid place-items-center rounded-xl bg-black/35 text-white opacity-0 transition-opacity duration-300 group-hover/cover:opacity-100"><Play className="ml-0.5 h-4 w-4 fill-current" /></span>}
                              {on && <span className="absolute inset-0 grid place-items-center rounded-xl bg-black/40 text-white opacity-0 transition-opacity group-hover/cover:opacity-100"><Pause className="h-4 w-4 fill-current" /></span>}
                            </button>
                            <button type="button" role="checkbox" aria-checked={picked} aria-label={`Select job ${j.id}`} onClick={() => toggleSel(j.id)} className={`absolute -left-1 -top-1 grid h-4 w-4 place-items-center rounded-full border bg-[var(--paper)] shadow-sm transition ${focus} ${picked ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--paper)] opacity-100" : `border-[var(--mute)]/40 ${sel.size ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100"}`}`}>{picked && <Check className="h-2.5 w-2.5" />}</button>
                          </div>

                          {/* Title + id */}
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium">{j.track}</p>
                            <p className="mt-0.5 truncate text-[11.5px] text-[var(--mute)]">{j.subtitle}</p>
                            <div className="mt-1 flex items-center gap-1">
                              <span title={j.id} className="max-w-[140px] truncate font-mono text-[10.5px] text-[var(--mute)]">{j.id}</span>
                              <button type="button" onClick={() => copyId(j.id)} aria-label="Copy job ID" title={copiedId === j.id ? "Copied" : "Copy job ID"} className={`grid h-5 w-5 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}>
                                {copiedId === j.id ? <Check className="h-3 w-3 text-[var(--ok)]" /> : <Copy className="h-3 w-3" />}
                              </button>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 xl:hidden"><StatusChip status={j.status} progress={j.progress} /><span className="text-[11px] text-[var(--mute)]">{j.reason}, {j.duration}</span></div>
                          </div>

                          {/* Reason */}
                          <div className="hidden xl:block">
                            <p className="text-[12px]">{j.reason}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5"><span className="rounded-full bg-[var(--soft)] px-2 py-0.5 font-mono text-[10px] text-[var(--mute)] ring-1 ring-inset ring-[var(--line)]">{j.product}</span><span className="inline-flex items-center gap-0.5 text-[11px] tabular-nums text-[var(--mute)]"><Clock className="h-2.5 w-2.5" />{j.duration}</span></div>
                          </div>

                          {/* Preview */}
                          <div className="hidden min-w-0 xl:block">
                            {ok ? <Wave seed={j.id} progress={on ? play!.p : 0} height={24} bars={32} />
                              : j.status === "Processing" ? (
                                <div>
                                  <div className="h-1 overflow-hidden rounded-full" style={{ background: soft("--run", 16) }}><div className="h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${j.progress}%`, background: "var(--run)" }} /></div>
                                  <p className="cj-breathe mt-1 flex items-center gap-1 text-[11px] text-[var(--mute)]"><AudioLines className="h-3 w-3" />Blending speech and music</p>
                                </div>
                              ) : <p className="text-[11px] text-[var(--mute)]">{j.status === "Failed" ? "Mixing stopped. Open the error for details." : "Stopped before mixing began."}</p>}
                          </div>

                          {/* Status */}
                          <div className="hidden xl:block"><StatusChip status={j.status} progress={j.progress} /></div>

                          {/* Created */}
                          <p className="hidden text-[11.5px] tabular-nums xl:block">{j.createdAt.slice(11, 16)}<span className="text-[var(--mute)]">{j.createdAt.slice(16)}</span></p>

                          {/* Actions */}
                          <div className="flex items-center justify-end gap-1">
                            {ok && <button type="button" onClick={() => void downloadJob(j.id)} aria-label="Download" title="Download" className={`grid h-8 w-8 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}><Download className="h-3.5 w-3.5" /></button>}
                            {j.status === "Failed" && <button type="button" className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11.5px] font-medium transition hover:brightness-95 ${focus}`} style={{ background: soft("--bad", 13), color: "var(--bad)" }}><AlertTriangle className="h-3 w-3" />View error</button>}
                            {j.status === "Cancelled" && <button type="button" onClick={() => router.push(`/audio-composition/jobs/${j.id}`)} className={`inline-flex h-8 items-center gap-1 rounded-full border border-[var(--line)] px-3 text-[11.5px] font-medium transition hover:bg-[var(--soft)] ${focus}`}><FileText className="h-3 w-3" />View details</button>}
                            <button type="button" aria-label="More actions" aria-haspopup="menu" aria-expanded={menu?.id === j.id} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setMenu(menu?.id === j.id ? null : { id: j.id, top: r.bottom + 150 > window.innerHeight ? r.top - 140 : r.bottom + 6, left: Math.max(8, r.right - 192) }); }} className={`grid h-8 w-8 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}><MoreHorizontal className="h-3.5 w-3.5" /></button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}

            {visible.length === 0 && (
              <div className="grid place-items-center rounded-3xl border border-dashed border-[var(--line)] px-6 py-20 text-center">
                <span className="grid h-14 w-14 place-items-center rounded-full" style={{ background: soft("--accent", 12), color: "var(--accent)" }}><Music2 className="h-6 w-6" /></span>
                <p className={`mt-5 text-[22px] ${serif}`}>{dirty ? "No compositions match" : "No composition jobs yet"}</p>
                <p className="mt-1.5 max-w-[34ch] text-[13.5px] text-[var(--mute)]">{dirty ? "Try a different search, or clear the filters to see every job." : "Jobs you create will appear here once mixing begins."}</p>
                {dirty
                  ? <button type="button" onClick={reset} className={`mt-5 h-10 rounded-full bg-indigo-600 px-5 text-[13px] font-medium text-white hover:bg-indigo-700 ${focus}`}>Clear filters</button>
                  : <button type="button" onClick={() => router.push("/audio-composition/create")} className={`mt-5 h-10 rounded-full bg-indigo-600 px-5 text-[13px] font-medium text-white hover:bg-indigo-700 ${focus}`}>Create composition</button>}
              </div>
            )}
          </div>

          {/* Footer */}
          {visible.length > 0 && (
            <footer className="flex flex-wrap items-center justify-between gap-3 px-3 pt-2 text-[13px] text-[var(--mute)]">
              <p>Showing <b className="font-medium text-[var(--ink)]">{(cur - 1) * pageSize + 1}–{Math.min(cur * pageSize, filtered.length)}</b> of <b className="font-medium text-[var(--ink)]">{filtered.length}</b> jobs</p>
              <div className="flex items-center gap-1.5">
                <button type="button" aria-label="Previous page" disabled={cur <= 1} onClick={() => { setPage(cur - 1) }} className={`grid h-9 w-9 place-items-center rounded-full border border-[var(--line)] bg-[var(--paper)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 ${focus}`}><ChevronLeft className="h-4 w-4" /></button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, k) => Math.max(1, Math.min(cur - 2, totalPages - 4)) + k).map((p) => (
                  <button key={p} type="button" aria-current={p === cur ? "page" : undefined} onClick={() => { setPage(p) }} className={`h-9 min-w-9 rounded-full px-3 text-[13px] font-medium tabular-nums transition ${focus} ${p === cur ? "bg-indigo-600 text-white shadow-[0_6px_14px_-6px_rgba(79,70,229,0.8)]" : "hover:bg-[var(--paper)] hover:text-[var(--ink)]"}`}>{p}</button>
                ))}
                <button type="button" aria-label="Next page" disabled={cur >= totalPages} onClick={() => { setPage(cur + 1) }} className={`grid h-9 w-9 place-items-center rounded-full border border-[var(--line)] bg-[var(--paper)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 ${focus}`}><ChevronRight className="h-4 w-4" /></button>
                <Dropdown label="Rows per page" value={`${pageSize} / page`} options={["10 / page", "20 / page", "50 / page"]} onChange={(v) => { setPageSize(parseInt(v)); setPage(1) }} className="ml-2 w-[124px]" />
              </div>
            </footer>
          )}
        </section>
      </div>

      {/* Now playing dock */}
      {playing && play && (
        <div role="region" aria-label="Now playing" className="cj-dock fixed bottom-6 left-1/2 z-50 flex w-[min(580px,calc(100vw-2rem))] items-center gap-3.5 rounded-[28px] bg-[#14122B] p-2.5 pr-4 text-white shadow-[0_30px_60px_-20px_rgba(49,46,129,0.7)] ring-1 ring-white/10">
          <Cover job={playing} size={48} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-medium">{playing.track}</p>
            <div className="mt-1.5 flex items-center gap-2.5">
              <span className="w-8 text-[11px] tabular-nums opacity-60">{mmss(play.p * (play.dur || PREVIEW_SEC))}</span>
              <div className="min-w-0 flex-1">
                <Wave seed={playing.id} bars={44} height={20} progress={play.p} idle="rgba(255,255,255,0.22)" fill="#A5B4FC" onSeek={seekPlay} />
              </div>
              <span className="w-8 text-right text-[11px] tabular-nums opacity-60">{mmss(play.dur || PREVIEW_SEC)}</span>
            </div>
          </div>
          <button type="button" onClick={() => setPlay(null)} aria-label="Pause preview" className={`grid h-10 w-10 place-items-center rounded-full bg-white text-[#14122B] transition active:scale-90 ${focus}`}><Pause className="h-4 w-4 fill-current" /></button>
          <button type="button" onClick={() => setPlay(null)} aria-label="Close player" className={`grid h-8 w-8 place-items-center rounded-full opacity-60 transition hover:opacity-100 ${focus}`}><X className="h-4 w-4" /></button>
        </div>
      )}

      {/* Row menu */}
      {menu && (() => {
        const j = jobs.find((x) => x.id === menu.id);
        const items: { label: string; icon: LucideIcon; danger?: boolean; run: () => void }[] = [
          { label: "View details", icon: FileText, run: () => j && router.push(`/audio-composition/jobs/${j.id}`) },
          ...(canMutate ? [{ label: "Regenerate", icon: RotateCcw, run: () => void regenerate(menu.id) }] : []),
        ];
        return (
          <div className="cj fixed inset-0 z-[60] !bg-transparent" onMouseDown={() => setMenu(null)}>
            <div role="menu" onMouseDown={(e) => e.stopPropagation()} className="cj-pop absolute w-48 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-1.5 shadow-[0_24px_48px_-20px_rgba(20,22,40,0.3)]" style={{ top: menu.top, left: menu.left }}>
              {items.map(({ label, icon: I, danger, run }) => (
                <button key={label} role="menuitem" type="button" onClick={() => { setMenu(null); run(); }} className={`flex h-9 w-full items-center gap-2.5 rounded-xl px-3 text-left text-[13px] transition-colors hover:bg-[var(--soft)] ${danger ? "text-[var(--bad)]" : ""}`}><I className="h-4 w-4 opacity-70" />{label}</button>
              ))}
            </div>
          </div>
        );
      })()}

      {toast && (
        <div role="status" className="cj-toast fixed left-1/2 top-5 z-[70] flex items-center gap-2.5 rounded-full bg-[#14122B] py-2.5 pl-4 pr-5 text-[13px] font-medium text-white shadow-2xl ring-1 ring-white/10">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />{toast}
        </div>
      )}
    </div>
  );
}