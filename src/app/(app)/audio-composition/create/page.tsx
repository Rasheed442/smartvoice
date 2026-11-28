"use client";

/*
  Create Audio Composition: laid out like the reference.
  · One panel with five numbered sections divided by hairlines, plus a sticky summary panel on the right
  · Composition settings in four columns (Ducking, Timing, Output, Duration)
  · Compact type and spacing; indigo / violet + slate palette, light and dark (`.dark`) via CSS variables
  · Nothing has a fixed minimum width, so it sits next to your sidebar without sideways scrolling
*/

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle, AudioLines, BadgeCheck, Check, CheckCircle2, ChevronDown, ChevronUp, Copy, Download, FileAudio,
  FolderOpen, Globe, HardDrive, Info, Layers, Loader2, Music2, Pause, Play, Plus, Repeat, RefreshCw, Settings2,
  ShieldCheck, Sparkles, Timer, Volume2, VolumeX, X, type LucideIcon,
} from "lucide-react";

import { useMusicStyles, useMusicTracks } from "@/hooks/use-music-catalogue";
import { useCompositionProfiles, useCreateCompositionJob } from "@/hooks/use-audio-composition";
import { useToast } from "@/components/toast";

/* Point these at your real paths */
const ROUTES = { jobs: "/audio-composition/jobs" };

/* ───────── Helpers ───────── */
// Placeholder artifact type for manual ID input (no list endpoint in API)
interface Artifact { id: string; file: string; customer: string; seconds: number; size: string; format: string; voice: string }

// Placeholder for when no artifact is selected
const ARTIFACTS_PLACEHOLDER: Artifact[] = [{
  id: "",
  file: "No artifact selected",
  customer: "",
  seconds: 0,
  size: "",
  format: "",
  voice: "",
}];

const STYLES = [
  { id: "AFROBEATS", name: "Afrobeats", desc: "Vibrant, rhythmic African energy", hue: "#6366F1" },
  { id: "AMAPIANO", name: "Amapiano", desc: "Deep, percussive house groove", hue: "#A855F7" },
  { id: "HIGHLIFE", name: "Highlife", desc: "Melodic West African vibes", hue: "#14B8A6" },
  { id: "HIPHOP", name: "Hip-Hop", desc: "Contemporary urban beat", hue: "#F59E0B" },
  { id: "POP", name: "Pop", desc: "Upbeat and versatile", hue: "#EC4899" },
];

interface Track { code: string; title: string; style: string; bpm: number; key: string; prepared: number; loopable: boolean; commercial: boolean; licensed: boolean }

interface Settings {
  duck: boolean; threshold: number; ratio: number; attack: number; release: number;
  intro: number; fadeIn: number; fadeOut: number; outro: number;
  format: string; bitrate: string; sampleRate: string; channels: string;
  target: number; max: number; musicGain: number; speechGain: number; loudness: number; truePeak: number;
}
const BASE: Settings = { duck: true, threshold: 0.05, ratio: 6, attack: 20, release: 300, intro: 1500, fadeIn: 500, fadeOut: 2000, outro: 2000, format: "MP3", bitrate: "128", sampleRate: "44100", channels: "2 (Stereo)", target: 15000, max: 30000, musicGain: -12, speechGain: 0, loudness: -16, truePeak: -1.5 };

/* ───────── Tokens ───────── */
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50";
const soft = (v: string, pct = 12) => `color-mix(in srgb, var(${v}) ${pct}%, transparent)`;
const fieldBase = "w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] transition placeholder:text-[var(--mute)] hover:border-[var(--mute)]/40 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 disabled:cursor-not-allowed disabled:bg-[var(--soft)] disabled:text-[var(--mute)]";
const ghostBtn = `inline-flex h-8 shrink-0 items-center justify-center gap-2 rounded-md border border-[var(--line)] bg-[var(--paper)] px-3 text-[12.5px] font-light cursor-pointer transition hover:border-[var(--accent)]/50 hover:text-[var(--accent)] active:scale-[0.98] ${focus}`;
const primaryBtn = `inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-600 px-4 text-[13px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.8)] transition duration-300 hover:-translate-y-px hover:shadow-[0_12px_22px_-8px_rgba(79,70,229,0.9)] active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 ${focus}`;

const CSS = `
.cc{--bg:#F7F6FC;--paper:#FFFFFF;--soft:#F4F3FB;--ink:#12111F;--mute:#64748B;--line:#E4E2F0;--accent:#4F46E5;
 --ok:#10B981;--run:#0EA5E9;--bad:#F43F5E;--warn:#D97706;
 background:var(--bg);color:var(--ink);font-feature-settings:"tnum" 1}
.dark .cc{--bg:#070B17;--paper:#0B1020;--soft:#11162A;--ink:#F1F5F9;--mute:#94A3B8;--line:#1C2236;--accent:#818CF8;
 --ok:#34D399;--run:#38BDF8;--bad:#FB7185;--warn:#FBBF24}
@keyframes cc-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.cc-in{animation:cc-in .6s cubic-bezier(.22,1,.36,1) backwards}
@keyframes cc-pop{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}
.cc-pop{animation:cc-pop .16s ease both}
@keyframes cc-flash{from{background:color-mix(in srgb,var(--accent) 20%,transparent)}to{background:transparent}}
.cc-flash{animation:cc-flash 1.2s ease-out}
@keyframes cc-eq{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1)}}
.cc-eq{transform-origin:50% 100%;animation:cc-eq var(--d,1.2s) ease-in-out var(--dl,0s) infinite;animation-play-state:paused}
.cc-glyph:hover .cc-eq,.cc-glyph[data-on="true"] .cc-eq{animation-play-state:running}
@keyframes cc-toast{from{opacity:0;transform:translate(-50%,-12px)}to{opacity:1;transform:translate(-50%,0)}}
.cc-toast{animation:cc-toast .35s cubic-bezier(.22,1,.36,1) both}
@keyframes cc-modal{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
.cc-modal{animation:cc-modal .3s cubic-bezier(.22,1,.36,1) both}
@keyframes cc-check{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
.cc-check{animation:cc-check .35s cubic-bezier(.34,1.56,.64,1) both}
.cc input[type=number]{-moz-appearance:textfield;appearance:textfield}
.cc input[type=number]::-webkit-inner-spin-button,.cc input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
@media (prefers-reduced-motion: reduce){.cc-in,.cc-pop,.cc-toast,.cc-modal,.cc-check{animation:none;opacity:1}.cc-eq,.cc-flash{animation:none}}
`;

/* ───────── Helpers ───────── */
const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const sec = (ms: number) => `${(ms / 1000).toFixed(3)} s`;
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const hz = (v: string) => `${(Number(v) / 1000).toFixed(1)} kHz`;

function useBars(seed: string, n: number) {
  return useMemo(() => {
    const h = hashStr(seed);
    return Array.from({ length: n }, (_, i) => 0.22 + 0.78 * Math.abs(Math.sin((h % 97) + i * 0.5) * Math.cos((h % 31) + i * 0.21)));
  }, [seed, n]);
}

function Wave({ seed, bars = 40, height = 18, progress = 0, onSeek }: { seed: string; bars?: number; height?: number; progress?: number; onSeek?: (p: number) => void }) {
  const hs = useBars(seed, bars);
  return (
    <div className="flex w-full cursor-pointer items-center gap-[2px]" style={{ height }} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onSeek?.((e.clientX - r.left) / r.width); }} aria-hidden="true">
      {hs.map((h, i) => <span key={i} className="flex-1 rounded-full transition-colors duration-200" style={{ height: `${h * 100}%`, background: i / bars < progress ? "var(--accent)" : "var(--line)" }} />)}
    </div>
  );
}

function Player({ seed, seconds, name, onDownload, audioUrl }: { seed: string; seconds: number; name: string; onDownload: () => void; audioUrl?: string | null }) {
  const [playing, setPlaying] = useState(false);
  const [p, setP] = useState(0);
  const [muted, setMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setP(0);
    setPlaying(false);
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      const onTime = () => setP(audio.duration ? audio.currentTime / audio.duration : 0);
      const onPlay = () => setPlaying(true);
      const onPause = () => setPlaying(false);
      const onEnded = () => { setPlaying(false); setP(0); };
      audio.addEventListener("timeupdate", onTime);
      audio.addEventListener("play", onPlay);
      audio.addEventListener("pause", onPause);
      audio.addEventListener("ended", onEnded);
      return () => {
        audio.pause();
        audio.removeEventListener("timeupdate", onTime);
        audio.removeEventListener("play", onPlay);
        audio.removeEventListener("pause", onPause);
        audio.removeEventListener("ended", onEnded);
        audioRef.current = null;
      };
    }
    return undefined;
  }, [seed, audioUrl]);

  useEffect(() => {
    if (audioUrl || !playing) return;
    const t = window.setInterval(() => setP((x) => { const n = x + 0.1 / seconds; if (n >= 1) { setPlaying(false); return 0; } return n; }), 100);
    return () => window.clearInterval(t);
  }, [playing, seconds, audioUrl]);

  useEffect(() => { if (audioRef.current) audioRef.current.muted = muted; }, [muted]);

  const toggle = () => {
    const audio = audioRef.current;
    if (audio) {
      if (audio.paused) audio.play().catch(() => setPlaying(false));
      else audio.pause();
    } else {
      setPlaying((v) => !v);
    }
  };

  const seek = (x: number) => {
    const audio = audioRef.current;
    if (audio && audio.duration) {
      audio.currentTime = Math.min(0.99, Math.max(0, x)) * audio.duration;
    }
    setP(Math.min(0.99, Math.max(0, x)));
  };
  const btn = `grid h-7 w-7 shrink-0 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--paper)] hover:text-[var(--ink)] ${focus}`;
  return (
    <div className="flex h-[52px] min-w-0 items-center gap-2.5 rounded-lg bg-[var(--soft)] px-2.5 ring-1 ring-inset ring-[var(--line)]">
      <button type="button" onClick={toggle} aria-label={playing ? `Pause ${name}` : `Play ${name}`} className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-b from-indigo-500 to-indigo-600 text-white shadow-[0_6px_12px_-4px_rgba(79,70,229,0.7)] transition active:scale-90 ${focus}`}>
        {playing ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[11.5px] font-medium leading-tight">{name}</p>
        <div className="mt-1 flex items-center gap-2">
          <span className="w-[66px] shrink-0 text-[10.5px] tabular-nums text-[var(--mute)]">{mmss(p * seconds)} / {mmss(seconds)}</span>
          <div className="min-w-0 flex-1"><Wave seed={seed} progress={p} height={14} bars={36} onSeek={seek} /></div>
        </div>
      </div>
      <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className={`${btn} hidden sm:grid`}>{muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}</button>
      <button type="button" onClick={onDownload} aria-label="Download audio" className={btn}><Download className="h-3.5 w-3.5" /></button>
    </div>
  );
}

/* ───────── Form controls ───────── */
type Opt = { value: string; label: string; sub?: string };
function Select({ label, value, options, onChange, icon: Icon, disabled, xs, mono }: { label: string; value: string; options: Opt[]; onChange: (v: string) => void; icon?: LucideIcon; disabled?: boolean; xs?: boolean; mono?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  const cur = options.find((o) => o.value === value);
  return (
    <div ref={ref} className={`relative min-w-0 ${open ? "z-50" : ""}`}>
      <button type="button" disabled={disabled} aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={`${fieldBase} flex items-center justify-between gap-2 text-left ${xs ? "h-8 px-2.5 text-[12.5px]" : "h-9 px-3 text-[13px]"} ${open ? "border-[var(--accent)] ring-4 ring-[var(--accent)]/10" : ""} ${focus}`}>
        <span className="flex min-w-0 items-center gap-2">{Icon && <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />}<span className={`truncate ${mono ? "font-mono text-[12.5px]" : ""}`}>{cur?.label ?? "Select…"}</span></span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-[var(--mute)] transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className="cc-pop absolute left-0 top-full z-50 mt-1.5 max-h-60 w-full min-w-[150px] overflow-auto rounded-xl border border-[var(--line)] !bg-[var(--paper)] p-1 text-[var(--ink)] shadow-[0_20px_40px_-12px_rgba(20,18,43,0.35)] ring-1 ring-black/[0.03]" style={{ backgroundColor: "var(--paper)" }}>
          {options.map((o) => (
            <li key={o.value} role="option" aria-selected={o.value === value}>
              <button type="button" onClick={() => { onChange(o.value); setOpen(false); }} className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors hover:bg-[var(--soft)] ${o.value === value ? "bg-[var(--soft)] font-medium text-[var(--accent)]" : ""}`}>
                <span className="min-w-0"><span className={`block truncate ${mono ? "font-mono text-[12px]" : ""}`}>{o.label}</span>{o.sub && <span className="block truncate text-[11px] font-normal text-[var(--mute)]">{o.sub}</span>}</span>
                {o.value === value && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <div className="min-w-0"><p className="mb-1 text-[12px] font-medium text-[var(--mute)]">{label}{required && <span className="ml-0.5 text-[var(--bad)]">*</span>}</p>{children}</div>;
}

function Switch({ checked, onChange, label, sm }: { checked: boolean; onChange: (v: boolean) => void; label: string; sm?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={`relative shrink-0 rounded-full transition-colors duration-300 ${sm ? "h-[18px] w-8" : "h-5 w-9"} ${focus} ${checked ? "bg-[var(--accent)]" : "bg-[var(--mute)]/35"}`}>
      <span className={`absolute left-0.5 top-0.5 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] ${sm ? "h-3.5 w-3.5" : "h-4 w-4"} ${checked ? (sm ? "translate-x-3.5" : "translate-x-4") : ""}`} />
    </button>
  );
}

function NumField({ label, hint, value, onChange, step, min = 0, max, disabled, decimals = 0 }: { label: string; hint: string; value: number; onChange: (v: number) => void; step: number; min?: number; max?: number; disabled?: boolean; decimals?: number }) {
  const clamp = (n: number) => Math.min(max ?? Infinity, Math.max(min, Number(n.toFixed(decimals))));
  const sbtn = `grid h-3.5 w-5 place-items-center rounded text-[var(--mute)] transition hover:text-[var(--accent)] disabled:opacity-40 disabled:hover:text-[var(--mute)] ${focus}`;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
      <span className="flex min-w-0 items-center gap-1 text-[12px]">{label}<span title={hint} className="shrink-0 text-[var(--mute)]"><Info className="h-3 w-3" /></span></span>
      <div className="relative w-[84px] shrink-0">
        <input type="number" aria-label={label} disabled={disabled} value={Number.isFinite(value) ? value : ""} step={step} min={min} max={max} onChange={(e) => onChange(parseFloat(e.target.value) || 0)} className={`${fieldBase} h-8 pl-2.5 pr-6 text-[12.5px] tabular-nums ${focus}`} />
        <div className="absolute right-0.5 top-1/2 flex -translate-y-1/2 flex-col">
          <button type="button" tabIndex={-1} disabled={disabled} aria-label={`Increase ${label}`} onClick={() => onChange(clamp(value + step))} className={sbtn}><ChevronUp className="h-3 w-3" /></button>
          <button type="button" tabIndex={-1} disabled={disabled} aria-label={`Decrease ${label}`} onClick={() => onChange(clamp(value - step))} className={sbtn}><ChevronDown className="h-3 w-3" /></button>
        </div>
      </div>
    </div>
  );
}

function Section({ n, title, desc, done, action, delay, children }: { n: number; title: string; desc: string; done: boolean; action?: ReactNode; delay: number; children: ReactNode }) {
  return (
    <section className="cc-in px-4 py-3.5" style={{ animationDelay: `${delay}ms` }}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gradient-to-b from-indigo-500 to-indigo-600 text-[12px] font-semibold text-white shadow-[0_4px_10px_-3px_rgba(79,70,229,0.7)]">{n}</span>
          <div className="min-w-0">
            <h2 className="flex items-center gap-1.5 text-[15px] font-medium leading-6 tracking-tight">{title}{done && <CheckCircle2 key="d" className="cc-check h-3.5 w-3.5" style={{ color: "var(--ok)" }} aria-label="Ready" />}</h2>
            <p className="text-[12px] leading-snug font-light text-[var(--mute)]">{desc}</p>
          </div>
        </div>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Glyph({ hue, on, seed }: { hue: string; on: boolean; seed: string }) {
  const bars = useBars(seed, 6);
  return (
    <span aria-hidden="true" data-on={on} className="cc-glyph flex h-5 shrink-0 items-end gap-[2px]">
      {bars.map((h, i) => <span key={i} className="cc-eq w-[2.5px] rounded-full" style={{ height: `${35 + h * 65}%`, background: hue, ["--d" as string]: `${0.8 + (i % 4) * 0.18}s`, ["--dl" as string]: `${-i * 0.15}s` } as CSSProperties} />)}
    </span>
  );
}

function KV({ k, v, chip, copy, onCopy }: { k: string; v: string; chip?: boolean; copy?: boolean; onCopy?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 py-[7px] text-[12.5px]">
      <dt className="shrink-0 text-[var(--mute)]">{k}</dt>
      <dd className="flex min-w-0 items-center gap-1">
        <span key={v} className={`cc-flash min-w-0 truncate text-right font-medium ${chip ? "rounded-full px-2 py-0.5 font-mono text-[11px]" : "rounded px-1"}`} style={chip ? { background: soft("--accent", 12), color: "var(--accent)" } : undefined}>{v}</span>
        {copy && <button type="button" onClick={onCopy} aria-label={`Copy ${k}`} className={`grid h-5 w-5 shrink-0 place-items-center rounded text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}><Copy className="h-3 w-3" /></button>}
      </dd>
    </div>
  );
}

function Param({ text, sub, off }: { text: string; sub?: string; off?: boolean }) {
  return (
    <li className="flex items-start gap-1.5 text-[12px] leading-snug">
      <CheckCircle2 className="mt-px h-3.5 w-3.5 shrink-0" style={{ color: off ? "var(--mute)" : "var(--ok)" }} />
      <span key={text} className="cc-flash min-w-0 rounded px-0.5">{text}{sub && <span className="block text-[10.5px] text-[var(--mute)]">{sub}</span>}</span>
    </li>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-[#12111F]/45 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()} className="cc cc-modal w-full max-w-[480px] rounded-2xl border border-[var(--line)] !bg-[var(--paper)] p-5 shadow-[0_40px_80px_-30px_rgba(20,18,43,0.6)]">
        {children}
      </div>
    </div>
  );
}

/* ───────── Page ───────── */
export default function CreateCompositionPage() {
  const router = useRouter();
  const { toast: showToast } = useToast();
  const { data: apiStyles } = useMusicStyles();
  const { data: apiTracks } = useMusicTracks();
  const { data: apiProfiles } = useCompositionProfiles();
  const createJob = useCreateCompositionJob();
  
  const [artifactId, setArtifactId] = useState("");
  const [product, setProduct] = useState("NAME_TUNE");
  const [voice, setVoice] = useState("AI Generated");
  const [lang, setLang] = useState("EN – English");
  const [styleId, setStyleId] = useState("");
  const [trackCode, setTrackCode] = useState("");
  const [profileId, setProfileId] = useState("");
  const [showProfile, setShowProfile] = useState(false);
  const [useDefaults, setUseDefaults] = useState(true);
  const [custom, setCustom] = useState<Settings>(BASE);
  const [idemKey, setIdemKey] = useState("");
  const [browse, setBrowse] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState<string | null>(null);
  const [toast, setToast] = useState("");

  // Set initial values when data loads
  useEffect(() => {
    if (apiStyles && apiStyles.length > 0 && !styleId) {
      setStyleId(apiStyles[0].code);
    }
  }, [apiStyles, styleId]);

  useEffect(() => {
    if (apiProfiles && apiProfiles.length > 0 && !profileId) {
      setProfileId(apiProfiles[0].code);
    }
  }, [apiProfiles, profileId]);

  useEffect(() => {
    if (!idemKey) {
      setIdemKey(`${product.toLowerCase().replace(/_/g, "")}-composition-${Date.now()}`);
    }
  }, [product, idemKey]);

  const say = (m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? "" : t)), 2400); };
  const copy = async (text: string, msg: string) => { try { await navigator.clipboard.writeText(text); say(msg); } catch { say("Couldn't copy"); } };

  // Map API data to UI shape
  const styles = apiStyles?.map((s) => ({
    id: s.code,
    name: s.name,
    desc: s.description,
    hue: "#6366F1", // Default hue - could be derived from code if needed
  })) || [];

  const tracks = apiTracks?.content?.filter((t) => t?.style?.code === styleId).map((t) => ({
    code: t.code,
    title: t.title,
    style: t.style.code,
    bpm: t.bpm,
    key: t.musicalKey,
    prepared: t.preparedAsset?.durationMs ? t.preparedAsset.durationMs / 1000 : 0,
    audioUrl: t.preparedAsset?.mediaUrl || t.originalAsset?.mediaUrl || null,
    loopable: t.loopable,
    commercial: t.licence?.commercialUseAllowed || false,
    licensed: t.licence?.verified || false,
  })) || [];

  const profiles = apiProfiles?.map((p) => ({
    id: p.code,
    version: p.profileRevision,
    s: {
      ...BASE,
      target: p.settings.targetDurationMs,
      max: p.settings.maximumDurationMs,
      intro: p.settings.introDurationMs,
      fadeOut: p.settings.fadeOutMs,
      ratio: p.settings.duckingRatio,
      musicGain: p.settings.musicGainDb,
      speechGain: p.settings.speechGainDb,
      loudness: p.settings.targetLoudnessLufs,
      format: p.settings.outputFormat.toUpperCase(),
      bitrate: String(p.settings.outputBitrateKbps),
      sampleRate: String(p.settings.outputSampleRate),
      channels: p.settings.outputChannels === 2 ? "2 (Stereo)" : "1 (Mono)",
    },
  })) || [];

  // Placeholder artifact - user must enter manually
  const artifact: Artifact = artifactId ? {
    id: artifactId,
    file: `${artifactId}.mp3`,
    customer: "Unknown",
    seconds: 0,
    size: "Unknown",
    format: "MP3",
    voice: "Unknown",
  } : ARTIFACTS_PLACEHOLDER[0];

  const style = styles.find((s) => s.id === styleId) || styles[0];
  const track = tracks.find((t) => t.code === trackCode);
  const profile = profiles.find((p) => p.id === profileId) || profiles[0];
  const eff = useDefaults ? (profile?.s || BASE) : custom;
  const upd = <K extends keyof Settings>(k: K, v: Settings[K]) => setCustom((c) => ({ ...c, [k]: v }));
  const lock = useDefaults;

  const speechMs = Math.round(artifact.seconds * 1000);
  const issues: string[] = [];
  if (eff.target > eff.max) issues.push("Target can't be longer than the maximum.");
  if (eff.target < eff.intro + speechMs) issues.push(`Target is shorter than intro plus speech (${(eff.intro + speechMs).toLocaleString()} ms).`);

  const done = [!!artifactId, !!product, !!track, !!profileId, issues.length === 0, idemKey.trim().length > 0];
  const canSubmit = done.every(Boolean) && !submitting && !createJob.isPending;

  const pickStyle = (id: string) => { setStyleId(id); setTrackCode(""); };
  const toggleDefaults = (v: boolean) => { if (!v) setCustom(profile?.s || BASE); setUseDefaults(v); };
  const generateKey = () => { setIdemKey(`${product.toLowerCase().replace(/_/g, "")}-composition-${Math.random().toString(36).slice(2, 7)}`); say("New key generated"); };
  
  const submit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const result = await createJob.mutateAsync({
        conversationId: "", // Need to get from artifact or user input
        sourceAudioArtifactId: artifactId,
        styleSelection: styleId,
        profileCode: profileId || null,
        previousCompositionJobId: null,
        generationReason: "INITIAL_GENERATION",
        idempotencyKey: idemKey,
      });
      setCreated(result.id);
      say("Composition job created successfully");
    } catch (error) {
      showToast({ variant: "error", title: "Failed to create job", description: error instanceof Error ? error.message : "Unknown error" });
    } finally {
      setSubmitting(false);
    }
  };
  
  const formatLine = `${eff.format} (${eff.bitrate} kbps, ${hz(eff.sampleRate)}, ${eff.channels.startsWith("1") ? "Mono" : "Stereo"})`;
  const opt = (xs: string[]): Opt[] => xs.map((x) => ({ value: x, label: x }));
  const group = "rounded-xl border border-[var(--line)] p-3";
  const gTitle = "mb-2 text-[12.5px] font-semibold";

  return (
    <div className="cc relative min-h-full px-4 py-4 xl:px-5">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="mx-auto max-w-[1400px]">
        {/* Header */}
        <header className="cc-in flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-[0_10px_20px_-8px_rgba(79,70,229,0.8)]"><Music2 className="h-5 w-5" /></span>
          <div className="min-w-0">
            <h1 className="text-[21px] font-medium leading-tight tracking-tight">Create Audio Composition</h1>
            <p className="text-[13px] font-light text-[var(--mute)]">Compose a final audio by mixing generated speech with a music instrumental using a composition profile.</p>
          </div>
        </header>

        <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_316px]">
          {/* Form panel */}
          <div className="min-w-0 divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-[0_1px_2px_rgba(30,27,75,0.04)]">
            <Section n={1} delay={40} done={done[0]} title="Source Speech Artifact" desc="Select the generated speech (source audio) to be composed with music.">
              <div className="flex gap-2">
                <div className="min-w-0 flex-1"><input type="text" value={artifactId} onChange={(e) => setArtifactId(e.target.value)} placeholder="Enter artifact ID (UUID)" className={`${fieldBase} h-9 px-3 font-mono ${focus}`} /></div>
                <button type="button" onClick={() => setBrowse(true)} className={ghostBtn}><FolderOpen className="h-3.5 w-3.5" /><span className="hidden sm:inline">Browse Artifacts</span></button>
              </div>
              <div className="mt-2.5 grid gap-2.5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                <Player seed={artifact.id} seconds={artifact.seconds} name={artifact.file} onDownload={() => say("Download started")} />
                <dl className="grid h-[52px] grid-cols-3 divide-x divide-[var(--line)] rounded-lg ring-1 ring-inset ring-[var(--line)]">
                  {([[Timer, "Duration", `${artifact.seconds.toFixed(3)} s`], [HardDrive, "Size", artifact.size], [FileAudio, "Format", artifact.format]] as [LucideIcon, string, string][]).map(([I, k, v]) => (
                    <div key={k} className="flex min-w-0 items-center justify-center gap-2 px-2"><I className="hidden h-4 w-4 shrink-0 text-[var(--mute)] lg:block" /><div className="min-w-0"><dt className="text-[10.5px] leading-tight text-[var(--mute)]">{k}</dt><dd key={v} className="cc-flash truncate rounded text-[12.5px] font-normal leading-tight tabular-nums">{v}</dd></div></div>
                  ))}
                </dl>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
                <Field label="Product Code" required><Select label="Product code" value={product} onChange={setProduct} options={opt(["NAME_TUNE", "SMART_BIZ", "BDAY_HYPE"])} /></Field>
                <Field label="Voice"><Select label="Voice" value={voice} onChange={setVoice} icon={Sparkles} options={opt(["AI Generated", "Bae", "Ayo", "Kemi", "Tola"])} /></Field>
                <Field label="Language"><Select label="Language" value={lang} onChange={setLang} icon={Globe} options={opt(["EN – English", "EN-GB – English (UK)", "EN-NG – English (Nigeria)"])} /></Field>
              </div>
            </Section>

            <Section n={2} delay={100} done={done[1]} title="Music Style & Instrumental" desc="Choose a music style and an instrumental track from the catalogue.">
              <div role="radiogroup" aria-label="Music style" className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(128px,1fr))]">
                {STYLES.map((s) => {
                  const on = s.id === styleId;
                  return (
                    <button key={s.id} type="button" role="radio" aria-checked={on} onClick={() => pickStyle(s.id)} className={`relative rounded-xl border p-2.5 text-left transition duration-300 hover:-translate-y-px ${focus} ${on ? "" : "border-[var(--line)] hover:border-[var(--mute)]/40"}`} style={on ? { borderColor: s.hue, background: `color-mix(in srgb, ${s.hue} 8%, var(--paper))`, boxShadow: `0 10px 22px -16px ${s.hue}` } : undefined}>
                      {on && <span className="cc-check absolute right-2 top-2 grid h-4 w-4 place-items-center rounded-full text-white" style={{ background: s.hue }}><Check className="h-2.5 w-2.5" strokeWidth={3} /></span>}
                      <span className="flex items-center gap-2"><Glyph hue={s.hue} on={on} seed={s.id} /><span className="text-[13px] font-semibold">{s.name}</span></span>
                      <span className="mt-1.5 block text-[11.5px] leading-snug text-[var(--mute)]">{s.desc}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 grid items-end gap-2.5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
                <Field label="Instrumental Track" required><Select label="Instrumental track" value={trackCode} onChange={setTrackCode} options={tracks.map((t) => ({ value: t.code, label: `${t.code} — ${t.title}` }))} /></Field>
                {track && <Player seed={track.code} seconds={track.prepared || 60} name={track.title} audioUrl={track.audioUrl} onDownload={() => say("Download started")} />}
              </div>
              {track && (
                <ul key={track.code} className="cc-in mt-2.5 flex flex-wrap gap-1.5" style={{ animationDuration: ".35s" }}>
                  {([[Music2, `BPM: ${track.bpm}`, null], [Music2, `Key: ${track.key}`, null], [Timer, `Prepared: ${track.prepared.toFixed(3)} s`, null], [Repeat, track.loopable ? "Loopable" : "Not loopable", track.loopable], [BadgeCheck, track.commercial ? "Commercial Use Allowed" : "No commercial use", track.commercial], [ShieldCheck, track.licensed ? "Licence Verified" : "Licence not verified", track.licensed]] as [LucideIcon, string, boolean | null][]).map(([I, t, ok]) => (
                    <li key={t} className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11.5px] font-medium" style={ok === null ? { background: "var(--soft)", color: "var(--mute)", boxShadow: "inset 0 0 0 1px var(--line)" } : { background: soft(ok ? "--ok" : "--warn", 13), color: ok ? "var(--ok)" : "var(--warn)" }}><I className="h-3 w-3" />{t}</li>
                  ))}
                </ul>
              )}
            </Section>

            <Section n={3} delay={160} done={done[2]} title="Composition Profile" desc="Use a saved profile for consistent audio production settings.">
              <div className="flex gap-2">
                <div className="min-w-0 flex-1"><Select label="Composition profile" mono value={profileId} onChange={setProfileId} options={profiles.map((p) => ({ value: p.id, label: `${p.id} (v${p.version})` }))} /></div>
                <button type="button" onClick={() => setShowProfile((v) => !v)} aria-expanded={showProfile} className={ghostBtn}><Layers className="h-3.5 w-3.5" />{showProfile ? "Hide Profile" : "View Profile"}</button>
              </div>
              <div className={`grid transition-[grid-template-rows] duration-500 ease-out ${showProfile ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                <div className="overflow-hidden"><dl className="mt-2.5 grid grid-cols-2 gap-x-4 rounded-lg bg-[var(--soft)] px-3 py-2 text-[12px] ring-1 ring-inset ring-[var(--line)] sm:grid-cols-4">
                  {([["Ducking", profile?.s?.duck ? `${profile?.s?.ratio.toFixed(2)} : 1` : "Off"], ["Intro", sec(profile?.s?.intro)], ["Fade out", sec(profile?.s?.fadeOut)], ["Target", sec(profile?.s?.target)], ["Music gain", `${profile?.s?.musicGain.toFixed(2)} dB`], ["Speech gain", `${profile?.s?.speechGain.toFixed(2)} dB`], ["Loudness", `${profile?.s?.loudness.toFixed(2)} LUFS`], ["True peak", `${profile?.s?.truePeak.toFixed(2)} dBTP`]] as [string, string][]).map(([k, v]) => <div key={k} className="py-1"><dt className="text-[var(--mute)]">{k}</dt><dd className="font-medium tabular-nums">{v}</dd></div>)}
                </dl></div>
              </div>
            </Section>

            <Section n={4} delay={220} done={done[3]} title="Composition Settings" desc="Adjust composition parameters. These may override profile defaults."
              action={<label className="flex shrink-0 items-center gap-2 text-[12px]"><span className="text-[var(--mute)]">Use Profile Defaults</span><Switch checked={useDefaults} onChange={toggleDefaults} label="Use profile defaults" /></label>}>
              <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                <fieldset className={group}><legend className="sr-only">Ducking</legend>
                  <h3 className={gTitle}>Ducking <span className="font-normal text-[var(--mute)]">(music vs speech)</span></h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[12px]"><Switch sm checked={eff.duck} onChange={(v) => !lock && upd("duck", v)} label="Enable ducking" />Enable Ducking</div>
                    <NumField label="Threshold" hint="Speech level above which music is lowered" value={eff.threshold} onChange={(v) => upd("threshold", v)} step={0.01} max={1} decimals={5} disabled={lock || !eff.duck} />
                    <NumField label="Ratio" hint="How strongly music is lowered while speech plays" value={eff.ratio} onChange={(v) => upd("ratio", v)} step={0.5} min={1} max={20} decimals={2} disabled={lock || !eff.duck} />
                    <NumField label="Attack (ms)" hint="How quickly music ducks" value={eff.attack} onChange={(v) => upd("attack", v)} step={5} disabled={lock || !eff.duck} />
                    <NumField label="Release (ms)" hint="How quickly music returns" value={eff.release} onChange={(v) => upd("release", v)} step={10} disabled={lock || !eff.duck} />
                  </div>
                </fieldset>
                <fieldset className={group}><legend className="sr-only">Timing</legend>
                  <h3 className={gTitle}>Timing</h3>
                  <div className="space-y-2">
                    <NumField label="Intro (ms)" hint="Music-only lead-in before speech starts" value={eff.intro} onChange={(v) => upd("intro", v)} step={100} disabled={lock} />
                    <NumField label="Fade In (ms)" hint="Music fade-in length" value={eff.fadeIn} onChange={(v) => upd("fadeIn", v)} step={100} disabled={lock} />
                    <NumField label="Fade Out (ms)" hint="Music fade-out length" value={eff.fadeOut} onChange={(v) => upd("fadeOut", v)} step={100} disabled={lock} />
                    <NumField label="Outro (ms)" hint="Music-only tail after speech ends" value={eff.outro} onChange={(v) => upd("outro", v)} step={100} disabled={lock} />
                  </div>
                </fieldset>
                <fieldset className={group}><legend className="sr-only">Output</legend>
                  <h3 className={gTitle}>Output</h3>
                  <div className="space-y-2">
                    {([["Format", "format", ["MP3", "WAV", "AAC"]], ["Bitrate (kbps)", "bitrate", ["64", "128", "192", "256", "320"]], ["Sample Rate (Hz)", "sampleRate", ["22050", "44100", "48000"]], ["Channels", "channels", ["1 (Mono)", "2 (Stereo)"]]] as [string, keyof Settings, string[]][]).map(([l, k, xs]) => (
                      <div key={k} className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1"><span className="text-[12px]">{l}</span><div className="w-[96px] shrink-0"><Select xs disabled={lock} label={l} value={String(eff[k])} onChange={(v) => upd(k, v as never)} options={opt(xs)} /></div></div>
                    ))}
                  </div>
                </fieldset>
                <fieldset className={`${group} flex flex-col`}><legend className="sr-only">Duration</legend>
                  <h3 className={gTitle}>Duration</h3>
                  <div className="space-y-2">
                    <NumField label="Target (ms)" hint="Final length of the composition" value={eff.target} onChange={(v) => upd("target", v)} step={500} disabled={lock} />
                    <NumField label="Maximum (ms)" hint="Longest allowed composition" value={eff.max} onChange={(v) => upd("max", v)} step={500} disabled={lock} />
                  </div>
                  <div className="mt-auto pt-2.5">
                    <div className="rounded-lg p-2.5 text-[11px] leading-relaxed" style={issues.length ? { background: soft("--warn", 12), color: "var(--warn)" } : { background: soft("--run", 10) }}>
                      <p className="flex items-start gap-1.5">{issues.length ? <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> : <Info className="mt-0.5 h-3 w-3 shrink-0" style={{ color: "var(--run)" }} />}<span><span key={speechMs} className="cc-flash block rounded">Speech duration: {speechMs.toLocaleString()} ms</span><span key={eff.target} className="cc-flash block rounded">Composition duration: {eff.target.toLocaleString()} ms</span>{issues.map((m) => <span key={m} className="mt-1 block font-medium">{m}</span>)}</span></p>
                    </div>
                  </div>
                </fieldset>
              </div>
            </Section>

            <Section n={5} delay={280} done={done[4]} title="Idempotency Key" desc="Provide a unique key to prevent duplicate submissions (optional).">
              <div className="flex gap-2">
                <div className="relative min-w-0 flex-1">
                  <input value={idemKey} onChange={(e) => setIdemKey(e.target.value)} aria-label="Idempotency key" placeholder="e.g. nametune-composition-001" className={`${fieldBase} h-9 pl-3 pr-9 font-mono text-[12.5px] ${focus}`} />
                  <button type="button" onClick={() => idemKey && copy(idemKey, "Key copied")} aria-label="Copy key" className={`absolute right-1 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}><Copy className="h-3.5 w-3.5" /></button>
                </div>
                <button type="button" onClick={generateKey} className={`${ghostBtn} group`}><RefreshCw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:rotate-180" /><span className="hidden sm:inline">Generate Key</span></button>
              </div>
            </Section>
          </div>

          {/* Summary: stays in view while the form scrolls */}
          <aside className="cc-in xl:sticky xl:top-4" style={{ animationDelay: "160ms" }} aria-label="Composition summary">
            <div className="flex flex-col rounded-2xl xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto border border-[var(--line)] bg-[var(--paper)] p-4 shadow-[0_1px_2px_rgba(30,27,75,0.04)]">
              <h2 className="flex items-center gap-2 text-[15px] font-medium tracking-tight"><AudioLines className="h-4 w-4 text-[var(--accent)]" />Composition Summary</h2>
              <dl className="mt-2 divide-y divide-[var(--line)]/70">
                <KV k="Product" v={product} chip />
                <KV k="Source Artifact ID" v={`${artifact.id.slice(0, 13)}…`} copy onCopy={() => copy(artifact.id, "Artifact ID copied")} />
                <KV k="Source File" v={`${artifact.file.slice(0, 16)}…`} />
                <KV k="Speech Duration" v={`${artifact.seconds.toFixed(3)} s`} />
                <KV k="Music Track" v={track?.code ?? "Not selected"} />
                <KV k="Track Title" v={track?.title ?? "—"} />
                <KV k="Style" v={style?.id} />
                <KV k="BPM / Key" v={track ? `${track?.bpm} / ${track?.key}` : "—"} />
                <KV k="Profile" v={`${profile?.id} (v${profile?.version})`} />
                <KV k="Generation Reason" v="CUSTOMER_REGENERATION" chip />
                <KV k="Output Format" v={formatLine} />
                <KV k="Composition Duration" v={sec(eff.target)} />
              </dl>

              <div className="mt-3 rounded-xl bg-[var(--soft)] p-3 ring-1 ring-inset ring-[var(--line)]">
                <h3 className="flex items-center gap-1.5 text-[12.5px] font-medium"><Settings2 className="h-3.5 w-3.5 text-[var(--mute)]" />Key Parameters</h3>
                <div className="mt-2.5 grid grid-cols-2 divide-x divide-[var(--line)]">
                  <ul className="space-y-2 pr-3">
                    <Param off={!eff.duck} text={`Ducking: ${eff.duck ? "Enabled" : "Off"}`} sub={eff.duck ? `threshold ${eff.threshold.toFixed(5)}, ratio ${eff.ratio.toFixed(2)}` : undefined} />
                    <Param text={`Intro: ${sec(eff.intro)}`} /><Param text={`Fade In: ${sec(eff.fadeIn)}`} /><Param text={`Fade Out: ${sec(eff.fadeOut)}`} /><Param text={`Outro: ${sec(eff.outro)}`} />
                  </ul>
                  <ul className="space-y-2 pl-3">
                    <Param text={`Target: ${sec(eff.target)}`} /><Param text={`Maximum: ${sec(eff.max)}`} /><Param text={`Music Gain: ${eff.musicGain.toFixed(2)} dB`} /><Param text={`Speech Gain: ${eff.speechGain.toFixed(2)} dB`} /><Param text={`Loudness: ${eff.loudness.toFixed(2)} LUFS`} /><Param text={`True Peak: ${eff.truePeak.toFixed(2)} dBTP`} />
                  </ul>
                </div>
              </div>

              <div className="mt-auto space-y-2 pt-4">
                {!canSubmit && !submitting && <p className="text-center text-[11.5px] text-[var(--mute)]">{issues[0] ?? "Complete steps 1 to 4 to continue."}</p>}
                <button type="button" onClick={submit} disabled={!canSubmit} className={`${primaryBtn} group`}>
                  {submitting ? <><Loader2 className="h-4 w-4 animate-spin" />Creating…</> : <><Play className="h-3.5 w-3.5 transition-transform group-hover:scale-110" />Create Composition</>}
                </button>
                <Link href={ROUTES.jobs} className={`inline-flex h-10 w-full items-center justify-center rounded-lg border border-[var(--line)] text-[13px] font-medium transition hover:bg-[var(--soft)] ${focus}`}>Cancel</Link>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Browse artifacts */}
      {browse && (
        <Modal title="Browse artifacts" onClose={() => setBrowse(false)}>
          <div className="flex items-start justify-between gap-4"><div><h2 className="text-[16px] font-semibold">Browse Artifacts</h2><p className="mt-0.5 text-[12px] text-[var(--mute)]">Pick the speech you want to compose with music.</p></div><button type="button" onClick={() => setBrowse(false)} aria-label="Close" className={`grid h-8 w-8 place-items-center rounded-full text-[var(--mute)] hover:bg-[var(--soft)] ${focus}`}><X className="h-4 w-4" /></button></div>
          <div className="mt-4 rounded-lg border border-[var(--line)] bg-[var(--soft)] p-4 text-center">
            <p className="text-[12.5px] text-[var(--mute)]">Artifact browsing not available via API.</p>
            <p className="mt-1 text-[11.5px] text-[var(--mute)]">Please enter the artifact ID manually in the form.</p>
          </div>
        </Modal>
      )}

      {/* Success */}
      {created && (
        <Modal title="Composition queued" onClose={() => setCreated(null)}>
          <div className="text-center">
            <span className="cc-check mx-auto grid h-12 w-12 place-items-center rounded-full text-white shadow-[0_12px_24px_-10px_rgba(16,185,129,0.7)]" style={{ background: "var(--ok)" }}><Check className="h-6 w-6" strokeWidth={3} /></span>
            <h2 className="mt-4 text-[18px] font-semibold">Composition queued</h2>
            <p className="mx-auto mt-1.5 max-w-[38ch] text-[12.5px] leading-relaxed text-[var(--mute)]">Your speech and {track?.title ?? "music"} are being mixed. You can follow progress in the jobs list.</p>
            <p className="mt-2 truncate font-mono text-[11px] text-[var(--mute)]">Job {created}</p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <Link href={ROUTES.jobs} className={primaryBtn}>View Composition Jobs</Link>
              <button type="button" onClick={() => { setCreated(null); generateKey(); }} className={`inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--line)] text-[13px] font-medium transition hover:bg-[var(--soft)] ${focus}`}><Plus className="h-3.5 w-3.5" />Create Another</button>
            </div>
          </div>
        </Modal>
      )}

      {toast && (
        <div role="status" className="cc-toast fixed left-1/2 top-4 z-[80] flex items-center gap-2 rounded-full bg-[#14122B] py-2 pl-3.5 pr-4 text-[12.5px] font-medium text-white shadow-2xl ring-1 ring-white/10">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />{toast}
        </div>
      )}
      {createJob.isError && (
        <div role="alert" className="cc-toast fixed left-1/2 top-4 z-[80] flex items-center gap-2 rounded-full bg-rose-600 py-2 pl-3.5 pr-4 text-[12.5px] font-medium text-white shadow-2xl ring-1 ring-white/10">
          <AlertTriangle className="h-4 w-4" />Failed to create composition job
        </div>
      )}
    </div>
  );
}