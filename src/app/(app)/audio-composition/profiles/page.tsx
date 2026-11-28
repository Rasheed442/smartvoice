"use client";

/*
  Composition Profiles: same compact Studio language as the other composition pages.
  · Top tabs: Profiles, Style Settings, Profile Versions
  · Profiles: four summary cards, searchable list, and a sticky detail panel for the selected profile
  · Detail panel: Profile Settings / Eligible Tracks / Versions, read-only when a profile is in use,
    "Create New Version" to change an in-use profile, "Edit Profile" for unused ones
  · "Create Profile" opens a dialog and adds the profile to the list
  · Wide column layout from 2xl; below that each row folds into a compact card, so nothing scrolls sideways
  · Indigo / violet + slate palette, light and dark (`.dark`) via CSS variables
*/

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity, AlertCircle, AlertTriangle, AudioLines, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight,
  FileAudio, Gauge, GitBranch, Headphones, Info, Layers, ListChecks, Lock, MoreHorizontal, Music2, Pencil, Play,
  Plus, Radio, RefreshCw, Search, Settings2, Signal, Timer, TrendingDown, Volume2, X, type LucideIcon,
} from "lucide-react";

/* ───────── Sample data (replace with API hooks) ───────── */
type Licensing = "Licensed" | "Licence Pending" | "Not Licensed";
interface PSettings { bpm: number; key: string; target: number; intro: number; fadeOut: number; ducking: number; speechGain: number; musicGain: number; loudness: number; format: string; sampleRate: number; channels: string; bitrate: number }
interface Version { v: number; created: string; note: string }
interface Profile { id: string; name: string; code: string; product: string; revision: number; active: boolean; style: string; tracks: string[]; licensing: Licensing; jobs: number; s: PSettings; versions: Version[] }

const BASE: PSettings = { bpm: 105, key: "C Major", target: 15, intro: 1.5, fadeOut: 2, ducking: 6, speechGain: 0, musicGain: -12, loudness: -16, format: "MP3", sampleRate: 44.1, channels: "2 (Stereo)", bitrate: 128 };
const INITIAL: Profile[] = [
  { id: "p1", name: "NameTune", code: "NAMETUNE_DEFAULT", product: "NAME_TUNE", revision: 1, active: true, style: "AFROBEATS", tracks: ["AFROBEATS_001", "AFROBEATS_002"], licensing: "Licensed", jobs: 3, s: BASE, versions: [{ v: 1, created: "2026-11-20 10:12", note: "Initial release" }] },
  { id: "p2", name: "SmartBiz", code: "SMARTBIZ_DEFAULT", product: "SMART_BIZ", revision: 1, active: true, style: "AFROBEATS", tracks: ["AFROBEATS_002"], licensing: "Licence Pending", jobs: 0, s: { ...BASE, bpm: 110, key: "C Minor", intro: 2, ducking: 5 }, versions: [{ v: 1, created: "2026-11-21 14:40", note: "Initial release" }] },
  { id: "p3", name: "BdayHype", code: "BDAYHYPE_DEFAULT", product: "BDAY_HYPE", revision: 1, active: true, style: "AFROBEATS", tracks: ["AFROBEATS_003"], licensing: "Not Licensed", jobs: 0, s: { ...BASE, bpm: 120, key: "A Minor", intro: 1, ducking: 4, fadeOut: 1.5, target: 12, musicGain: -10 }, versions: [{ v: 1, created: "2026-11-22 09:05", note: "Initial release" }] },
];

const TRACKS: Record<string, { title: string; style: string; bpm: number; key: string }> = {
  AFROBEATS_001: { title: "Afrobeats Instrumental 001", style: "AFROBEATS", bpm: 110, key: "C Minor" },
  AFROBEATS_002: { title: "Afrobeats Instrumental 002", style: "AFROBEATS", bpm: 105, key: "C Major" },
  AFROBEATS_003: { title: "kulakovka afrobeat 277584", style: "AFROBEATS", bpm: 120, key: "A Minor" },
  AMAPIANO_001: { title: "Amapiano Groove 001", style: "AMAPIANO", bpm: 112, key: "F Major" },
  HIGHLIFE_001: { title: "Highlife Sunrise 001", style: "HIGHLIFE", bpm: 98, key: "D Major" },
};
const STYLES = [
  { id: "AFROBEATS", name: "Afrobeats", desc: "Vibrant, rhythmic African energy", hue: "#6366F1", bpm: "100–125", ducking: "4.0–6.0 : 1", intro: "1.0–2.0 s" },
  { id: "AMAPIANO", name: "Amapiano", desc: "Deep, percussive house groove", hue: "#A855F7", bpm: "108–118", ducking: "5.0–6.0 : 1", intro: "1.5–2.5 s" },
  { id: "HIGHLIFE", name: "Highlife", desc: "Melodic West African vibes", hue: "#14B8A6", bpm: "92–104", ducking: "4.0–5.0 : 1", intro: "1.0–2.0 s" },
];

const LIC: Record<Licensing, { v: string; icon: LucideIcon }> = {
  Licensed: { v: "--ok", icon: CheckCircle2 },
  "Licence Pending": { v: "--warn", icon: AlertTriangle },
  "Not Licensed": { v: "--bad", icon: AlertCircle },
};

/* ───────── Tokens ───────── */
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50";
const soft = (v: string, pct = 12) => `color-mix(in srgb, var(${v}) ${pct}%, transparent)`;
const card = "rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-[0_1px_2px_rgba(30,27,75,0.04)]";
const fieldBase = "w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[12.5px] transition placeholder:text-[var(--mute)] hover:border-[var(--mute)]/40 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10 disabled:cursor-not-allowed disabled:bg-[var(--soft)]";
const outlineBtn = `inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3.5 text-[12.5px] font-medium transition hover:border-[var(--accent)]/50 hover:text-[var(--accent)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-[var(--line)] disabled:hover:text-[var(--ink)] ${focus}`;
const primaryBtn = `inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-600 px-4 text-[12.5px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.8)] transition duration-300 hover:-translate-y-px hover:shadow-[0_12px_22px_-8px_rgba(79,70,229,0.9)] active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 ${focus}`;
const WIDE = "2xl:grid-cols-[20px_minmax(0,1.5fr)_minmax(0,.8fr)_minmax(0,1.2fr)_40px_64px_42px_54px_52px_44px_108px]";

const CSS = `
.cp{--bg:#F7F6FC;--paper:#FFFFFF;--soft:#F4F3FB;--ink:#12111F;--mute:#64748B;--line:#E4E2F0;--accent:#4F46E5;
 --ok:#10B981;--run:#0EA5E9;--bad:#F43F5E;--warn:#D97706;--off:#94A3B8;
 background:var(--bg);color:var(--ink);font-feature-settings:"tnum" 1}
.dark .cp{--bg:#070B17;--paper:#0B1020;--soft:#11162A;--ink:#F1F5F9;--mute:#94A3B8;--line:#1C2236;--accent:#818CF8;
 --ok:#34D399;--run:#38BDF8;--bad:#FB7185;--warn:#FBBF24;--off:#94A3B8}
@keyframes cp-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.cp-in{animation:cp-in .5s cubic-bezier(.22,1,.36,1) backwards}
@keyframes cp-pop{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}
.cp-pop{animation:cp-pop .16s ease both}
@keyframes cp-toast{from{opacity:0;transform:translate(-50%,-12px)}to{opacity:1;transform:translate(-50%,0)}}
.cp-toast{animation:cp-toast .35s cubic-bezier(.22,1,.36,1) both}
@keyframes cp-modal{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:none}}
.cp-modal{animation:cp-modal .3s cubic-bezier(.22,1,.36,1) both}
.cp-line{position:relative}
.cp-line::before{content:"";position:absolute;left:0;top:10px;bottom:10px;width:3px;border-radius:0 3px 3px 0;background:var(--accent);transform:scaleY(0);transition:transform .25s cubic-bezier(.22,1,.36,1)}
.cp-line:hover::before,.cp-line.is-on::before{transform:scaleY(1)}
.cp input[type=number]{-moz-appearance:textfield;appearance:textfield}
.cp input[type=number]::-webkit-inner-spin-button,.cp input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
@media (prefers-reduced-motion: reduce){.cp-in,.cp-pop,.cp-toast,.cp-modal{animation:none}}
`;

/* ───────── Helpers ───────── */
const s1 = (v: number) => `${v.toFixed(1)} s`;
const db = (v: number) => `${v.toFixed(1)} dB`;
const ratio = (v: number) => `${v.toFixed(1)} : 1`;
const initials = (n: string) => n.replace(/([a-z])([A-Z])/g, "$1 $2").split(/[\s_]+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "P";
const stamp = () => new Date().toISOString().slice(0, 16).replace("T", " ");

function useCountUp(target: number, duration = 700) {
  const [v, setV] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(target); prev.current = target; return; }
    const from = prev.current, start = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setV(Math.round(from + (target - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick); else prev.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

/* ───────── Small components ───────── */
function Dropdown({ label, value, options, onChange, className = "", sm }: { label: string; value: string; options: string[]; onChange: (v: string) => void; className?: string; sm?: boolean }) {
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
    <div ref={ref} className={`relative min-w-0 ${open ? "z-50" : ""} ${className}`}>
      <button type="button" aria-label={label} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={`${fieldBase} flex h-9 items-center justify-between gap-2 text-left ${sm ? "px-2.5" : "px-3"} ${open ? "border-[var(--accent)] ring-4 ring-[var(--accent)]/10" : ""} ${focus}`}>
        <span className="truncate">{value}</span><ChevronDown className={`h-3.5 w-3.5 shrink-0 text-[var(--mute)] transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className="cp-pop absolute left-0 top-full z-50 mt-1.5 max-h-60 w-full min-w-[150px] overflow-auto rounded-xl border border-[var(--line)] !bg-[var(--paper)] p-1 text-[var(--ink)] shadow-[0_20px_40px_-12px_rgba(20,18,43,0.35)]" style={{ backgroundColor: "var(--paper)" }}>
          {options.map((o) => (
            <li key={o} role="option" aria-selected={o === value}>
              <button type="button" onClick={() => { onChange(o); setOpen(false); }} className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors hover:bg-[var(--soft)] ${o === value ? "bg-[var(--soft)] font-medium text-[var(--accent)]" : ""}`}>{o}{o === value && <Check className="h-3.5 w-3.5" />}</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function LicPill({ l, compact }: { l: Licensing; compact?: boolean }) {
  const { v, icon: I } = LIC[l];
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-colors duration-500 ${compact ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-[11.5px]"}`} style={{ background: soft(v, 13), color: `var(${v})` }}><I className="h-3.5 w-3.5" />{l}</span>;
}

function VerChip({ p }: { p: Profile }) {
  return <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10.5px] font-medium" style={{ background: soft(p.active ? "--ok" : "--off", 14), color: p.active ? "var(--ok)" : "var(--mute)" }}>v{p.revision} ({p.active ? "Active" : "Archived"})</span>;
}

function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  return <span className="grid shrink-0 place-items-center rounded-lg font-semibold" style={{ width: size, height: size, background: soft("--accent", 12), color: "var(--accent)", fontSize: size > 36 ? 15 : 12 }}>{initials(name)}</span>;
}

function TrackChip({ code }: { code: string }) {
  return <span className="inline-block max-w-full truncate rounded-full bg-[var(--soft)] px-2 py-0.5 font-mono text-[10.5px] ring-1 ring-inset ring-[var(--line)]" title={TRACKS[code]?.title}>{code}</span>;
}

function StatCard({ icon: I, label, value, tone, delay }: { icon: LucideIcon; label: string; value: number; tone: string; delay: number }) {
  const n = useCountUp(value);
  return (
    <div className={`${card} cp-in group flex items-center gap-3.5 p-3.5 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-18px_rgba(79,70,229,0.45)]`} style={{ animationDelay: `${delay}ms` }}>
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform duration-300 group-hover:scale-105" style={{ background: soft(tone, 14), color: `var(${tone})` }}><I className="h-5 w-5" /></span>
      <div><p className="text-[12px] text-[var(--mute)]">{label}</p><p className="text-[24px] font-semibold leading-none tracking-tight tabular-nums">{n}</p></div>
    </div>
  );
}

function Cell({ icon: I, label, value, edit, onChange, step = 0.5, unit }: { icon: LucideIcon; label: string; value: string; edit?: number; onChange?: (v: number) => void; step?: number; unit?: string }) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <I className="mt-[3px] h-4 w-4 shrink-0 text-[var(--mute)]" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[10.5px] leading-tight text-[var(--mute)]">{label}</p>
        {onChange && edit !== undefined ? (
          <div className="relative mt-0.5"><input type="number" aria-label={label} value={edit} step={step} onChange={(e) => onChange(parseFloat(e.target.value) || 0)} className={`${fieldBase} h-7 pl-2 ${unit ? "pr-8" : "pr-2"} text-[12.5px] tabular-nums ${focus}`} />{unit && <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10.5px] text-[var(--mute)]">{unit}</span>}</div>
        ) : <p key={value} className="truncate text-[12.5px] font-semibold leading-snug">{value}</p>}
      </div>
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-[#12111F]/45 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()} className="cp cp-modal w-full max-w-[460px] rounded-2xl border border-[var(--line)] !bg-[var(--paper)] p-5 shadow-[0_40px_80px_-30px_rgba(20,18,43,0.6)]">{children}</div>
    </div>
  );
}

/* ───────── Page ───────── */
export default function CompositionProfilesPage() {
  const [profiles, setProfiles] = useState(INITIAL);
  const [tab, setTab] = useState<"profiles" | "styles" | "versions">("profiles");
  const [selId, setSelId] = useState("p1");
  const [dTab, setDTab] = useState<"settings" | "tracks" | "versions">("settings");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All Status");
  const [licensing, setLicensing] = useState("All Licensing");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [spin, setSpin] = useState(false);
  const [editing, setEditing] = useState<PSettings | null>(null);
  const [create, setCreate] = useState(false);
  const [form, setForm] = useState({ name: "", product: "", style: "AFROBEATS", track: "AFROBEATS_001" });
  const [toast, setToast] = useState("");

  const say = (m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? "" : t)), 2400); };
  const sel = profiles.find((p) => p.id === selId) ?? profiles[0];
  const select = (id: string) => { if (id !== selId) { setSelId(id); setEditing(null); setDTab("settings"); } };

  const stats = useMemo(() => ({
    active: profiles.filter((p) => p.active && p.licensing !== "Not Licensed").length,
    outstanding: profiles.filter((p) => p.licensing === "Licence Pending").length,
    styles: STYLES.length, total: profiles.length,
  }), [profiles]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles.filter((p) =>
      (status === "All Status" || (status === "Active") === p.active) &&
      (licensing === "All Licensing" || p.licensing === licensing) &&
      (!q || [p.name, p.code, p.product, p.style].some((v) => v.toLowerCase().includes(q))));
  }, [profiles, search, status, licensing]);
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const cur = Math.min(page, totalPages);
  const visible = rows.slice((cur - 1) * pageSize, cur * pageSize);

  const patch = (id: string, f: (p: Profile) => Profile) => setProfiles((ps) => ps.map((p) => (p.id === id ? f(p) : p)));
  const newVersion = () => {
    patch(sel.id, (p) => ({ ...p, revision: p.revision + 1, jobs: 0, versions: [{ v: p.revision + 1, created: stamp(), note: `Copied from v${p.revision}` }, ...p.versions] }));
    setDTab("settings"); say(`Version ${sel.revision + 1} created`);
  };
  const saveEdit = () => { if (!editing) return; patch(sel.id, (p) => ({ ...p, s: editing })); setEditing(null); say("Profile updated"); };
  const submitCreate = () => {
    const code = form.product.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
    if (!form.name.trim() || !code) return;
    const id = `p${Date.now()}`;
    const t = TRACKS[form.track];
    setProfiles((ps) => [...ps, { id, name: form.name.trim(), code: `${code.replace(/_/g, "")}_DEFAULT`, product: code, revision: 1, active: true, style: form.style, tracks: [form.track], licensing: "Licence Pending", jobs: 0, s: { ...BASE, bpm: t?.bpm ?? 110, key: t?.key ?? "C Minor" }, versions: [{ v: 1, created: stamp(), note: "Initial release" }] }]);
    setSelId(id); setEditing(null); setCreate(false); setForm({ name: "", product: "", style: "AFROBEATS", track: "AFROBEATS_001" }); say("Profile created");
  };
  const refresh = () => { setSpin(true); window.setTimeout(() => setSpin(false), 800); };

  const inUse = sel.jobs > 0;
  const es = editing;
  const setE = <K extends keyof PSettings>(k: K) => (v: PSettings[K]) => setEditing((x) => (x ? { ...x, [k]: v } : x));
  const S = es ?? sel.s;
  const trackOptions = Object.keys(TRACKS).filter((c) => TRACKS[c].style === form.style);

  return (
    <div className="cp relative min-h-full px-4 py-4 xl:px-5">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="mx-auto max-w-[1500px]">
        {/* Header */}
        <header className="cp-in flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-[0_10px_20px_-8px_rgba(79,70,229,0.8)]"><ListChecks className="h-5 w-5" /></span>
            <div className="min-w-0">
              <h1 className="text-[21px] font-semibold leading-tight tracking-tight">Composition Profiles</h1>
              <p className="text-[12.5px] text-[var(--mute)]">Manage product-specific composition settings, music styles and audio production parameters.</p>
            </div>
          </div>
          <button type="button" onClick={() => setCreate(true)} className={`${primaryBtn} group h-10 px-4`}><Plus className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />Create Profile</button>
        </header>

        {/* Top tabs */}
        <div role="tablist" aria-label="Sections" className="cp-in mt-4 flex flex-wrap gap-2" style={{ animationDelay: "40ms" }}>
          {([["profiles", "Profiles", ListChecks], ["styles", "Style Settings", Music2], ["versions", "Profile Versions", Layers]] as [typeof tab, string, LucideIcon][]).map(([id, l, I]) => {
            const on = tab === id;
            return <button key={id} role="tab" type="button" aria-selected={on} onClick={() => setTab(id)} className={`inline-flex h-9 items-center gap-2 rounded-lg border px-4 text-[12.5px] font-medium transition duration-300 ${focus} ${on ? "border-[var(--accent)]/50 text-[var(--accent)] shadow-[0_6px_16px_-10px_rgba(79,70,229,0.6)]" : "border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--mute)]/40"}`} style={on ? { background: soft("--accent", 9) } : undefined}><I className="h-4 w-4" />{l}</button>;
          })}
        </div>

        <div key={tab} className="cp-in mt-4" style={{ animationDuration: ".35s" }}>
          {tab === "profiles" && (
            <>
              <section aria-label="Summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={CheckCircle2} label="Active Profiles" value={stats.active} tone="--ok" delay={0} />
                <StatCard icon={AlertTriangle} label="Licensing Outstanding" value={stats.outstanding} tone="--warn" delay={50} />
                <StatCard icon={Music2} label="Music Styles" value={stats.styles} tone="--run" delay={100} />
                <StatCard icon={Layers} label="Total Profiles" value={stats.total} tone="--accent" delay={150} />
              </section>

              <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px] 2xl:grid-cols-[minmax(0,1fr)_420px]">
                {/* List */}
                <section className={`${card} min-w-0`} aria-label="Profiles">
                  <div className="flex flex-wrap items-center gap-2.5 border-b border-[var(--line)] p-3.5">
                    <label className="relative block min-w-[200px] flex-1"><span className="sr-only">Search profiles</span><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--mute)]" /><input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search profiles by product, code or style…" className={`${fieldBase} h-9 pl-9 pr-3 ${focus}`} /></label>
                    <Dropdown label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={["All Status", "Active", "Archived"]} className="w-[124px]" />
                    <Dropdown label="Licensing" value={licensing} onChange={(v) => { setLicensing(v); setPage(1); }} options={["All Licensing", "Licensed", "Licence Pending", "Not Licensed"]} className="w-[150px]" />
                    <button type="button" onClick={refresh} aria-label="Refresh profiles" className={`${outlineBtn} w-9 px-0`}><RefreshCw className={`h-4 w-4 ${spin ? "animate-spin text-[var(--accent)]" : ""}`} /></button>
                  </div>

                  <div className={`hidden items-center gap-x-2 border-b border-[var(--line)] bg-[var(--soft)]/60 px-4 py-2.5 text-[11.5px] font-semibold text-[var(--mute)] 2xl:grid ${WIDE}`}>
                    <span /><span>Product / Profile</span><span>Music Style</span><span>Eligible Instrumental Tracks</span><span>BPM</span><span>Key</span><span>Intro</span><span>Ducking</span><span>Fade-out</span><span>Format</span><span>Licensing</span>
                  </div>

                  {visible.length === 0 ? (
                    <div className="grid place-items-center px-6 py-14 text-center"><span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: soft("--accent", 12), color: "var(--accent)" }}><Search className="h-5 w-5" /></span><p className="mt-3 text-[14px] font-semibold">No profiles found</p><p className="mt-1 text-[12.5px] text-[var(--mute)]">Try a different search or filter.</p><button type="button" onClick={() => { setSearch(""); setStatus("All Status"); setLicensing("All Licensing"); }} className={`${outlineBtn} mt-3`}>Clear filters</button></div>
                  ) : (
                    <ul className="divide-y divide-[var(--line)]">
                      {visible.map((p, i) => {
                        const on = p.id === sel.id;
                        const name = <span className="flex min-w-0 items-center gap-2.5"><Avatar name={p.name} /><span className="min-w-0"><span className="block truncate text-[13px] font-semibold">{p.name}</span><span className="block truncate font-mono text-[10.5px] text-[var(--mute)]">{p.code}</span><VerChip p={p} /></span></span>;
                        const tracks = <span className="flex flex-wrap gap-1">{p.tracks.map((t) => <TrackChip key={t} code={t} />)}</span>;
                        const fmt = <span className="inline-block rounded-md bg-[var(--soft)] px-1.5 py-0.5 text-[10.5px] font-medium ring-1 ring-inset ring-[var(--line)]">{p.s.format}</span>;
                        return (
                          <li key={p.id} onClick={() => select(p.id)} className={`cp-line cp-in grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-4 py-3 transition-colors duration-200 ${WIDE} 2xl:items-center ${on ? "is-on" : "hover:bg-[var(--soft)]/70"}`} style={{ animationDelay: `${i * 45}ms`, background: on ? soft("--accent", 7) : undefined }}>
                            <button type="button" role="radio" aria-checked={on} aria-label={`Show ${p.name}`} onClick={(e) => { e.stopPropagation(); select(p.id); }} className={`mt-0.5 grid h-[18px] w-[18px] place-items-center rounded-[5px] border transition duration-200 ${focus} ${on ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--mute)]/50 bg-[var(--paper)] hover:border-[var(--accent)]"}`}>{on && <Check className="h-3 w-3" strokeWidth={3} />}</button>

                            {/* Compact (below 2xl) */}
                            <div className="min-w-0 space-y-1.5 2xl:hidden">
                              {name}
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px]"><span className="font-semibold">{p.style}</span>{tracks}</div>
                              <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] tabular-nums text-[var(--mute)]"><span>{p.s.bpm} BPM</span><span>{p.s.key}</span><span>Intro {s1(p.s.intro)}</span><span>Ducking {ratio(p.s.ducking)}</span><span>Fade-out {s1(p.s.fadeOut)}</span>{fmt}</div>
                            </div>
                            <div className="2xl:hidden"><LicPill l={p.licensing} compact /></div>

                            {/* Wide cells (2xl and up) */}
                            <div className="hidden min-w-0 2xl:block">{name}</div>
                            <p className="hidden truncate text-[11.5px] font-medium 2xl:block">{p.style}</p>
                            <div className="hidden min-w-0 2xl:block">{tracks}</div>
                            <p className="hidden text-[12px] tabular-nums 2xl:block">{p.s.bpm}</p>
                            <p className="hidden truncate text-[12px] 2xl:block">{p.s.key}</p>
                            <p className="hidden text-[12px] tabular-nums 2xl:block">{s1(p.s.intro)}</p>
                            <p className="hidden text-[12px] tabular-nums 2xl:block">{ratio(p.s.ducking)}</p>
                            <p className="hidden text-[12px] tabular-nums 2xl:block">{s1(p.s.fadeOut)}</p>
                            <div className="hidden 2xl:block">{fmt}</div>
                            <div className="hidden 2xl:block"><LicPill l={p.licensing} compact /></div>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-3 text-[12.5px] text-[var(--mute)]">
                    <p>Showing <b className="font-medium text-[var(--ink)]">{rows.length ? (cur - 1) * pageSize + 1 : 0}–{Math.min(cur * pageSize, rows.length)}</b> of <b className="font-medium text-[var(--ink)]">{rows.length}</b> profiles</p>
                    <div className="flex items-center gap-1.5">
                      <button type="button" aria-label="Previous page" disabled={cur <= 1} onClick={() => setPage(cur - 1)} className={`grid h-8 w-8 place-items-center rounded-lg border border-[var(--line)] bg-[var(--paper)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 ${focus}`}><ChevronLeft className="h-4 w-4" /></button>
                      {Array.from({ length: Math.min(5, totalPages) }, (_, k) => Math.max(1, Math.min(cur - 2, totalPages - 4)) + k).map((p) => <button key={p} type="button" aria-current={p === cur ? "page" : undefined} onClick={() => setPage(p)} className={`h-8 min-w-8 rounded-lg px-2 text-[12.5px] font-semibold tabular-nums transition ${focus} ${p === cur ? "bg-indigo-600 text-white shadow-[0_6px_14px_-6px_rgba(79,70,229,0.8)]" : "hover:bg-[var(--soft)]"}`}>{p}</button>)}
                      <button type="button" aria-label="Next page" disabled={cur >= totalPages} onClick={() => setPage(cur + 1)} className={`grid h-8 w-8 place-items-center rounded-lg border border-[var(--line)] bg-[var(--paper)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 ${focus}`}><ChevronRight className="h-4 w-4" /></button>
                      <Dropdown label="Rows per page" sm value={`${pageSize} / page`} options={["10 / page", "20 / page", "50 / page"]} onChange={(v) => { setPageSize(parseInt(v)); setPage(1); }} className="ml-2 w-[116px]" />
                    </div>
                  </footer>
                </section>

                {/* Detail panel */}
                <aside className={`${card} xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto`} aria-label="Profile details">
                  <div key={sel.id} className="cp-in p-4" style={{ animationDuration: ".4s" }}>
                    <div className="flex items-start gap-3">
                      <Avatar name={sel.name} size={44} />
                      <div className="min-w-0 flex-1"><h2 className="truncate text-[16px] font-semibold leading-tight">{sel.name}</h2><div className="mt-1 flex flex-wrap items-center gap-2"><span className="truncate font-mono text-[11px] text-[var(--mute)]">{sel.code}</span><VerChip p={sel} /></div></div>
                      <LicPill l={sel.licensing} compact />
                      <button type="button" aria-label="More options" onClick={() => say("More options coming soon")} className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}><MoreHorizontal className="h-4 w-4" /></button>
                    </div>

                    <div role="tablist" aria-label="Profile sections" className="mt-3 flex gap-1 border-b border-[var(--line)]">
                      {([["settings", "Profile Settings", Settings2], ["tracks", `Eligible Tracks (${sel.tracks.length})`, Music2], ["versions", "Versions", Layers]] as [typeof dTab, string, LucideIcon][]).map(([id, l, I]) => {
                        const on = dTab === id;
                        return <button key={id} role="tab" type="button" aria-selected={on} onClick={() => setDTab(id)} className={`relative inline-flex items-center gap-1.5 px-2.5 py-2 text-[12px] font-medium transition-colors ${focus} ${on ? "text-[var(--accent)]" : "text-[var(--mute)] hover:text-[var(--ink)]"}`}><I className="h-3.5 w-3.5" />{l}<span className="absolute inset-x-1 -bottom-px h-[2px] rounded-full bg-[var(--accent)] transition-transform duration-300" style={{ transform: on ? "scaleX(1)" : "scaleX(0)" }} /></button>;
                      })}
                    </div>

                    <div key={dTab} className="cp-in mt-3 space-y-3" style={{ animationDuration: ".3s" }}>
                      {dTab === "settings" && (
                        <>
                          <div className="flex items-start gap-2.5 rounded-xl border p-3" style={inUse ? { borderColor: soft("--run", 40), background: soft("--run", 8) } : { borderColor: soft("--ok", 40), background: soft("--ok", 8) }}>
                            <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: inUse ? "var(--run)" : "var(--ok)" }} />
                            <div><p className="text-[12.5px] font-semibold">{inUse ? "Read-only profile" : es ? "Editing profile" : "Editable profile"}</p><p className="text-[11px] leading-snug text-[var(--mute)]">{inUse ? `This profile is in use by ${sel.jobs} composition ${sel.jobs === 1 ? "job" : "jobs"}. Create a new version to change settings.` : es ? "Change the highlighted values, then save." : "No composition jobs use this profile yet, so you can edit it directly."}</p></div>
                          </div>

                          <section className="rounded-xl border border-[var(--line)] p-3">
                            <div className="mb-2 flex items-center justify-between"><h3 className="text-[13px] font-semibold">General</h3>{!es && <span className="inline-flex items-center gap-1 rounded-full bg-[var(--soft)] px-2 py-0.5 text-[10.5px] text-[var(--mute)]"><Lock className="h-3 w-3" />Read-only</span>}</div>
                            <dl className="divide-y divide-[var(--line)]/60 text-[12px]">
                              {([["Product code", sel.product], ["Profile code", sel.code], ["Profile revision", String(sel.revision)], ["Music style", sel.style], ["Eligible tracks", sel.tracks.join(", ")]] as [string, string][]).map(([k, v]) => <div key={k} className="grid grid-cols-[110px_minmax(0,1fr)] gap-2 py-1.5"><dt className="text-[var(--mute)]">{k}</dt><dd className="min-w-0 break-words font-medium">{v}</dd></div>)}
                              <div className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-2 py-1.5"><dt className="text-[var(--mute)]">Licensing status</dt><dd className="flex items-center gap-1.5"><LicPill l={sel.licensing} compact /></dd></div>
                            </dl>
                          </section>

                          <section className="rounded-xl border border-[var(--line)] p-3">
                            <div className="mb-2.5 flex items-center justify-between"><h3 className="text-[13px] font-semibold">Audio Composition Settings</h3>{!es && <span className="inline-flex items-center gap-1 rounded-full bg-[var(--soft)] px-2 py-0.5 text-[10.5px] text-[var(--mute)]"><Lock className="h-3 w-3" />Read-only</span>}</div>
                            <div className="grid grid-cols-3 gap-x-3 gap-y-3">
                              <Cell icon={Activity} label="BPM" value={String(S.bpm)} />
                              <Cell icon={Music2} label="Key" value={S.key} />
                              <Cell icon={Timer} label="Target duration" value={s1(S.target)} edit={es?.target} onChange={es ? setE("target") : undefined} unit="s" />
                              <Cell icon={Play} label="Intro duration" value={s1(S.intro)} edit={es?.intro} onChange={es ? setE("intro") : undefined} unit="s" />
                              <Cell icon={TrendingDown} label="Fade-out duration" value={s1(S.fadeOut)} edit={es?.fadeOut} onChange={es ? setE("fadeOut") : undefined} unit="s" />
                              <Cell icon={AudioLines} label="Ducking level" value={ratio(S.ducking)} edit={es?.ducking} onChange={es ? setE("ducking") : undefined} unit=": 1" />
                              <Cell icon={Volume2} label="Speech gain" value={db(S.speechGain)} edit={es?.speechGain} onChange={es ? setE("speechGain") : undefined} unit="dB" />
                              <Cell icon={Music2} label="Music gain" value={db(S.musicGain)} edit={es?.musicGain} onChange={es ? setE("musicGain") : undefined} unit="dB" />
                              <Cell icon={Gauge} label="Target loudness" value={`${S.loudness.toFixed(1)} LUFS`} edit={es?.loudness} onChange={es ? setE("loudness") : undefined} step={1} unit="LUFS" />
                            </div>
                            <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-[var(--line)]/60 pt-3">
                              <Cell icon={FileAudio} label="Output format" value={S.format} />
                              <Cell icon={Radio} label="Sample rate" value={`${S.sampleRate.toFixed(1)} kHz`} />
                              <Cell icon={Headphones} label="Channels" value={S.channels} />
                              <Cell icon={Signal} label="Bitrate" value={`${S.bitrate} kbps`} />
                            </div>
                          </section>
                        </>
                      )}

                      {dTab === "tracks" && (
                        <ul className="space-y-2">
                          {sel.tracks.map((c) => { const t = TRACKS[c]; return (
                            <li key={c} className="flex items-center gap-3 rounded-xl border border-[var(--line)] p-2.5 transition hover:border-[var(--accent)]/40">
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: soft("--accent", 11), color: "var(--accent)" }}><Music2 className="h-4 w-4" /></span>
                              <div className="min-w-0 flex-1"><p className="truncate font-mono text-[12px] font-medium">{c}</p><p className="truncate text-[11.5px] text-[var(--mute)]">{t?.title ?? "Unknown track"}</p></div>
                              {t && <span className="shrink-0 text-right text-[11.5px] tabular-nums text-[var(--mute)]">{t.bpm} BPM<br />{t.key}</span>}
                            </li>); })}
                        </ul>
                      )}

                      {dTab === "versions" && (
                        <ol className="space-y-2">
                          {sel.versions.map((v, i) => (
                            <li key={v.v} className="flex items-center gap-3 rounded-xl border border-[var(--line)] p-2.5">
                              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[12px] font-semibold" style={{ background: soft(i === 0 ? "--ok" : "--off", 14), color: i === 0 ? "var(--ok)" : "var(--mute)" }}>v{v.v}</span>
                              <div className="min-w-0 flex-1"><p className="text-[12.5px] font-medium">{v.note}</p><p className="text-[11.5px] tabular-nums text-[var(--mute)]">{v.created}</p></div>
                              <span className="text-[11px] font-medium" style={{ color: i === 0 ? "var(--ok)" : "var(--mute)" }}>{i === 0 ? "Active" : "Archived"}</span>
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      {es ? (
                        <><button type="button" onClick={() => setEditing(null)} className={outlineBtn}>Cancel</button><button type="button" onClick={saveEdit} className={primaryBtn}><Check className="h-3.5 w-3.5" />Save Changes</button></>
                      ) : (
                        <><button type="button" onClick={newVersion} className={outlineBtn}><GitBranch className="h-3.5 w-3.5" />Create New Version</button><button type="button" onClick={() => { setEditing(sel.s); setDTab("settings"); }} disabled={inUse} title={inUse ? "In use. Create a new version to edit." : undefined} className={outlineBtn}><Pencil className="h-3.5 w-3.5" />Edit Profile</button></>
                      )}
                    </div>
                  </div>
                </aside>
              </div>
            </>
          )}

          {tab === "styles" && (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {STYLES.map((s, i) => {
                const used = profiles.filter((p) => p.style === s.id).length, count = Object.values(TRACKS).filter((t) => t.style === s.id).length;
                return (
                  <section key={s.id} className={`${card} cp-in p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-18px_rgba(79,70,229,0.45)]`} style={{ animationDelay: `${i * 60}ms` }}>
                    <div className="flex items-center gap-3"><span className="flex h-10 items-end gap-[3px]" aria-hidden="true">{[0.5, 0.9, 0.65, 1, 0.45, 0.8].map((h, k) => <span key={k} className="w-[3px] rounded-full" style={{ height: `${h * 100}%`, background: s.hue }} />)}</span><div><h2 className="text-[15px] font-semibold">{s.name}</h2><p className="text-[12px] text-[var(--mute)]">{s.desc}</p></div></div>
                    <dl className="mt-3 divide-y divide-[var(--line)]/60 text-[12.5px]">
                      {([["Typical BPM", s.bpm], ["Ducking range", s.ducking], ["Intro range", s.intro], ["Instrumental tracks", String(count)], ["Profiles using it", String(used)]] as [string, string][]).map(([k, v]) => <div key={k} className="flex justify-between py-1.5"><dt className="text-[var(--mute)]">{k}</dt><dd className="font-medium tabular-nums">{v}</dd></div>)}
                    </dl>
                  </section>
                );
              })}
            </div>
          )}

          {tab === "versions" && (
            <section className={`${card} divide-y divide-[var(--line)]`} aria-label="All profile versions">
              {profiles.flatMap((p) => p.versions.map((v, i) => ({ p, v, active: i === 0 }))).sort((a, b) => b.v.created.localeCompare(a.v.created)).map(({ p, v, active }, i) => (
                <div key={`${p.id}-${v.v}`} className="cp-in flex flex-wrap items-center gap-3 px-4 py-3" style={{ animationDelay: `${i * 40}ms` }}>
                  <Avatar name={p.name} />
                  <div className="min-w-0 flex-1"><p className="text-[13px] font-semibold">{p.name} <span className="font-mono text-[11px] font-normal text-[var(--mute)]">{p.code}</span></p><p className="text-[12px] text-[var(--mute)]">{v.note}</p></div>
                  <span className="text-[12px] tabular-nums text-[var(--mute)]">{v.created}</span>
                  <span className="rounded-md px-2 py-0.5 text-[11px] font-medium" style={{ background: soft(active ? "--ok" : "--off", 14), color: active ? "var(--ok)" : "var(--mute)" }}>v{v.v} ({active ? "Active" : "Archived"})</span>
                  <button type="button" onClick={() => { setTab("profiles"); select(p.id); setDTab("versions"); }} className={outlineBtn}>View</button>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>

      {/* Create profile */}
      {create && (
        <Modal title="Create profile" onClose={() => setCreate(false)}>
          <div className="flex items-start justify-between gap-4"><div><h2 className="text-[16px] font-semibold">Create Profile</h2><p className="mt-0.5 text-[12px] text-[var(--mute)]">New profiles start as v1 with default audio settings and a pending licence.</p></div><button type="button" onClick={() => setCreate(false)} aria-label="Close" className={`grid h-8 w-8 place-items-center rounded-full text-[var(--mute)] hover:bg-[var(--soft)] ${focus}`}><X className="h-4 w-4" /></button></div>
          <div className="mt-4 space-y-3">
            <label className="block"><span className="mb-1 block text-[12px] font-medium text-[var(--mute)]">Product name <span className="text-[var(--bad)]">*</span></span><input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. WeddingWish" className={`${fieldBase} h-9 px-3 ${focus}`} autoFocus /></label>
            <label className="block"><span className="mb-1 block text-[12px] font-medium text-[var(--mute)]">Product code <span className="text-[var(--bad)]">*</span></span><input value={form.product} onChange={(e) => setForm((f) => ({ ...f, product: e.target.value.toUpperCase() }))} placeholder="e.g. WEDDING_WISH" className={`${fieldBase} h-9 px-3 font-mono ${focus}`} /></label>
            <div className="grid grid-cols-2 gap-3">
              <div><span className="mb-1 block text-[12px] font-medium text-[var(--mute)]">Music style</span><Dropdown label="Music style" value={form.style} options={STYLES.map((s) => s.id)} onChange={(v) => setForm((f) => ({ ...f, style: v, track: Object.keys(TRACKS).find((c) => TRACKS[c].style === v) ?? "" }))} /></div>
              <div><span className="mb-1 block text-[12px] font-medium text-[var(--mute)]">Instrumental track</span><Dropdown label="Instrumental track" value={form.track} options={trackOptions} onChange={(v) => setForm((f) => ({ ...f, track: v }))} /></div>
            </div>
          </div>
          <div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setCreate(false)} className={outlineBtn}>Cancel</button><button type="button" onClick={submitCreate} disabled={!form.name.trim() || !form.product.trim()} className={primaryBtn}><Plus className="h-3.5 w-3.5" />Create Profile</button></div>
        </Modal>
      )}

      {toast && (
        <div role="status" className="cp-toast fixed left-1/2 top-4 z-[80] flex items-center gap-2 rounded-full bg-[#14122B] py-2 pl-3.5 pr-4 text-[12.5px] font-medium text-white shadow-2xl ring-1 ring-white/10">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />{toast}
        </div>
      )}
    </div>
  );
}