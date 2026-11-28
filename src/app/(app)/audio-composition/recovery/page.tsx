"use client";

/*
  Source Artifact Recovery: same compact Studio language as the other composition pages.
  · Dismissible explainer, filter card (draft filters applied by Search), selectable artifact list
  · Inline mini-player per artifact (play, seek, speed, download), copy-to-clipboard for IDs and checksums
  · "Recover Selected Artifacts" runs a progress panel and flips rows to Already Recovered
  · Wide table layout from 2xl; below that each row folds into a compact card, so nothing scrolls sideways
  · Indigo / violet + slate palette, light and dark (`.dark`) via CSS variables
*/

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Calendar, Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Clock, Copy, Database,
  Download, Globe, Headphones, Info, Layers, Loader2, Mic, MoreHorizontal, Package, Pause, Play, RefreshCw, Search,
  Users, Volume2, VolumeX, X, FileText, type LucideIcon,
} from "lucide-react";

/* ───────── Sample data (replace with API hooks) ───────── */
type RStatus = "Available" | "Already Recovered" | "Processing";
interface Artifact { id: string; customer: string; product: string; text: string; voice: string; lang: string; seconds: number; created: string; checksum: string; conversation: string; status: RStatus }

const INITIAL: Artifact[] = [
  { id: "9ff906be-f5ac-4e06-8ce7-9943937b2466", customer: "Telemagic", product: "NAME_TUNE", text: "Welcome to NameTune, your personalised brand jingle …", voice: "Bae", lang: "en-GB", seconds: 5.544, created: "2026-11-27 16:48:15", checksum: "f2ab468c1f3b31013a3833c7e1d0a94b", conversation: "db89602d-afb7-4c1e-9a5f-1e2b7c3d4a10", status: "Available" },
  { id: "3a1d8c2e-09b7-4b5e-a9f2-cd8e8f6e7a21", customer: "Acme Corp", product: "NAME_TUNE", text: "Your business, your sound. Create a unique tune today …", voice: "Ayo", lang: "en-GB", seconds: 4.98, created: "2026-11-26 14:20:33", checksum: "6d9e1a7c3b8f26e9c5d7a3d1f0b25c88", conversation: "a47f31c0-2d6e-4b19-8c52-6f0a9e1d7b33", status: "Available" },
  { id: "d4c3a9f7-1234-4e8a-b8d1-4f7e9c2a1b55", customer: "Beta Stores", product: "NAME_TUNE", text: "Get your NameTune jingle in minutes …", voice: "Kemi", lang: "en-NG", seconds: 6.12, created: "2026-11-25 11:08:09", checksum: "a1e889f4d2c7e6b0f9d8719c4a62e3f1", conversation: "c52e0b8a-91d3-4f7a-a6b4-3e8d2f1c0a77", status: "Already Recovered" },
  { id: "b7e2d0a4-88c9-4e1a-9b63-5c1d9e0f7d44", customer: "Telemagic", product: "NAME_TUNE", text: "NameTune helps you turn your name into a catchy tune …", voice: "Tola", lang: "en-GB", seconds: 5.21, created: "2026-11-23 09:44:27", checksum: "c9f08a7d1b3e4589d2f6c0a1e7b3d452", conversation: "db89602d-afb7-4c1e-9a5f-1e2b7c3d4a10", status: "Available" },
  { id: "f1a9b4e9-6cde-43b2-907d-2e1c8f6a9e77", customer: "Acme Corp", product: "NAME_TUNE", text: "A unique audio identity for your brand …", voice: "Bae", lang: "en-GB", seconds: 5.763, created: "2026-11-21 16:30:12", checksum: "d2f7c4b9e5a1c8f0d3e9b6a24c71f08e", conversation: "e19b5d72-4a08-4c3f-b1e6-7d2a9f0c3b58", status: "Processing" },
];

const STATUS: Record<RStatus, { v: string; icon: LucideIcon; label: string }> = {
  Available: { v: "--ok", icon: CheckCircle2, label: "Available" },
  "Already Recovered": { v: "--run", icon: Info, label: "Already Recovered" },
  Processing: { v: "--warn", icon: Loader2, label: "Processing" },
};

/* ───────── Tokens ───────── */
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50";
const soft = (v: string, pct = 12) => `color-mix(in srgb, var(${v}) ${pct}%, transparent)`;
const card = "rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-[0_1px_2px_rgba(30,27,75,0.04)]";
const fieldBase = "w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[12.5px] transition placeholder:text-[var(--mute)] hover:border-[var(--mute)]/40 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10";
const outlineBtn = `inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[var(--line)] bg-[var(--paper)] px-4 text-[12.5px] font-medium transition hover:border-[var(--accent)]/50 hover:text-[var(--accent)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 ${focus}`;
const primaryBtn = `inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-600 px-4 text-[12.5px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.8)] transition duration-300 hover:-translate-y-px hover:shadow-[0_12px_22px_-8px_rgba(79,70,229,0.9)] active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 ${focus}`;
const WIDE = "2xl:grid-cols-[22px_minmax(0,1.1fr)_minmax(0,.7fr)_104px_minmax(0,1.6fr)_58px_54px_78px_88px_minmax(0,.9fr)_124px_28px]";

const CSS = `
.cr{--bg:#F7F6FC;--paper:#FFFFFF;--soft:#F4F3FB;--ink:#12111F;--mute:#64748B;--line:#E4E2F0;--accent:#4F46E5;
 --ok:#10B981;--run:#0EA5E9;--bad:#F43F5E;--warn:#D97706;
 background:var(--bg);color:var(--ink);font-feature-settings:"tnum" 1}
.dark .cr{--bg:#070B17;--paper:#0B1020;--soft:#11162A;--ink:#F1F5F9;--mute:#94A3B8;--line:#1C2236;--accent:#818CF8;
 --ok:#34D399;--run:#38BDF8;--bad:#FB7185;--warn:#FBBF24}
.cr input[type=date]{color-scheme:light}
.dark .cr input[type=date]{color-scheme:dark}
@keyframes cr-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.cr-in{animation:cr-in .55s cubic-bezier(.22,1,.36,1) backwards}
@keyframes cr-pop{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}
.cr-pop{animation:cr-pop .16s ease both}
@keyframes cr-toast{from{opacity:0;transform:translate(-50%,-12px)}to{opacity:1;transform:translate(-50%,0)}}
.cr-toast{animation:cr-toast .35s cubic-bezier(.22,1,.36,1) both}
@keyframes cr-dock{from{opacity:0;transform:translate(-50%,24px) scale(.97)}to{opacity:1;transform:translate(-50%,0) scale(1)}}
.cr-dock{animation:cr-dock .5s cubic-bezier(.34,1.3,.5,1) both}
@keyframes cr-shimmer{from{background-position:-200px 0}to{background-position:200px 0}}
.cr-skel{background:linear-gradient(90deg,var(--soft) 0,color-mix(in srgb,var(--accent) 9%,var(--soft)) 50%,var(--soft) 100%);background-size:400px 100%;animation:cr-shimmer 1.2s linear infinite}
.cr-line{position:relative}
.cr-line::before{content:"";position:absolute;left:0;top:10px;bottom:10px;width:3px;border-radius:0 3px 3px 0;background:var(--accent);transform:scaleY(0);transition:transform .25s cubic-bezier(.22,1,.36,1)}
.cr-line:hover::before,.cr-line.is-on::before{transform:scaleY(1)}
@media (prefers-reduced-motion: reduce){.cr-in,.cr-pop,.cr-toast,.cr-dock{animation:none}.cr-skel{animation:none}}
`;

/* ───────── Helpers ───────── */
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const dur = (s: number) => `00:${String(Math.floor(s)).padStart(2, "0")}.${String(Math.round((s % 1) * 1000)).padStart(3, "0")}`;

function CheckBox({ checked, onChange, label, disabled }: { checked: boolean; onChange: () => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} disabled={disabled} onClick={onChange} className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[5px] border transition duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${focus} ${checked ? "border-[var(--accent)] bg-[var(--accent)] text-white" : "border-[var(--mute)]/50 bg-[var(--paper)] hover:border-[var(--accent)]"}`}>
      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
    </button>
  );
}

function Dropdown({ label, value, options, onChange, icon: Icon, sm, className = "" }: { label: string; value: string; options: string[]; onChange: (v: string) => void; icon?: LucideIcon; sm?: boolean; className?: string }) {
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
        <span className="flex min-w-0 items-center gap-2">{Icon && <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--mute)]" />}<span className="truncate">{value}</span></span>
        <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-[var(--mute)] transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul role="listbox" aria-label={label} className="cr-pop absolute left-0 top-full z-50 mt-1.5 max-h-60 w-full min-w-[150px] overflow-auto rounded-xl border border-[var(--line)] !bg-[var(--paper)] p-1 text-[var(--ink)] shadow-[0_20px_40px_-12px_rgba(20,18,43,0.35)]" style={{ backgroundColor: "var(--paper)" }}>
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

function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return <div className={`min-w-0 ${className}`}><p className="mb-1 text-[12px] font-medium text-[var(--mute)]">{label}</p>{children}</div>;
}

function TextInput({ icon: Icon, value, onChange, placeholder, label, mono, onEnter }: { icon: LucideIcon; value: string; onChange: (v: string) => void; placeholder: string; label: string; mono?: boolean; onEnter?: () => void }) {
  return (
    <label className="relative block">
      <span className="sr-only">{label}</span>
      <Icon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--mute)]" />
      <input value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === "Enter" && onEnter?.()} placeholder={placeholder} className={`${fieldBase} h-9 pl-9 pr-3 ${mono ? "font-mono text-[12px]" : ""} ${focus}`} />
    </label>
  );
}

function StatusPill({ status }: { status: RStatus }) {
  const s = STATUS[status], I = s.icon;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-medium transition-colors duration-500" style={{ background: soft(s.v, 13), color: `var(${s.v})` }}>
      <I className={`h-3.5 w-3.5 ${status === "Processing" ? "animate-spin" : ""}`} />{s.label}
    </span>
  );
}

function CopyBtn({ text, label, onCopy }: { text: string; label: string; onCopy: (t: string, m: string) => void }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={`Copy ${label}`} title={`Copy ${label}`} onClick={(e) => { e.stopPropagation(); onCopy(text, `${label} copied`); setDone(true); window.setTimeout(() => setDone(false), 1300); }} className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}>
      {done ? <Check className="h-3.5 w-3.5 text-[var(--ok)]" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

/* Simulated preview. Swap the timer for a real <audio> element. */
function InlinePlayer({ seconds, onDownload }: { seconds: number; onDownload: () => void }) {
  const [playing, setPlaying] = useState(false);
  const [p, setP] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => setP((x) => { const n = x + (0.05 * speed) / seconds; if (n >= 1) { setPlaying(false); return 0; } return n; }), 50);
    return () => window.clearInterval(t);
  }, [playing, seconds, speed]);
  const ic = `grid h-6 w-6 shrink-0 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--paper)] hover:text-[var(--ink)] ${focus}`;
  const speeds = [1, 1.25, 1.5, 0.75];
  return (
    <div className="flex max-w-[420px] items-center gap-2 rounded-full bg-[var(--soft)] py-1 pl-1 pr-2 ring-1 ring-inset ring-[var(--line)]" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={() => setPlaying((v) => !v)} aria-label={playing ? "Pause preview" : "Play preview"} className={`grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gradient-to-b from-indigo-500 to-indigo-600 text-white transition active:scale-90 ${focus}`}>{playing ? <Pause className="h-3 w-3 fill-current" /> : <Play className="ml-px h-3 w-3 fill-current" />}</button>
      <span className="w-[56px] shrink-0 text-[10.5px] tabular-nums text-[var(--mute)]">{mmss(p * seconds)} / {mmss(seconds)}</span>
      <div className="relative h-4 min-w-[48px] flex-1 cursor-pointer" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setP(Math.min(0.99, Math.max(0, (e.clientX - r.left) / r.width))); }} role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--line)]" />
        <span className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[var(--accent)]" style={{ width: `${p * 100}%` }} />
        <span className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)] shadow" style={{ left: `${p * 100}%` }} />
      </div>
      <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? "Unmute" : "Mute"} className={ic}>{muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}</button>
      <button type="button" onClick={() => setSpeed((s) => speeds[(speeds.indexOf(s) + 1) % speeds.length])} aria-label="Playback speed" className={`h-6 shrink-0 rounded-md px-1.5 text-[10.5px] font-medium tabular-nums text-[var(--mute)] transition hover:bg-[var(--paper)] hover:text-[var(--ink)] ${focus}`}>{speed.toFixed(speed % 1 ? 2 : 1).replace(/0$/, "")}×</button>
      <button type="button" onClick={onDownload} aria-label="Download audio" className={ic}><Download className="h-3.5 w-3.5" /></button>
    </div>
  );
}

function RowMenu({ items, label }: { items: { label: string; icon: LucideIcon; run: () => void; disabled?: boolean }[]; label: string }) {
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
      <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }} className={`grid h-7 w-7 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}><MoreHorizontal className="h-4 w-4" /></button>
      {open && (
        <div role="menu" className="cr-pop absolute right-0 top-full z-50 mt-1 w-48 rounded-xl border border-[var(--line)] !bg-[var(--paper)] p-1 shadow-[0_20px_40px_-12px_rgba(20,18,43,0.35)]" style={{ backgroundColor: "var(--paper)" }}>
          {items.map(({ label: l, icon: I, run, disabled }) => <button key={l} role="menuitem" type="button" disabled={disabled} onClick={() => { setOpen(false); run(); }} className="flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left text-[12.5px] transition-colors hover:bg-[var(--soft)] disabled:cursor-not-allowed disabled:opacity-40"><I className="h-3.5 w-3.5 opacity-70" />{l}</button>)}
        </div>
      )}
    </div>
  );
}

/* ───────── Page ───────── */
const DEFAULTS = { customer: "All Customers", product: "NAME_TUNE", conversation: "", lang: "All Languages", voice: "All Voices", from: "2026-11-01", to: "2026-11-30", status: "All Statuses", q: "" };
type Filters = typeof DEFAULTS;

export default function SourceArtifactRecoveryPage() {
  const [artifacts, setArtifacts] = useState(INITIAL);
  const [draft, setDraft] = useState<Filters>(DEFAULTS);
  const [applied, setApplied] = useState<Filters>(DEFAULTS);
  const [searching, setSearching] = useState(false);
  const [banner, setBanner] = useState(true);
  const [sel, setSel] = useState<Set<string>>(new Set(INITIAL.slice(0, 2).map((a) => a.id)));
  const [open, setOpen] = useState<Set<string>>(new Set(INITIAL.slice(0, 3).map((a) => a.id)));
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [rec, setRec] = useState<{ ids: string[]; done: number } | null>(null);
  const [toast, setToast] = useState("");

  const say = (m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? "" : t)), 2400); };
  const copy = async (text: string, msg: string) => { try { await navigator.clipboard.writeText(text); say(msg); } catch { say("Couldn't copy"); } };
  const set = <K extends keyof Filters>(k: K) => (v: Filters[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const runSearch = () => { setSearching(true); setApplied(draft); setPage(1); window.setTimeout(() => setSearching(false), 500); };
  const clear = () => { setDraft(DEFAULTS); setApplied(DEFAULTS); setPage(1); setSearching(true); window.setTimeout(() => setSearching(false), 400); };

  const rows = useMemo(() => {
    const q = applied.q.trim().toLowerCase(), c = applied.conversation.trim().toLowerCase();
    return artifacts.filter((a) =>
      (applied.customer === "All Customers" || a.customer === applied.customer) &&
      (applied.product === "All Products" || a.product === applied.product) &&
      (!c || a.conversation.toLowerCase().includes(c)) &&
      (applied.lang === "All Languages" || a.lang === applied.lang) &&
      (applied.voice === "All Voices" || a.voice === applied.voice) &&
      (applied.status === "All Statuses" || a.status === applied.status) &&
      (!applied.from || a.created.slice(0, 10) >= applied.from) && (!applied.to || a.created.slice(0, 10) <= applied.to) &&
      (!q || [a.id, a.checksum, a.text].some((v) => v.toLowerCase().includes(q))));
  }, [artifacts, applied]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const cur = Math.min(page, totalPages);
  const visible = rows.slice((cur - 1) * pageSize, cur * pageSize);
  const allOn = visible.length > 0 && visible.every((a) => sel.has(a.id));
  const recoverable = [...sel].filter((id) => artifacts.find((a) => a.id === id)?.status === "Available");
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const togglePreview = (id: string) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  /* Recovery simulation. Replace with your API call and polling. */
  const startRecover = (ids: string[]) => { if (ids.length && !rec) setRec({ ids, done: 0 }); };
  useEffect(() => {
    if (!rec) return;
    if (rec.done >= rec.ids.length) {
      const t = window.setTimeout(() => {
        setArtifacts((prev) => prev.map((a) => (rec.ids.includes(a.id) ? { ...a, status: "Already Recovered" as const } : a)));
        setSel(new Set()); say(`${rec.ids.length} ${rec.ids.length === 1 ? "artifact" : "artifacts"} recovered`); setRec(null);
      }, 700);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setRec((r) => (r ? { ...r, done: r.done + 1 } : r)), 1400);
    return () => window.clearTimeout(t);
  }, [rec]);

  const pct = rec ? Math.round((rec.done / rec.ids.length) * 100) : 0;
  const dirty = JSON.stringify(applied) !== JSON.stringify(DEFAULTS);

  return (
    <div className="cr relative min-h-full px-4 py-4 xl:px-5">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="mx-auto max-w-[1500px]">
        {/* Header */}
        <header className="cr-in flex items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-[0_10px_20px_-8px_rgba(79,70,229,0.8)]"><Database className="h-5 w-5" /></span>
          <div className="min-w-0">
            <h1 className="text-[21px] font-semibold leading-tight tracking-tight">Source Artifact Recovery</h1>
            <p className="text-[12.5px] text-[var(--mute)]">Recover historical <span className="font-mono text-[12px]">AI_GENERATED_SPEECH</span> artifacts for re-use in new audio compositions.</p>
          </div>
        </header>

        {/* Explainer */}
        <div className={`grid transition-[grid-template-rows,margin] duration-500 ease-out ${banner ? "mt-4 grid-rows-[1fr]" : "mt-0 grid-rows-[0fr]"}`}>
          <div className="overflow-hidden">
            <div className="cr-in relative flex items-start gap-3 rounded-2xl border p-3.5 pr-10" style={{ borderColor: soft("--run", 40), background: soft("--run", 8), animationDelay: "60ms" }}>
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full" style={{ background: soft("--run", 16), color: "var(--run)" }}><Info className="h-4 w-4" /></span>
              <div className="min-w-0">
                <h2 className="text-[13.5px] font-semibold">What is Source Artifact Recovery?</h2>
                <p className="mt-0.5 max-w-[110ch] text-[12.5px] leading-relaxed text-[var(--mute)]">Find and recover previously generated AI_GENERATED_SPEECH audio artifacts (e.g., from NameTune) so they can be reused as source audio for new music compositions. Recovered artifacts remain unchanged and will be available for selection when creating a new composition job.</p>
              </div>
              <button type="button" onClick={() => setBanner(false)} aria-label="Dismiss" className={`absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--paper)] hover:text-[var(--ink)] ${focus}`}><X className="h-4 w-4" /></button>
            </div>
          </div>
        </div>

        {/* Filters */}
        <section className={`${card} cr-in mt-4 p-3.5`} style={{ animationDelay: "100ms" }} aria-label="Filters">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Customer"><Dropdown label="Customer" icon={Users} value={draft.customer} onChange={set("customer")} options={["All Customers", "Telemagic", "Acme Corp", "Beta Stores"]} /></Field>
            <Field label="Product"><Dropdown label="Product" icon={Package} value={draft.product} onChange={set("product")} options={["All Products", "NAME_TUNE", "SMART_BIZ"]} /></Field>
            <Field label="Conversation ID"><TextInput icon={Search} label="Conversation ID" mono value={draft.conversation} onChange={set("conversation")} onEnter={runSearch} placeholder="e.g. db89602d-afb7-…" /></Field>
            <Field label="Language"><Dropdown label="Language" icon={Globe} value={draft.lang} onChange={set("lang")} options={["All Languages", "en-GB", "en-NG"]} /></Field>
            <Field label="Voice"><Dropdown label="Voice" icon={Mic} value={draft.voice} onChange={set("voice")} options={["All Voices", "Bae", "Ayo", "Kemi", "Tola"]} /></Field>
          </div>
          <div className="mt-2.5 grid items-end gap-2.5 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,2.2fr)_auto]">
            <Field label="Date Range">
              <div className={`${fieldBase} flex h-9 items-center gap-2 px-3 focus-within:border-[var(--accent)] focus-within:ring-4 focus-within:ring-[var(--accent)]/10`}>
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--mute)]" />
                <input type="date" aria-label="From date" value={draft.from} max={draft.to || undefined} onChange={(e) => set("from")(e.target.value)} className="min-w-0 flex-1 bg-transparent text-[12.5px] tabular-nums outline-none" />
                <span className="text-[var(--mute)]">–</span>
                <input type="date" aria-label="To date" value={draft.to} min={draft.from || undefined} onChange={(e) => set("to")(e.target.value)} className="min-w-0 flex-1 bg-transparent text-[12.5px] tabular-nums outline-none" />
              </div>
            </Field>
            <Field label="Artifact Status"><Dropdown label="Artifact status" icon={Layers} value={draft.status} onChange={set("status")} options={["All Statuses", "Available", "Already Recovered", "Processing"]} /></Field>
            <Field label="Search"><TextInput icon={Search} label="Search artifacts" value={draft.q} onChange={set("q")} onEnter={runSearch} placeholder="Search by artifact ID, checksum, or speech text…" /></Field>
            <div className="flex gap-2 sm:col-span-2 lg:col-span-1"><button type="button" onClick={clear} className={`${outlineBtn} flex-1`}>Clear</button><button type="button" onClick={runSearch} className={`${primaryBtn} flex-1`}><Search className="h-3.5 w-3.5" />Search</button></div>
          </div>
        </section>

        {/* Artifacts */}
        <section className={`${card} cr-in mt-4`} style={{ animationDelay: "160ms" }} aria-label="Artifacts">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
            <div className="flex flex-wrap items-center gap-3 text-[12.5px]">
              <CheckBox checked={allOn} label="Select all visible artifacts" onChange={() => setSel((s) => { const n = new Set(s); visible.forEach((a) => (allOn ? n.delete(a.id) : n.add(a.id))); return n; })} />
              <span className="font-medium">{sel.size ? `${sel.size} ${sel.size === 1 ? "artifact" : "artifacts"} selected` : "None selected"}</span>
              <span aria-hidden="true" className="h-4 w-px bg-[var(--line)]" />
              <span className="text-[var(--mute)]">Total: {rows.length} {rows.length === 1 ? "artifact" : "artifacts"}</span>
            </div>
            <button type="button" onClick={() => startRecover(recoverable)} disabled={!recoverable.length || !!rec} className={primaryBtn}>
              <RefreshCw className={`h-3.5 w-3.5 ${rec ? "animate-spin" : ""}`} />Recover Selected Artifacts{recoverable.length > 0 && !rec && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-white/20 px-1 text-[11px]">{recoverable.length}</span>}
            </button>
          </div>

          <div className={`hidden items-center gap-x-3 border-b border-[var(--line)] bg-[var(--soft)]/60 px-4 py-2.5 text-[12px] font-semibold text-[var(--mute)] 2xl:grid ${WIDE}`}>
            <span /><span>Artifact ID</span><span>Customer</span><span>Product</span><span>Speech Text (Preview)</span><span>Voice</span><span>Language</span><span>Duration</span><span>Created Date</span><span>Checksum (SHA-256)</span><span>Recovery Status</span><span />
          </div>

          {searching ? (
            <ul aria-busy="true">{[0, 1, 2].map((i) => <li key={i} className="border-b border-[var(--line)] px-4 py-4 last:border-0"><div className="cr-skel h-4 w-2/3 rounded" /><div className="cr-skel mt-2.5 h-3 w-1/2 rounded" /></li>)}</ul>
          ) : visible.length === 0 ? (
            <div className="grid place-items-center px-6 py-14 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: soft("--accent", 12), color: "var(--accent)" }}><Search className="h-5 w-5" /></span>
              <p className="mt-3 text-[14px] font-semibold">No artifacts found</p>
              <p className="mt-1 text-[12.5px] text-[var(--mute)]">Try widening the date range or clearing the filters.</p>
              <button type="button" onClick={clear} className={`${outlineBtn} mt-3`}>Clear filters</button>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {visible.map((a, i) => {
                const on = sel.has(a.id), ready = a.status !== "Processing", prev = open.has(a.id) && ready;
                const idEl = <span className="flex items-start gap-1"><span title={a.id} className="break-all font-mono text-[11.5px] font-medium leading-snug text-[var(--accent)]">{a.id}</span><CopyBtn text={a.id} label="Artifact ID" onCopy={copy} /></span>;
                const prodEl = <span className="inline-block rounded-md px-2 py-0.5 font-mono text-[11px] font-medium" style={{ background: soft("--accent", 12), color: "var(--accent)" }}>{a.product}</span>;
                const voiceEl = <span className="inline-block rounded-full bg-[var(--soft)] px-2.5 py-0.5 text-[11.5px] font-medium ring-1 ring-inset ring-[var(--line)]">{a.voice}</span>;
                const dateEl = <span className="block text-[12px] leading-snug tabular-nums">{a.created.slice(0, 10)}<span className="block text-[var(--mute)]">{a.created.slice(11)}</span></span>;
                const sumEl = <span className="flex items-center gap-1"><span title={a.checksum} className="truncate font-mono text-[11.5px] text-[var(--mute)]">{a.checksum.slice(0, 20)}…</span><CopyBtn text={a.checksum} label="Checksum" onCopy={copy} /></span>;
                const textEl = (
                  <div className="min-w-0">
                    <p className="text-[12.5px] leading-snug">“{a.text}”</p>
                    <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${prev ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}><div className="overflow-hidden"><div className="pt-1.5"><InlinePlayer seconds={a.seconds} onDownload={() => say("Download started")} /></div></div></div>
                    {ready && <button type="button" onClick={() => togglePreview(a.id)} aria-expanded={prev} className={`mt-1 inline-flex items-center gap-1 rounded text-[11.5px] font-medium text-[var(--accent)] hover:underline ${focus}`}><Headphones className="h-3 w-3" />{prev ? "Hide preview" : "Preview audio"}</button>}
                  </div>
                );
                const menuEl = <RowMenu label={`Actions for ${a.id}`} items={[{ label: "Copy artifact ID", icon: Copy, run: () => copy(a.id, "Artifact ID copied") }, { label: "Download audio", icon: Download, run: () => say("Download started"), disabled: !ready }, { label: "Recover artifact", icon: RefreshCw, run: () => startRecover([a.id]), disabled: a.status !== "Available" || !!rec }, { label: "View conversation", icon: FileText, run: () => say(`Conversation ${a.conversation.slice(0, 8)}`) }]} />;
                return (
                  <li key={a.id} className={`cr-line cr-in grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-4 py-3 transition-colors duration-200 ${WIDE} ${on ? "is-on bg-[var(--accent)]/[0.05]" : "hover:bg-[var(--soft)]/70"}`} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                    <div className="pt-0.5"><CheckBox checked={on} label={`Select artifact ${a.id}`} onChange={() => toggle(a.id)} /></div>

                    {/* Compact layout (below 2xl) */}
                    <div className="min-w-0 space-y-1.5 2xl:hidden">
                      {idEl}
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[12px]"><span className="font-medium">{a.customer}</span>{prodEl}{voiceEl}<span className="text-[var(--mute)]">{a.lang}</span><span className="inline-flex items-center gap-1 tabular-nums text-[var(--mute)]"><Clock className="h-3 w-3" />{dur(a.seconds)}</span></div>
                      {textEl}
                      <div className="max-w-[300px]">{sumEl}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 2xl:hidden"><StatusPill status={a.status} /><div className="text-right">{dateEl}</div>{menuEl}</div>

                    {/* Wide table cells (2xl and up) */}
                    <div className="hidden min-w-0 2xl:block">{idEl}</div>
                    <p className="hidden truncate pt-0.5 text-[12.5px] 2xl:block">{a.customer}</p>
                    <div className="hidden 2xl:block">{prodEl}</div>
                    <div className="hidden 2xl:block">{textEl}</div>
                    <div className="hidden 2xl:block">{voiceEl}</div>
                    <p className="hidden pt-0.5 text-[12.5px] 2xl:block">{a.lang}</p>
                    <p className="hidden pt-0.5 text-[12.5px] tabular-nums 2xl:block">{dur(a.seconds)}</p>
                    <div className="hidden 2xl:block">{dateEl}</div>
                    <div className="hidden min-w-0 2xl:block">{sumEl}</div>
                    <div className="hidden 2xl:block"><StatusPill status={a.status} /></div>
                    <div className="hidden 2xl:block">{menuEl}</div>
                  </li>
                );
              })}
            </ul>
          )}

          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] px-4 py-3 text-[12.5px] text-[var(--mute)]">
            <p>Showing <b className="font-medium text-[var(--ink)]">{rows.length ? (cur - 1) * pageSize + 1 : 0}–{Math.min(cur * pageSize, rows.length)}</b> of <b className="font-medium text-[var(--ink)]">{rows.length}</b> artifacts</p>
            <div className="flex items-center gap-1.5">
              <button type="button" aria-label="Previous page" disabled={cur <= 1} onClick={() => setPage(cur - 1)} className={`grid h-8 w-8 place-items-center rounded-lg border border-[var(--line)] bg-[var(--paper)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 ${focus}`}><ChevronLeft className="h-4 w-4" /></button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, k) => Math.max(1, Math.min(cur - 2, totalPages - 4)) + k).map((p) => (
                <button key={p} type="button" aria-current={p === cur ? "page" : undefined} onClick={() => setPage(p)} className={`h-8 min-w-8 rounded-lg px-2 text-[12.5px] font-semibold tabular-nums transition ${focus} ${p === cur ? "bg-indigo-600 text-white shadow-[0_6px_14px_-6px_rgba(79,70,229,0.8)]" : "hover:bg-[var(--soft)] hover:text-[var(--ink)]"}`}>{p}</button>
              ))}
              <button type="button" aria-label="Next page" disabled={cur >= totalPages} onClick={() => setPage(cur + 1)} className={`grid h-8 w-8 place-items-center rounded-lg border border-[var(--line)] bg-[var(--paper)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 ${focus}`}><ChevronRight className="h-4 w-4" /></button>
              <Dropdown label="Rows per page" sm value={`${pageSize} / page`} options={["10 / page", "20 / page", "50 / page"]} onChange={(v) => { setPageSize(parseInt(v)); setPage(1); }} className="ml-2 w-[116px]" />
            </div>
          </footer>
        </section>
        {dirty && !searching && <p className="mt-2 px-1 text-[11.5px] text-[var(--mute)]">Filters are applied. <button type="button" onClick={clear} className="font-medium text-[var(--accent)] hover:underline">Reset to defaults</button></p>}
      </div>

      {/* Recovery progress */}
      {rec && (
        <div role="status" aria-live="polite" className="cr-dock fixed bottom-6 left-1/2 z-50 w-[min(560px,calc(100vw-2rem))] rounded-2xl border border-[var(--line)] !bg-[var(--paper)] p-4 shadow-[0_30px_60px_-20px_rgba(20,18,43,0.5)]" style={{ backgroundColor: "var(--paper)" }}>
          <div className="flex items-start gap-3.5">
            <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0 animate-spin" aria-hidden="true"><circle cx="18" cy="18" r="14" fill="none" stroke="var(--line)" strokeWidth="3.5" /><circle cx="18" cy="18" r="14" fill="none" stroke="var(--accent)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray="30 100" /></svg>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold">Recovering {rec.ids.length} {rec.ids.length === 1 ? "artifact" : "artifacts"}…</p>
              <p className="mt-0.5 text-[12px] text-[var(--mute)]">Copying artifacts and registering for composition reuse.</p>
              <div className="mt-2.5 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--line)]"><div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-[width] duration-[1200ms] ease-out" style={{ width: `${Math.max(6, pct)}%` }} /></div>
                <span className="text-[11.5px] font-medium tabular-nums text-[var(--mute)]">{pct}% ({Math.min(rec.done, rec.ids.length)} of {rec.ids.length})</span>
              </div>
            </div>
            <button type="button" onClick={() => { setRec(null); say("Recovery cancelled"); }} aria-label="Cancel recovery" title="Cancel recovery" className={`grid h-7 w-7 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}><X className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {toast && (
        <div role="status" className="cr-toast fixed left-1/2 top-4 z-[80] flex items-center gap-2 rounded-full bg-[#14122B] py-2 pl-3.5 pr-4 text-[12.5px] font-medium text-white shadow-2xl ring-1 ring-white/10">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />{toast}
        </div>
      )}
    </div>
  );
}