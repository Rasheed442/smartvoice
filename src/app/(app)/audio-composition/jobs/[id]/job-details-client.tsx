"use client";

/*
  Composition Details: same compact Studio language as the Create page.
  · Header with status, actions and a five-up metadata strip
  · Tabs: Overview, Parameters, Artifacts, Lineage, Raw JSON
  · Overview: composed-audio player, source and instrumental players, an arrangement timeline
    with a live playhead, technical metadata, lineage and summary
  · Indigo / violet + slate palette, light and dark (`.dark`) via CSS variables
  · No fixed minimum widths, so it fits next to your sidebar without sideways scrolling
*/

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft, AudioLines, Braces, Calendar, Check, CheckCircle2, Copy, Download, FileAudio, FileText, Gauge,
  GitBranch, HardDrive, Hash, Headphones, Info, Layers, Loader2, Mic, MoreVertical, Music2, Package, Pause,
  Play, RefreshCw, ScrollText, SlidersHorizontal, Timer, Volume2, VolumeX, X, Ban, XCircle, AlertCircle, AlertTriangle, type LucideIcon,
} from "lucide-react";

import { useCompositionJob, useCompositionJobOutput, useCreateCompositionJob } from "@/hooks/use-audio-composition";
import { recoverSourceArtifact } from "@/api/audio-composition";
import { useMusicTrack } from "@/hooks/use-music-catalogue";
import { MusicLoader } from "@/components/MusicLoader";
import { useCanMutate } from "@/hooks/use-permissions";
import type { CompositionJob, RecoveredArtifact } from "@/types/audio-composition";

/* Point these at your real paths */
const ROUTES = { jobs: "/audio-composition/jobs" };

/* ───────── Sample data removed - using API hooks ───────── */
// Map API status to UI status
type JobStatus = "Completed" | "Processing" | "Failed" | "Cancelled";
function mapJobStatus(status: CompositionJob["status"]): JobStatus {
  switch (status) {
    case "COMPLETED": return "Completed";
    case "PROCESSING":
    case "PENDING":
    case "RETRY_PENDING": return "Processing";
    case "FAILED": return "Failed";
    case "CANCELLED": return "Cancelled";
    default: return "Processing";
  }
}

// Logs will need to come from a separate endpoint (not in Postman collection)
const LOGS: [string, string, string][] = [];

/* ───────── Tokens ───────── */
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50";
const soft = (v: string, pct = 12) => `color-mix(in srgb, var(${v}) ${pct}%, transparent)`;
const card = "rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-[0_1px_2px_rgba(30,27,75,0.04)]";
const outlineBtn = `inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3.5 text-[12.5px] font-medium transition hover:border-[var(--accent)]/50 hover:text-[var(--accent)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[var(--line)] disabled:hover:text-[var(--ink)] ${focus}`;
const primaryBtn = `inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-600 px-4 text-[12.5px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.8)] transition duration-300 hover:-translate-y-px hover:shadow-[0_12px_22px_-8px_rgba(79,70,229,0.9)] active:translate-y-0 active:scale-[0.98] ${focus}`;

const STATUS: Record<JobStatus, { v: string; icon: LucideIcon }> = {
  Completed: { v: "--ok", icon: CheckCircle2 },
  Processing: { v: "--run", icon: Loader2 },
  Failed: { v: "--bad", icon: AlertCircle },
  Cancelled: { v: "--off", icon: XCircle },
};

/* View-model built from the API job + output + track responses */
interface JobView {
  id: string;
  status: JobStatus;
  idempotencyKey: string;
  reason: string;
  error: string;
  createdAt: string;
  completedAt: string;
  product: string;
  profile: string;
  style: string;
  attempt: number;
  track: { code: string; title: string; bpm: number; key: string; seconds: number };
  speech: { id: string; seconds: number; format: string; size: string; kind: string; voice: string };
  output: { id: string; seconds: number; format: string; size: string; kind: string; bytes: number; checksum: string };
  tech: { sampleRate: number; channels: string; bitrate: number };
  duck: { on: boolean; db: number; ratio: number; threshold: number; attack: number; release: number };
  timing: { intro: number; speechStart: number; fadeIn: number; fadeOut: number; outro: number; target: number; max: number };
  loudness: { lufs: number; truePeak: number; musicGain: number; speechGain: number };
}

const CSS = `
.cd{--bg:#F7F6FC;--paper:#FFFFFF;--soft:#F4F3FB;--ink:#12111F;--mute:#64748B;--line:#E4E2F0;--accent:#4F46E5;
 --ok:#10B981;--run:#0EA5E9;--bad:#F43F5E;--off:#94A3B8;--violet:#8B5CF6;
 background:var(--bg);color:var(--ink);font-feature-settings:"tnum" 1}
.dark .cd{--bg:#070B17;--paper:#0B1020;--soft:#11162A;--ink:#F1F5F9;--mute:#94A3B8;--line:#1C2236;--accent:#818CF8;
 --ok:#34D399;--run:#38BDF8;--bad:#FB7185;--off:#94A3B8;--violet:#A78BFA}
@keyframes cd-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.cd-in{animation:cd-in .55s cubic-bezier(.22,1,.36,1) backwards}
@keyframes cd-pop{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}
.cd-pop{animation:cd-pop .16s ease both}
@keyframes cd-seg{from{transform:scaleX(0);opacity:.4}to{transform:scaleX(1);opacity:1}}
.cd-seg{transform-origin:0 50%;animation:cd-seg .9s cubic-bezier(.22,1,.36,1) backwards}
@keyframes cd-node{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
.cd-node{animation:cd-node .45s cubic-bezier(.34,1.56,.64,1) backwards}
@keyframes cd-toast{from{opacity:0;transform:translate(-50%,-12px)}to{opacity:1;transform:translate(-50%,0)}}
.cd-toast{animation:cd-toast .35s cubic-bezier(.22,1,.36,1) both}
@keyframes cd-modal{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
.cd-modal{animation:cd-modal .3s cubic-bezier(.22,1,.36,1) both}
@keyframes cd-ping{75%,100%{transform:scale(2.4);opacity:0}}
.cd-ping{animation:cd-ping 1.9s cubic-bezier(0,0,.2,1) infinite}
.cd input[type=range]{accent-color:var(--accent);height:4px;cursor:pointer}
@media (prefers-reduced-motion: reduce){.cd-in,.cd-pop,.cd-seg,.cd-node,.cd-toast,.cd-modal{animation:none}.cd-ping{animation:none}}
`;

/* ───────── Helpers ───────── */
const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const s2 = (ms: number) => `${(ms / 1000).toFixed(2)} s`;
const s3 = (ms: number) => `${(ms / 1000).toFixed(3)} s`;

function useBars(seed: string, n: number) {
  return useMemo(() => {
    const h = hashStr(seed);
    return Array.from({ length: n }, (_, i) => 0.2 + 0.8 * Math.abs(Math.sin((h % 97) + i * 0.5) * Math.cos((h % 31) + i * 0.21)));
  }, [seed, n]);
}

function Wave({ seed, bars = 60, height = 28, progress = 0, onSeek }: { seed: string; bars?: number; height?: number; progress?: number; onSeek?: (p: number) => void }) {
  const hs = useBars(seed, bars);
  return (
    <div className="flex w-full cursor-pointer items-center gap-[2px]" style={{ height }} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onSeek?.((e.clientX - r.left) / r.width); }} aria-hidden="true">
      {hs.map((h, i) => <span key={i} className="flex-1 rounded-full transition-colors duration-200" style={{ height: `${h * 100}%`, background: i / bars < progress ? "var(--accent)" : "color-mix(in srgb, var(--accent) 22%, var(--line))" }} />)}
    </div>
  );
}

/* Playback backed by a real <audio> element when a source URL is available
   (direct `src`, or lazily resolved via `getSrc`); falls back to a simulated
   timer when there is no audio source. */
function usePlayback(seconds: number, seed: string, src?: string | null, getSrc?: () => Promise<string | null>) {
  const [playing, setPlaying] = useState(false);
  const [p, setP] = useState(0);
  const [loading, setLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const resolvedRef = useRef<string | null>(null);
  const prefsRef = useRef({ volume: 1, muted: false });
  const real = !!(src || getSrc);
  const [prevSeed, setPrevSeed] = useState(seed);
  if (prevSeed !== seed) {
    setPrevSeed(seed);
    setP(0); setPlaying(false); setLoading(false);
  }

  // Release the audio element when the seed changes or on unmount
  useEffect(() => {
    return () => { audioRef.current?.pause(); audioRef.current = null; resolvedRef.current = null; };
  }, [seed]);

  // Simulated progress fallback (only when there is no real audio source)
  useEffect(() => {
    if (real || !playing) return;
    const t = window.setInterval(() => setP((x) => { const n = x + 0.05 / seconds; if (n >= 1) { setPlaying(false); return 0; } return n; }), 50);
    return () => window.clearInterval(t);
  }, [real, playing, seconds]);

  const ensure = async (): Promise<HTMLAudioElement | null> => {
    if (audioRef.current) return audioRef.current;
    let url = resolvedRef.current ?? src ?? null;
    if (!url && getSrc) {
      setLoading(true);
      try { url = await getSrc(); } catch { url = null; } finally { setLoading(false); }
      if (url) resolvedRef.current = url;
    }
    if (!url) return null;
    const a = new Audio(url);
    a.volume = prefsRef.current.volume;
    a.muted = prefsRef.current.muted;
    a.addEventListener("timeupdate", () => { if (a.duration) setP(a.currentTime / a.duration); });
    a.addEventListener("play", () => setPlaying(true));
    a.addEventListener("pause", () => setPlaying(false));
    a.addEventListener("ended", () => { setP(0); setPlaying(false); });
    audioRef.current = a;
    return a;
  };

  const toggle = async () => {
    if (!real) { setPlaying((v) => !v); return; }
    const a = audioRef.current;
    if (a && !a.paused) { a.pause(); return; }
    const el = await ensure();
    if (!el) return;
    try { await el.play(); } catch { setPlaying(false); }
  };

  const seek = (x: number) => {
    const c = Math.min(0.999, Math.max(0, x));
    const a = audioRef.current;
    if (a?.duration) a.currentTime = c * a.duration;
    setP(c);
  };

  const setVolume = (v: number) => {
    const vol = Math.min(1, Math.max(0, v / 100));
    prefsRef.current.volume = vol;
    if (audioRef.current) audioRef.current.volume = vol;
  };
  const setMuted = (m: boolean) => {
    prefsRef.current.muted = m;
    if (audioRef.current) audioRef.current.muted = m;
  };

  return { playing, p, seconds, loading, toggle, seek, setVolume, setMuted };
}
type Playback = ReturnType<typeof usePlayback>;

function MoreMenu({ items, label }: { items: { label: string; icon: LucideIcon; run: () => void }[]; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={ref} className={`relative ${open ? "z-50" : ""}`}>
      <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={`grid h-7 w-7 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--paper)] hover:text-[var(--ink)] ${focus}`}><MoreVertical className="h-4 w-4" /></button>
      {open && (
        <div role="menu" className="cd-pop absolute right-0 top-full z-50 mt-1 w-44 rounded-xl border border-[var(--line)] !bg-[var(--paper)] p-1 shadow-[0_20px_40px_-12px_rgba(20,18,43,0.35)]" style={{ backgroundColor: "var(--paper)" }}>
          {items.map(({ label: l, icon: I, run }) => <button key={l} role="menuitem" type="button" onClick={() => { setOpen(false); run(); }} className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[12.5px] transition-colors hover:bg-[var(--soft)]"><I className="h-3.5 w-3.5 opacity-70" />{l}</button>)}
        </div>
      )}
    </div>
  );
}

function Player({ seed, seconds, pb, big, name, menu, src, getSrc }: { seed: string; seconds: number; pb?: Playback; big?: boolean; name: string; menu: { label: string; icon: LucideIcon; run: () => void }[]; src?: string | null; getSrc?: () => Promise<string | null> }) {
  const own = usePlayback(seconds, seed, src, getSrc);
  const ctl = pb ?? own;
  const { playing, p, toggle, seek, loading } = ctl;
  const [muted, setMutedLocal] = useState(false);
  const [vol, setVolLocal] = useState(70);
  useEffect(() => { ctl.setVolume(vol); ctl.setMuted(muted); });
  return (
    <div className={`flex items-center gap-3 rounded-xl bg-[var(--soft)] ring-1 ring-inset ring-[var(--line)] ${big ? "px-4 py-3" : "px-3 py-2.5"}`}>
      <button type="button" onClick={toggle} disabled={loading} aria-label={playing ? `Pause ${name}` : `Play ${name}`} className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-[0_8px_16px_-6px_rgba(79,70,229,0.7)] transition active:scale-90 disabled:opacity-60 ${focus} ${big ? "h-10 w-10" : "h-8 w-8"}`}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
      </button>
      <span className="w-[72px] shrink-0 text-[12px] tabular-nums text-[var(--mute)]">{mmss(p * seconds)} / {mmss(seconds)}</span>
      <div className="min-w-0 flex-1"><Wave seed={seed} progress={p} bars={big ? 96 : 40} height={big ? 34 : 24} onSeek={seek} /></div>
      <button type="button" onClick={() => { const m = !muted; setMutedLocal(m); ctl.setMuted(m); }} aria-label={muted ? "Unmute" : "Mute"} className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--paper)] hover:text-[var(--ink)] ${focus}`}>{muted || vol === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}</button>
      {big && <input type="range" aria-label="Volume" min={0} max={100} value={muted ? 0 : vol} onChange={(e) => { const v = Number(e.target.value); setMutedLocal(false); ctl.setMuted(false); setVolLocal(v); ctl.setVolume(v); }} className="hidden w-24 shrink-0 sm:block" />}
      <MoreMenu label={`More options for ${name}`} items={menu} />
    </div>
  );
}

function Card({ title, children, className = "", right, delay = 0 }: { title: string; children: ReactNode; className?: string; right?: ReactNode; delay?: number }) {
  return (
    <section className={`${card} cd-in p-4 ${className}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="mb-3 flex items-center justify-between gap-3"><h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>{right}</div>
      {children}
    </section>
  );
}

function CopyBtn({ text, label, onCopy }: { text: string; label: string; onCopy: (t: string, m: string) => void }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={`Copy ${label}`} title={`Copy ${label}`} onClick={() => { onCopy(text, `${label} copied`); setDone(true); window.setTimeout(() => setDone(false), 1300); }} className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}>
      {done ? <Check className="h-3.5 w-3.5 text-[var(--ok)]" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

/* ───────── Overview pieces ───────── */
function Timeline({ playhead, JOB }: { playhead: number; JOB: JobView }) {
  const T = JOB.timing, total = T.target;
  const speechMs = Math.round(JOB.speech.seconds * 1000);
  const speechEnd = T.speechStart + speechMs;
  const fadeStart = total - T.fadeOut;
  const pct = (ms: number) => `${(ms / total) * 100}%`;
  const duckFrom = T.speechStart - 1000, duckTo = Math.min(fadeStart, speechEnd + 1000);
  const ticks = [0, T.intro, T.speechStart, speechEnd, fadeStart, total];
  const seg = (a: number, b: number): CSSProperties => ({ left: pct(a), width: pct(b - a) });
  return (
    <div className="relative">
      <div className="relative h-[54px] overflow-hidden rounded-lg ring-1 ring-inset ring-[var(--line)]" role="img" aria-label={`Arrangement: intro ${s2(T.intro)}, instrumental, speech ${s2(speechMs)}, fade-out ${s2(T.fadeOut)}`}>
        <div className="cd-seg absolute inset-y-0 flex flex-col justify-center px-2 text-[11.5px] leading-tight" style={{ ...seg(0, T.intro), background: soft("--violet", 20), animationDelay: "100ms" }} title="Intro"><b className="font-semibold">Intro</b><span className="text-[var(--mute)]">{s2(T.intro)}</span></div>
        <div className="cd-seg absolute inset-y-0 flex flex-col justify-center px-2.5 text-[11.5px] leading-tight" style={{ ...seg(T.intro, fadeStart), background: soft("--run", 20), animationDelay: "220ms" }} title="Instrumental with ducking"><b className="font-semibold">Instrumental (with Ducking)</b><span className="text-[var(--mute)]">{s2(fadeStart - T.intro)}</span></div>
        <div aria-hidden="true" className="cd-seg absolute inset-y-0" style={{ ...seg(duckFrom, duckTo), backgroundImage: "repeating-linear-gradient(45deg, color-mix(in srgb, var(--run) 38%, transparent) 0 2px, transparent 2px 7px)", animationDelay: "380ms" }} />
        <div className="cd-seg absolute inset-y-1.5 flex flex-col items-center justify-center rounded-md text-[11.5px] leading-tight shadow-sm" style={{ ...seg(T.speechStart, speechEnd), background: `color-mix(in srgb, var(--ok) 26%, var(--paper))`, animationDelay: "480ms" }} title="Generated speech"><b className="font-semibold">Generated Speech</b><span className="text-[var(--mute)]">{s2(speechMs)}</span></div>
        <div className="cd-seg absolute inset-y-0 flex flex-col justify-center px-2 text-[11.5px] leading-tight" style={{ ...seg(fadeStart, total), background: soft("--violet", 20), animationDelay: "600ms" }} title="Fade-out"><b className="font-semibold">Fade-out</b><span className="text-[var(--mute)]">{s2(T.fadeOut)}</span></div>
        {playhead > 0 && <div aria-hidden="true" className="absolute inset-y-0 z-10 w-0.5 bg-[var(--accent)] shadow-[0_0_0_3px_color-mix(in_srgb,var(--accent)_20%,transparent)]" style={{ left: `${playhead * 100}%` }} />}
      </div>
      <div className="relative mt-1.5 h-9" aria-hidden="true">
        {ticks.map((t, i) => (
          <span key={i} className="absolute top-0 flex flex-col items-center text-[10.5px] tabular-nums text-[var(--mute)]" style={{ left: pct(t), transform: i === 0 ? "none" : i === ticks.length - 1 ? "translateX(-100%)" : "translateX(-50%)", alignItems: i === 0 ? "flex-start" : i === ticks.length - 1 ? "flex-end" : "center" }}>
            <span className="h-1.5 w-px bg-[var(--line)]" style={{ background: "var(--mute)", opacity: 0.4 }} />{s2(t)}
          </span>
        ))}
      </div>
      <ul className="mt-1 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-[11.5px] text-[var(--mute)]">
        {([[soft("--violet", 28), "Intro / Outro (Fade)", false], [soft("--run", 28), "Instrumental", false], ["", `Ducking (${JOB.duck.db.toFixed(1)} dB, ${JOB.duck.ratio.toFixed(1)}:1)`, true], [`color-mix(in srgb, var(--ok) 30%, var(--paper))`, "Generated Speech", false]] as [string, string, boolean][]).map(([bg, l, hatch]) => (
          <li key={l} className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded-[4px] ring-1 ring-inset ring-[var(--line)]" style={hatch ? { backgroundImage: "repeating-linear-gradient(45deg, color-mix(in srgb, var(--run) 45%, transparent) 0 2px, transparent 2px 5px)" } : { background: bg }} />{l}</li>
        ))}
      </ul>
    </div>
  );
}

function Lineage({ onCopy, large, JOB }: { onCopy: (t: string, m: string) => void; large?: boolean; JOB: JobView }) {
  const nodes = [
    { icon: Mic, title: "Source Audio Artifact", id: JOB.speech.id, meta: [JOB.speech.kind, s3(JOB.speech.seconds * 1000), `${JOB.speech.format} (${JOB.speech.size})`] },
    { icon: Music2, title: "Composition Job (This Job)", id: JOB.id, meta: [JOB.reason, `Attempt: ${JOB.attempt}`, JOB.track.code], status: true },
    { icon: FileAudio, title: "Output Audio Artifact", id: JOB.output.id, meta: [JOB.output.kind, s3(JOB.output.seconds * 1000), `${JOB.output.format} (${JOB.output.size})`] },
  ];
  return (
    <ol>
      {nodes.map((n, i) => (
        <li key={n.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
          <div className="flex flex-col items-center">
            <span className="cd-node grid h-5 w-5 shrink-0 place-items-center rounded-full text-white" style={{ background: "var(--ok)", animationDelay: `${300 + i * 180}ms` }}><Check className="h-3 w-3" strokeWidth={3} /></span>
            {i < nodes.length - 1 && <span aria-hidden="true" className="cd-seg my-1 w-px flex-1 origin-top" style={{ background: "color-mix(in srgb, var(--ok) 50%, transparent)", transformOrigin: "50% 0", animationDelay: `${420 + i * 180}ms` }} />}
          </div>
          <div className={`${i < nodes.length - 1 ? "pb-2.5" : ""} min-w-0`}>
            <div className="group rounded-xl border border-[var(--line)] bg-[var(--paper)] p-2.5 transition duration-300 hover:-translate-y-px hover:border-[var(--accent)]/40 hover:shadow-[0_10px_22px_-16px_rgba(79,70,229,0.5)]">
              <div className="flex items-start gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: soft("--accent", 11), color: "var(--accent)" }}><n.icon className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><p className="truncate text-[13px] font-semibold">{n.title}</p>{n.status && <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium" style={{ background: soft("--ok", 13), color: "var(--ok)" }}><CheckCircle2 className="h-3 w-3" />Completed</span>}</div>
                  <div className="flex items-center gap-1"><span className="truncate font-mono text-[11px] text-[var(--mute)]">{n.id}</span><CopyBtn text={n.id} label="ID" onCopy={onCopy} /></div>
                  <p className={`mt-1 flex flex-wrap gap-y-0.5 text-[11px] text-[var(--mute)] ${large ? "" : ""}`}>{n.meta.map((m, k) => <span key={m} className={k ? "ml-2 border-l border-[var(--line)] pl-2" : ""}>{m}</span>)}</p>
                </div>
              </div>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Tile({ icon: I, label, value, sub, copy, onCopy, className = "", mono }: { icon: LucideIcon; label: string; value: string; sub?: string; copy?: boolean; onCopy?: (t: string, m: string) => void; className?: string; mono?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-3 rounded-xl border border-[var(--line)] bg-[var(--soft)]/60 px-3 py-2.5 transition hover:border-[var(--accent)]/30 ${className}`}>
      <I className="h-[18px] w-[18px] shrink-0 text-[var(--mute)]" />
      <div className="min-w-0 flex-1"><p className="text-[11px] text-[var(--mute)]">{label}</p><p className={`truncate font-semibold leading-tight ${mono ? "font-mono text-[10.5px] font-medium" : "text-[13.5px]"}`} title={value}>{value}</p>{sub && <p className="truncate text-[11px] text-[var(--mute)]">{sub}</p>}</div>
      {copy && onCopy && <CopyBtn text={value} label={label} onCopy={onCopy} />}
    </div>
  );
}

function SummaryRows({ JOB }: { JOB: JobView }) {
  const rows: [LucideIcon, string, string][] = [
    [Package, "Product Code", JOB.product], [Layers, "Composition Profile", JOB.profile], [FileText, "Style / Resolved Style", JOB.style],
    [Music2, "Music Track", `${JOB.track.code} — ${JOB.track.title}`], [Gauge, "BPM / Musical Key", `${JOB.track.bpm} BPM / ${JOB.track.key}`],
    [AudioLines, "Ducking", `Enabled (${JOB.duck.db.toFixed(1)} dB, ${JOB.duck.ratio.toFixed(1)}:1)`], [Volume2, "Target Loudness", `${JOB.loudness.lufs.toFixed(2)} LUFS (True Peak ${JOB.loudness.truePeak.toFixed(2)} dB)`],
    [Timer, "Total Duration", `${s3(JOB.output.seconds * 1000)} (Target: ${s3(JOB.timing.target)})`],
  ];
  return (
    <dl className="divide-y divide-[var(--line)]/70">
      {rows.map(([I, k, v]) => (
        <div key={k} className="grid grid-cols-[auto_minmax(0,0.8fr)_minmax(0,1.2fr)] items-center gap-2.5 py-[7px] text-[12.5px]">
          <I className="h-3.5 w-3.5 text-[var(--mute)]" /><dt className="text-[var(--mute)]">{k}</dt><dd className="min-w-0 truncate text-right font-medium" title={v}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ───────── Other tabs ───────── */
function ParametersTab({ JOB }: { JOB: JobView }) {
  const groups: [string, [string, string][]][] = [
    ["Ducking", [["Enabled", JOB.duck.on ? "Yes" : "No"], ["Reduction", `${JOB.duck.db.toFixed(1)} dB`], ["Ratio", `${JOB.duck.ratio.toFixed(2)} : 1`], ["Threshold", JOB.duck.threshold.toFixed(5)], ["Attack", `${JOB.duck.attack} ms`], ["Release", `${JOB.duck.release} ms`]]],
    ["Timing", [["Intro", s3(JOB.timing.intro)], ["Speech starts", s3(JOB.timing.speechStart)], ["Fade in", s3(JOB.timing.fadeIn)], ["Fade out", s3(JOB.timing.fadeOut)], ["Outro", s3(JOB.timing.outro)]]],
    ["Output", [["Format", JOB.output.format], ["Bitrate", `${JOB.tech.bitrate} kbps`], ["Sample rate", `${JOB.tech.sampleRate.toLocaleString()} Hz`], ["Channels", JOB.tech.channels]]],
    ["Duration and loudness", [["Target", s3(JOB.timing.target)], ["Maximum", s3(JOB.timing.max)], ["Music gain", `${JOB.loudness.musicGain.toFixed(2)} dB`], ["Speech gain", `${JOB.loudness.speechGain.toFixed(2)} dB`], ["Loudness", `${JOB.loudness.lufs.toFixed(2)} LUFS`], ["True peak", `${JOB.loudness.truePeak.toFixed(2)} dBTP`]]],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {groups.map(([t, rows], i) => (
        <Card key={t} title={t} delay={i * 50}>
          <dl className="divide-y divide-[var(--line)]/70">{rows.map(([k, v]) => <div key={k} className="flex items-center justify-between gap-3 py-[7px] text-[12.5px]"><dt className="text-[var(--mute)]">{k}</dt><dd className="font-medium tabular-nums">{v}</dd></div>)}</dl>
        </Card>
      ))}
    </div>
  );
}

function ArtifactsTab({ onCopy, JOB, onDownload }: { onCopy: (t: string, m: string) => void; JOB: JobView; onDownload: (k: "speech" | "instrumental" | "output") => void }) {
  const items = [
    { icon: Mic, title: "Source speech", id: JOB.speech.id, kind: JOB.speech.kind, dur: s3(JOB.speech.seconds * 1000), fmt: `${JOB.speech.format}, ${JOB.speech.size}`, dl: "speech" as const },
    { icon: Music2, title: "Instrumental", id: JOB.track.code, kind: "MUSIC_TRACK", dur: s3(JOB.track.seconds * 1000), fmt: `${JOB.track.bpm} BPM, ${JOB.track.key}`, dl: "instrumental" as const },
    { icon: FileAudio, title: "Composed output", id: JOB.output.id, kind: JOB.output.kind, dur: s3(JOB.output.seconds * 1000), fmt: `${JOB.output.format}, ${JOB.output.size}`, dl: "output" as const },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {items.map((a, i) => (
        <Card key={a.title} title={a.title} delay={i * 60} right={<span className="rounded-full px-2 py-0.5 font-mono text-[10.5px]" style={{ background: soft("--accent", 12), color: "var(--accent)" }}>{a.kind}</span>}>
          <div className="flex items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl" style={{ background: soft("--accent", 11), color: "var(--accent)" }}><a.icon className="h-5 w-5" /></span>
            <div className="min-w-0"><div className="flex items-center gap-1"><span className="truncate font-mono text-[11.5px]">{a.id}</span><CopyBtn text={a.id} label="ID" onCopy={onCopy} /></div><p className="text-[12px] text-[var(--mute)]">{a.dur}, {a.fmt}</p></div></div>
          <button type="button" onClick={() => void onDownload(a.dl)} className={`${outlineBtn} mt-3 w-full`}><Download className="h-3.5 w-3.5" />Download</button>
        </Card>
      ))}
    </div>
  );
}

function RawJson({ onCopy, id, JOB }: { onCopy: (t: string, m: string) => void; id: string; JOB: JobView }) {
  const json = useMemo(() => JSON.stringify({
    id, status: JOB.status.toUpperCase(), product: JOB.product, idempotencyKey: JOB.idempotencyKey, generationReason: JOB.reason, attempt: JOB.attempt,
    createdAt: JOB.createdAt.replace(" ", "T") + "Z", completedAt: JOB.completedAt.replace(" ", "T") + "Z",
    sourceArtifactId: JOB.speech.id, outputArtifactId: JOB.output.id, musicTrack: JOB.track.code, profile: JOB.profile,
    parameters: { ducking: JOB.duck, timing: JOB.timing, loudness: JOB.loudness, output: { format: JOB.output.format, bitrateKbps: JOB.tech.bitrate, sampleRateHz: JOB.tech.sampleRate, channels: 2 } },
    result: { durationMs: JOB.output.seconds * 1000, sizeBytes: JOB.output.bytes, checksumSha256: JOB.output.checksum },
  }, null, 2), [id, JOB]);
  const html = useMemo(() => json.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+\.?\d*)/g, (m, str, colon, lit, num) => {
    if (str) return colon ? `<span style="color:var(--accent)">${str}</span>${colon}` : `<span style="color:var(--ok)">${str}</span>`;
    if (lit) return `<span style="color:var(--violet)">${lit}</span>`;
    return num ? `<span style="color:#D97706">${num}</span>` : m;
  }), [json]);
  return (
    <Card title="Raw JSON" right={<button type="button" onClick={() => onCopy(json, "JSON copied")} className={outlineBtn}><Copy className="h-3.5 w-3.5" />Copy</button>}>
      <pre className="max-h-[520px] overflow-auto rounded-xl bg-[var(--soft)] p-4 font-mono text-[12px] leading-relaxed ring-1 ring-inset ring-[var(--line)]" dangerouslySetInnerHTML={{ __html: html }} />
    </Card>
  );
}

/* ───────── Page ───────── */
const TABS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: Info }, { id: "parameters", label: "Parameters", icon: SlidersHorizontal },
  { id: "artifacts", label: "Artifacts", icon: Layers }, { id: "lineage", label: "Lineage", icon: GitBranch }, { id: "json", label: "Raw JSON", icon: Braces },
];

export default function JobDetailsClient({ jobId }: { jobId: string }) {
  const [tab, setTab] = useState("overview");
  const [logs, setLogs] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const canMutate = useCanMutate();
  const createJob = useCreateCompositionJob();
  const { data: job, isLoading: jobLoading, error: jobError } = useCompositionJob(jobId);
  const { data: output } = useCompositionJobOutput(jobId, job?.status === "COMPLETED");
  const { data: prevJob } = useCompositionJob(job?.previousCompositionJobId ?? "");
  const instTrackId = job?.musicTrackId || job?.compositionParameters?.musicTrackId || null;
  const { data: instTrack } = useMusicTrack(instTrackId);
  const speechArtifactRef = useRef<RecoveredArtifact | null>(null);

  const main = usePlayback(output?.durationMs ? output.durationMs / 1000 : 15, jobId, output?.mediaUrl ?? null);

  const say = (m: string) => { setToastMsg(m); window.setTimeout(() => setToastMsg((t) => (t === m ? "" : t)), 2400); };
  const copy = async (text: string, msg: string) => { try { await navigator.clipboard.writeText(text); say(msg); } catch { say("Couldn't copy"); } };
  const regenerate = async () => {
    if (!job || createJob.isPending) return;
    const styleCode = instTrack?.style?.code;
    if (!styleCode) { say("Couldn't resolve the music style for this job"); return; }
    try {
      await createJob.mutateAsync({
        conversationId: job.conversationId,
        sourceAudioArtifactId: job.sourceAudioArtifactId,
        styleSelection: styleCode,
        profileCode: job.compositionParameters?.profileCode ?? null,
        previousCompositionJobId: job.id,
        generationReason: "CUSTOMER_REGENERATION",
        idempotencyKey: crypto.randomUUID(),
      });
      say("Regeneration queued");
    } catch {
      say("Failed to queue regeneration");
    }
  };
  const downloadMedia = async (url: string | null | undefined, name: string) => {
    if (!url) { say("No audio file available yet"); return; }
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error("bad status");
      const blob = await res.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      URL.revokeObjectURL(a.href);
      say("Download started");
    } catch {
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.click();
      say("Download started");
    }
  };
  
  // Map API data to UI format
  const uiStatus = job ? mapJobStatus(job.status) : "Processing";
  const st = STATUS[uiStatus], StIcon = st.icon;

  if (jobLoading) {
    return (
      <div className="cd flex min-h-[600px] items-center justify-center">
        <MusicLoader label="Loading composition" />
      </div>
    );
  }

  if (jobError || !job) {
    return (
      <div className="cd flex min-h-[600px] flex-col items-center justify-center">
        <AlertCircle className="h-12 w-12 text-[var(--bad)]" />
        <p className="mt-4 text-[var(--mute)]">Failed to load job details</p>
        <Link href={ROUTES.jobs} className={outlineBtn}>Back to jobs</Link>
      </div>
    );
  }

  // Build UI data from API response
  const instAsset = instTrack?.preparedAsset ?? instTrack?.originalAsset ?? null;
  const instSeconds = (instAsset?.durationMs ?? 60_000) / 1000;
  const JOB = {
    id: job.id,
    status: uiStatus,
    idempotencyKey: job.idempotencyKey,
    reason: job.generationReason,
    createdAt: job.createdAt.slice(0, 16).replace("T", " "),
    completedAt: job.completedAt ? job.completedAt.slice(0, 16).replace("T", " ") : "",
    product: job.productCode,
    profile: job.compositionParameters.profileCode,
    style: job.compositionParameters.settings.profileCode,
    error: job.errorMessage ?? "",
    track: {
      code: job.compositionParameters.musicTrackCode || instTrack?.code || "",
      title: instTrack?.title || "",
      bpm: instTrack?.bpm ?? job.compositionParameters.musicBpm ?? 0,
      key: instTrack?.musicalKey || job.compositionParameters.musicKey || "",
      seconds: instSeconds,
    },
    speech: { id: job.sourceAudioArtifactId, seconds: job.compositionParameters.speechDurationMs / 1000, format: "MP3", size: "Unknown", kind: "AI_GENERATED_SPEECH", voice: "AI Generated" },
    output: output ? {
      id: output.artifactId,
      seconds: output.durationMs / 1000,
      format: output.fileFormat.toUpperCase(),
      size: `${(output.mediaSize / 1024).toFixed(0)} KB`,
      kind: "COMPOSED_AUDIO",
      bytes: output.mediaSize,
      checksum: output.checksumSha256,
    } : { id: "", seconds: 0, format: "", size: "", kind: "COMPOSED_AUDIO", bytes: 0, checksum: "" },
    tech: { sampleRate: output?.sampleRate || 44100, channels: output?.channels === 2 ? "2 (Stereo)" : "1 (Mono)", bitrate: output?.bitrateKbps || 128 },
    duck: { on: job.compositionParameters.duckingEnabled, db: job.compositionParameters.musicGainDb, ratio: job.compositionParameters.duckingRatio, threshold: job.compositionParameters.duckingThreshold, attack: job.compositionParameters.duckingAttackMs, release: job.compositionParameters.duckingReleaseMs },
    timing: { intro: job.compositionParameters.introDurationMs, speechStart: 0, fadeIn: job.compositionParameters.fadeInMs, fadeOut: job.compositionParameters.fadeOutMs, outro: job.compositionParameters.outroDurationMs, target: job.compositionParameters.targetDurationMs, max: job.compositionParameters.maximumDurationMs },
    loudness: { lufs: job.compositionParameters.targetLoudnessLufs, truePeak: job.compositionParameters.truePeakDb, musicGain: job.compositionParameters.musicGainDb, speechGain: job.compositionParameters.speechGainDb },
    attempt: job.attemptCount,
  };

  // Lazily resolve the source speech artifact (POST .../source-artifacts/recover)
  const getSpeechArtifact = async () => {
    if (!speechArtifactRef.current) {
      speechArtifactRef.current = await recoverSourceArtifact({ generationJobId: job.generationJobId });
    }
    return speechArtifactRef.current;
  };
  const speechSrc = async () => (await getSpeechArtifact()).mediaUrl;

  const sameInstrumental = !!(prevJob && (prevJob.musicTrackId === job.musicTrackId
    || (prevJob.compositionParameters?.musicTrackCode && prevJob.compositionParameters.musicTrackCode === job.compositionParameters?.musicTrackCode)));

  const downloadArtifact = async (kind: "speech" | "instrumental" | "output") => {
    try {
      if (kind === "output") {
        if (output?.mediaUrl) await downloadMedia(output.mediaUrl, output.mediaFileName || `${jobId}.audio`);
        else say("No composed audio available yet");
      } else if (kind === "speech") {
        const a = await getSpeechArtifact();
        await downloadMedia(a.mediaUrl, a.mediaFileName);
      } else {
        if (instAsset) await downloadMedia(instAsset.mediaUrl, instAsset.fileName);
        else say("No instrumental audio available");
      }
    } catch {
      say("Download failed");
    }
  };

  const composedMenu = [
    { label: "Download", icon: Download, run: () => void downloadArtifact("output") },
    { label: "Copy link", icon: Copy, run: () => { if (output?.mediaUrl) void copy(output.mediaUrl, "Link copied"); else say("No audio file yet"); } },
  ];
  const speechMenu = [
    { label: "Download", icon: Download, run: () => void downloadArtifact("speech") },
    { label: "Copy artifact ID", icon: Copy, run: () => void copy(JOB.speech.id, "Artifact ID copied") },
  ];
  const instMenu = [
    { label: "Download", icon: Download, run: () => void downloadArtifact("instrumental") },
    { label: "Copy track code", icon: Copy, run: () => void copy(JOB.track.code, "Track code copied") },
  ];

  return (
    <div className="cd relative min-h-full px-4 py-4 xl:px-5">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="mx-auto max-w-[1400px]">
        {/* Header */}
        <header className="cd-in flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link href={ROUTES.jobs} aria-label="Back to jobs" className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[var(--mute)] transition hover:-translate-x-0.5 hover:text-[var(--ink)] ${focus}`}><ArrowLeft className="h-4 w-4" /></Link>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-[0_10px_20px_-8px_rgba(79,70,229,0.8)]"><Music2 className="h-5 w-5" /></span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-[21px] font-semibold leading-tight tracking-tight">Composition Details</h1>
                <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold" style={{ background: soft(st.v, 13), color: `var(${st.v})` }}>
                  {JOB.status === "Processing" ? <span className="relative flex h-2 w-2"><span className="cd-ping absolute inset-0 rounded-full" style={{ background: `var(${st.v})` }} /><span className="relative h-2 w-2 rounded-full" style={{ background: `var(${st.v})` }} /></span> : <StIcon className="h-3.5 w-3.5" />}{JOB.status}
                </span>
              </div>
              <p className="text-[12.5px] font-light text-[var(--mute)]">View the composed audio, sources, parameters, and job lineage.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setLogs(true)} className={outlineBtn}><ScrollText className="h-3.5 w-3.5" />View Logs</button>
            <button type="button" onClick={() => void regenerate()} disabled={createJob.isPending || !canMutate} title={!canMutate ? "You don't have permission to regenerate compositions" : undefined} className={outlineBtn}><RefreshCw className={`h-3.5 w-3.5 ${createJob.isPending ? "animate-spin" : ""}`} />Regenerate</button>
            <button type="button" disabled={JOB.status !== "Processing" || !canMutate} title={!canMutate ? "You don't have permission to cancel jobs" : undefined} className={outlineBtn}><Ban className="h-3.5 w-3.5" />Cancel</button>
            <button type="button" onClick={() => void downloadArtifact("output")} className={primaryBtn}><Download className="h-3.5 w-3.5" />Download</button>
          </div>
        </header>

        {/* Metadata strip */}
        <dl className="cd-in mt-4 grid grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-3 xl:grid-cols-5 xl:divide-x xl:divide-[var(--line)]" style={{ animationDelay: "60ms" }}>
          {([
            ["Job ID", jobId, true, null], ["Idempotency Key", JOB.idempotencyKey, true, null], ["Generation Reason", JOB.reason, false, "chip"],
            ["Created At", JOB.createdAt, false, Calendar], ["Completed At", JOB.completedAt, false, Calendar],
          ] as [string, string, boolean, LucideIcon | "chip" | null][]).map(([k, v, cp, ic], i) => (
            <div key={k} className={`min-w-0 ${i ? "xl:pl-6" : ""}`}>
              <dt className="text-[12px] font-light pb-1 text-[var(--mute)]">{k}</dt>
              <dd className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[13px] font-medium">
                {ic === "chip" ? <span className="truncate rounded-xl px-2.5 font-light py-1 font-mono text-[11.5px]" style={{ background: soft("--accent", 12), color: "var(--accent)" }}>{v}</span>
                  : <>{ic && (() => { const I = ic as LucideIcon; return <I className="h-3.5 w-3.5 shrink-0 text-[var(--mute)]" />; })()}<span className={`truncate ${cp ? "font-mono text-[12.5px]" : "tabular-nums"}`} title={v}>{v}</span></>}
                {cp && <CopyBtn text={v} label={k} onCopy={copy} />}
              </dd>
            </div>
          ))}
        </dl>

        {/* Failure reason */}
        {JOB.status === "Failed" && (
          <div className="cd-in mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: "color-mix(in srgb, var(--bad) 35%, transparent)", background: "color-mix(in srgb, var(--bad) 7%, var(--paper))", animationDelay: "100ms" }}>
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--bad)" }} />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold" style={{ color: "var(--bad)" }}>Composition failed</p>
              <p className="mt-0.5 break-words text-[12.5px] text-[var(--mute)]">{JOB.error || "The server did not provide an error message."}</p>
            </div>
          </div>
        )}

        {/* Reused instrumental warning */}
        {sameInstrumental && prevJob && (
          <div className="cd-in mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: "color-mix(in srgb, #F59E0B 45%, transparent)", background: "color-mix(in srgb, #F59E0B 8%, var(--paper))", animationDelay: "120ms" }}>
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "#D97706" }} />
            <p className="text-[12.5px] text-[var(--ink)]"><b>Reused instrumental.</b> This composition reuses the same music track (<span className="font-mono">{JOB.track.code}</span>) as the previous job.</p>
          </div>
        )}

        {/* Tabs */}
        <div role="tablist" aria-label="Composition sections" className="mt-4 flex gap-1 overflow-x-auto border-b border-[var(--line)] [scrollbar-width:none]">
          {TABS.map(({ id, label, icon: I }) => {
            const on = tab === id;
            return (
              <button key={id} role="tab" type="button" aria-selected={on} onClick={() => setTab(id)} className={`relative inline-flex shrink-0 items-center gap-2 rounded-t-lg px-4 py-2.5 text-[13px] font-medium transition-colors ${focus} ${on ? "text-[var(--accent)]" : "text-[var(--mute)] hover:text-[var(--ink)]"}`} style={on ? { background: soft("--accent", 8) } : undefined}>
                <I className="h-4 w-4" />{label}
                <span className="absolute inset-x-0 -bottom-px h-[2px] origin-center rounded-full bg-[var(--accent)] transition-transform duration-300" style={{ transform: on ? "scaleX(1)" : "scaleX(0)" }} />
              </button>
            );
          })}
        </div>

        <div key={tab} role="tabpanel" className="cd-in mt-4" style={{ animationDuration: ".35s" }}>
          {tab === "overview" && (
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_370px]">
              <div className="min-w-0 space-y-4">
                <Card title="Composed Audio (NameTune Preview)">
                  <Player big seed="main" seconds={JOB.output.seconds} pb={main} name="composed audio" menu={composedMenu} />
                </Card>
                <div className="grid gap-4 md:grid-cols-2">
                  <Card title={`Source Speech (${JOB.speech.voice})`} delay={40}><Player seed={JOB.speech.id} seconds={JOB.speech.seconds} getSrc={speechSrc} name="source speech" menu={speechMenu} /></Card>
                  <Card title={`Instrumental (${JOB.track.code})`} delay={80}><Player seed={JOB.track.code} seconds={JOB.track.seconds} src={instAsset?.mediaUrl ?? null} name="instrumental" menu={instMenu} /></Card>
                </div>
                <Card title={`Arrangement Timeline (${(JOB.timing.target / 1000).toFixed(2)} s)`} delay={120}><Timeline playhead={main.p} JOB={JOB} /></Card>
                <Card title="Technical Metadata" delay={160}>
                  <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                    <Tile icon={Timer} label="Duration" value={s3(JOB.output.seconds * 1000)} />
                    <Tile icon={AudioLines} label="Sample Rate" value={`${JOB.tech.sampleRate.toLocaleString()} Hz`} />
                    <Tile icon={Headphones} label="Channels" value={JOB.tech.channels} />
                    <Tile icon={Gauge} label="Bitrate" value={`${JOB.tech.bitrate} kbps`} />
                    <Tile icon={RefreshCw} label="Attempts" value={String(JOB.attempt)} />
                    <Tile icon={HardDrive} label="File Size" value={`${JOB.output.bytes.toLocaleString()} B`} />
                    <Tile icon={Hash} label="Checksum (SHA-256)" value={JOB.output.checksum} mono copy onCopy={copy} className="col-span-2" />
                    <Tile icon={Music2} label="Music Track" value={JOB.track.code} sub={JOB.track.title} className="col-span-2 lg:col-span-1" />
                  </div>
                </Card>
              </div>
              <div className="min-w-0 space-y-4">
                {job.previousCompositionJobId && (
                  <Card title="Compare with Previous" delay={30}>
                    {prevJob ? (
                      <div>
                        <div className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 pb-1.5 text-[10.5px] font-medium uppercase tracking-wide text-[var(--mute)]">
                          <span>Setting</span><span className="text-right">This job</span><span className="text-right">Previous</span>
                        </div>
                        <dl className="divide-y divide-[var(--line)]/70">
                          {([
                            ["Status", JOB.status, mapJobStatus(prevJob.status)],
                            ["Created", JOB.createdAt, prevJob.createdAt.slice(0, 16).replace("T", " ")],
                            ["Duration", s3(JOB.output.seconds * 1000), s3(prevJob.compositionParameters?.compositionDurationMs ?? prevJob.compositionParameters?.targetDurationMs ?? 0)],
                            ["Music track", JOB.track.code, prevJob.compositionParameters?.musicTrackCode ?? "—"],
                            ["Profile", JOB.profile, prevJob.compositionParameters?.profileCode ?? "—"],
                            ["Attempts", String(JOB.attempt), String(prevJob.attemptCount)],
                          ] as [string, string, string][]).map(([k, cur, prev]) => (
                            <div key={k} className="grid grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 py-[7px] text-[12px]">
                              <dt className="text-[var(--mute)]">{k}</dt>
                              <dd className="truncate text-right font-medium" title={cur}>{cur}</dd>
                              <dd className={`truncate text-right ${cur === prev ? "text-[var(--mute)]" : "font-medium"}`} title={prev}>{prev}</dd>
                            </div>
                          ))}
                        </dl>
                        <Link href={`/audio-composition/jobs/${prevJob.id}`} className={`mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--accent)] transition hover:underline ${focus}`}>
                          <GitBranch className="h-3.5 w-3.5" />Open previous composition
                        </Link>
                      </div>
                    ) : (
                      <p className="flex items-center gap-2 text-[12.5px] text-[var(--mute)]"><Loader2 className="h-3.5 w-3.5 animate-spin" />Loading previous job…</p>
                    )}
                  </Card>
                )}
                <Card title="Job Lineage" delay={60}><Lineage onCopy={copy} JOB={JOB} /></Card>
                <Card title="Composition Summary" delay={120}><SummaryRows JOB={JOB} /></Card>
              </div>
            </div>
          )}
          {tab === "parameters" && <ParametersTab JOB={JOB} />}
          {tab === "artifacts" && <ArtifactsTab onCopy={copy} JOB={JOB} onDownload={(k) => void downloadArtifact(k)} />}
          {tab === "lineage" && <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_370px]"><Card title="Job Lineage"><Lineage onCopy={copy} large JOB={JOB} /></Card><Card title="Composition Summary"><SummaryRows JOB={JOB} /></Card></div>}
          {tab === "json" && <RawJson onCopy={copy} id={jobId} JOB={JOB} />}
        </div>
      </div>

      {/* Logs */}
      {logs && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-[#12111F]/45 p-4 backdrop-blur-sm" onMouseDown={() => setLogs(false)}>
          <div role="dialog" aria-modal="true" aria-label="Job logs" onMouseDown={(e) => e.stopPropagation()} className="cd cd-modal w-full max-w-[560px] rounded-2xl border border-[var(--line)] !bg-[var(--paper)] p-5 shadow-[0_40px_80px_-30px_rgba(20,18,43,0.6)]">
            <div className="flex items-start justify-between gap-4"><div><h2 className="text-[16px] font-semibold">Job Logs</h2><p className="mt-0.5 truncate font-mono text-[11px] text-[var(--mute)]">{jobId}</p></div><button type="button" onClick={() => setLogs(false)} aria-label="Close" className={`grid h-8 w-8 place-items-center rounded-full text-[var(--mute)] hover:bg-[var(--soft)] ${focus}`}><X className="h-4 w-4" /></button></div>
            <ol className="mt-3 max-h-[320px] space-y-1 overflow-auto rounded-xl bg-[var(--soft)] p-3 font-mono text-[11.5px] ring-1 ring-inset ring-[var(--line)]">
              {LOGS.map(([t, lvl, msg]) => <li key={t} className="flex gap-3"><span className="shrink-0 text-[var(--mute)]">{t}</span><span className="shrink-0 uppercase" style={{ color: "var(--ok)" }}>{lvl}</span><span className="min-w-0">{msg}</span></li>)}
            </ol>
            <div className="mt-3 flex justify-end"><button type="button" onClick={() => copy(LOGS.map((l) => l.join(" ")).join("\n"), "Logs copied")} className={outlineBtn}><Copy className="h-3.5 w-3.5" />Copy logs</button></div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div role="status" className="cd-toast fixed left-1/2 top-4 z-[80] flex items-center gap-2 rounded-full bg-[#14122B] py-2 pl-3.5 pr-4 text-[12.5px] font-medium text-white shadow-2xl ring-1 ring-white/10">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />{toastMsg}
        </div>
      )}
    </div>
  );
}
