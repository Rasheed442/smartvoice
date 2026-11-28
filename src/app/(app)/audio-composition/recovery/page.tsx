"use client";

/*
  Source Artifact Recovery: same compact Studio language as the other composition pages.
  · Recover a AI_GENERATED_SPEECH artifact by its generation job ID via POST /source-artifacts/recover
  · Recovered artifacts accumulate in a list with inline real-audio preview, copy-to-clipboard and download
  · Indigo / violet + slate palette, light and dark (`.dark`) via CSS variables
*/

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check, CheckCircle2, Clock, Copy, Database, Download, Headphones, Info, Loader2, MoreHorizontal, Pause, Play,
  RefreshCw, Search, Volume2, VolumeX, X, type LucideIcon,
} from "lucide-react";

import { useRecoverSourceArtifact } from "@/hooks/use-audio-composition";
import { useCanMutate } from "@/hooks/use-permissions";
import type { RecoveredArtifact } from "@/types/audio-composition";

/* ───────── Tokens ───────── */
const focus = "outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50";
const soft = (v: string, pct = 12) => `color-mix(in srgb, var(${v}) ${pct}%, transparent)`;
const card = "rounded-2xl border border-[var(--line)] bg-[var(--paper)] shadow-[0_1px_2px_rgba(30,27,75,0.04)]";
const fieldBase = "w-full rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[12.5px] transition placeholder:text-[var(--mute)] hover:border-[var(--mute)]/40 focus:border-[var(--accent)] focus:ring-4 focus:ring-[var(--accent)]/10";
const primaryBtn = `inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-b from-indigo-500 to-indigo-600 px-4 text-[12.5px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(79,70,229,0.8)] transition duration-300 hover:-translate-y-px hover:shadow-[0_12px_22px_-8px_rgba(79,70,229,0.9)] active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none disabled:hover:translate-y-0 ${focus}`;

const CSS = `
.cr{--bg:#F7F6FC;--paper:#FFFFFF;--soft:#F4F3FB;--ink:#12111F;--mute:#64748B;--line:#E4E2F0;--accent:#4F46E5;
 --ok:#10B981;--run:#0EA5E9;--bad:#F43F5E;--warn:#D97706;
 background:var(--bg);color:var(--ink);font-feature-settings:"tnum" 1}
.dark .cr{--bg:#070B17;--paper:#0B1020;--soft:#11162A;--ink:#F1F5F9;--mute:#94A3B8;--line:#1C2236;--accent:#818CF8;
 --ok:#34D399;--run:#38BDF8;--bad:#FB7185;--warn:#FBBF24}
@keyframes cr-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.cr-in{animation:cr-in .55s cubic-bezier(.22,1,.36,1) backwards}
@keyframes cr-pop{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}
.cr-pop{animation:cr-pop .16s ease both}
@keyframes cr-toast{from{opacity:0;transform:translate(-50%,-12px)}to{opacity:1;transform:translate(-50%,0)}}
.cr-toast{animation:cr-toast .35s cubic-bezier(.22,1,.36,1) both}
@keyframes cr-shimmer{from{background-position:-200px 0}to{background-position:200px 0}}
.cr-skel{background:linear-gradient(90deg,var(--soft) 0,color-mix(in srgb,var(--accent) 9%,var(--soft)) 50%,var(--soft) 100%);background-size:400px 100%;animation:cr-shimmer 1.2s linear infinite}
.cr-line{position:relative}
.cr-line::before{content:"";position:absolute;left:0;top:10px;bottom:10px;width:3px;border-radius:0 3px 3px 0;background:var(--accent);transform:scaleY(0);transition:transform .25s cubic-bezier(.22,1,.36,1)}
.cr-line:hover::before,.cr-line.is-on::before{transform:scaleY(1)}
@media (prefers-reduced-motion: reduce){.cr-in,.cr-pop,.cr-toast{animation:none}.cr-skel{animation:none}}
`;

/* ───────── Helpers ───────── */
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const dur = (ms: number) => {
  const s = ms / 1000;
  return `00:${String(Math.floor(s)).padStart(2, "0")}.${String(Math.round((s % 1) * 1000)).padStart(3, "0")}`;
};
const fmtDate = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
};
const fmtSize = (bytes: number) => {
  if (!bytes) return "—";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
};

function CopyBtn({ text, label, onCopy }: { text: string; label: string; onCopy: (t: string, m: string) => void }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" aria-label={`Copy ${label}`} title={`Copy ${label}`} onClick={(e) => { e.stopPropagation(); onCopy(text, `${label} copied`); setDone(true); window.setTimeout(() => setDone(false), 1300); }} className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-[var(--mute)] transition hover:bg-[var(--soft)] hover:text-[var(--ink)] ${focus}`}>
      {done ? <Check className="h-3.5 w-3.5 text-[var(--ok)]" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

/* Real audio preview backed by the artifact's mediaUrl. */
function InlinePlayer({ src, seconds, fileName, onDownload }: { src: string; seconds: number; fileName: string; onDownload: () => void }) {
  const [playing, setPlaying] = useState(false);
  const [p, setP] = useState(0);
  const [durSec, setDurSec] = useState(seconds);
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => { audioRef.current?.pause(); audioRef.current = null; }, []);
  useEffect(() => { if (audioRef.current) audioRef.current.playbackRate = speed; }, [speed]);
  useEffect(() => { if (audioRef.current) audioRef.current.muted = muted; }, [muted]);

  const ensureAudio = () => {
    if (audioRef.current) return audioRef.current;
    const a = new Audio(src);
    a.addEventListener("timeupdate", () => setP(a.duration ? a.currentTime / a.duration : 0));
    a.addEventListener("loadedmetadata", () => { if (a.duration && isFinite(a.duration)) setDurSec(a.duration); });
    a.addEventListener("ended", () => { setPlaying(false); setP(0); a.currentTime = 0; });
    audioRef.current = a;
    return a;
  };

  const toggle = () => {
    const a = ensureAudio();
    if (a.paused) {
      a.playbackRate = speed;
      a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      a.pause();
      setPlaying(false);
    }
  };

  const seek = (frac: number) => {
    const a = audioRef.current;
    const c = Math.min(0.99, Math.max(0, frac));
    if (a?.duration) a.currentTime = c * a.duration;
    setP(c);
  };

  const ic = `grid h-6 w-6 shrink-0 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--paper)] hover:text-[var(--ink)] ${focus}`;
  const speeds = [1, 1.25, 1.5, 0.75];
  return (
    <div className="flex max-w-[420px] items-center gap-2 rounded-full bg-[var(--soft)] py-1 pl-1 pr-2 ring-1 ring-inset ring-[var(--line)]" onClick={(e) => e.stopPropagation()}>
      <button type="button" onClick={toggle} aria-label={playing ? "Pause preview" : `Play ${fileName}`} className={`grid h-6 w-6 shrink-0 place-items-center rounded-full bg-gradient-to-b from-indigo-500 to-indigo-600 text-white transition active:scale-90 ${focus}`}>{playing ? <Pause className="h-3 w-3 fill-current" /> : <Play className="ml-px h-3 w-3 fill-current" />}</button>
      <span className="w-[56px] shrink-0 text-[10.5px] tabular-nums text-[var(--mute)]">{mmss(p * durSec)} / {mmss(durSec)}</span>
      <div className="relative h-4 min-w-[48px] flex-1 cursor-pointer" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); seek((e.clientX - r.left) / r.width); }} role="slider" aria-label="Seek" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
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
export default function SourceArtifactRecoveryPage() {
  const recover = useRecoverSourceArtifact();
  const canMutate = useCanMutate();
  const [jobId, setJobId] = useState("");
  const [results, setResults] = useState<RecoveredArtifact[]>([]);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [q, setQ] = useState("");
  const [banner, setBanner] = useState(true);
  const [toast, setToast] = useState("");

  const say = (m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? "" : t)), 2400); };
  const copy = async (text: string, msg: string) => { try { await navigator.clipboard.writeText(text); say(msg); } catch { say("Couldn't copy"); } };

  const submit = async () => {
    const id = jobId.trim();
    if (!id || recover.isPending || !canMutate) return;
    try {
      const r = await recover.mutateAsync({ generationJobId: id });
      setResults((prev) => (prev.some((x) => x.artifactId === r.artifactId) ? prev : [r, ...prev]));
      setOpen((s) => new Set(s).add(r.artifactId));
      setJobId("");
      say("Artifact recovered");
    } catch {
      say("Recovery failed — check the generation job ID");
    }
  };

  const download = (a: RecoveredArtifact) => {
    const link = document.createElement("a");
    link.href = a.mediaUrl;
    link.download = a.mediaFileName || `${a.artifactId}.${a.fileFormat?.toLowerCase() || "wav"}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    say("Download started");
  };

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return results;
    return results.filter((a) =>
      [a.artifactId, a.generationJobId, a.conversationId, a.checksumSha256, a.mediaFileName, a.productCode]
        .some((v) => v?.toLowerCase().includes(needle)));
  }, [results, q]);

  const togglePreview = (id: string) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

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
                <p className="mt-0.5 max-w-[110ch] text-[12.5px] leading-relaxed text-[var(--mute)]">Enter a generation job ID to recover its previously generated AI_GENERATED_SPEECH audio artifact so it can be reused as source audio for new music compositions. Recovered artifacts remain unchanged and are available for selection when creating a new composition job.</p>
              </div>
              <button type="button" onClick={() => setBanner(false)} aria-label="Dismiss" className={`absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full text-[var(--mute)] transition hover:bg-[var(--paper)] hover:text-[var(--ink)] ${focus}`}><X className="h-4 w-4" /></button>
            </div>
          </div>
        </div>

        {/* Recover form */}
        <section className={`${card} cr-in mt-4 p-4`} style={{ animationDelay: "100ms" }} aria-label="Recover artifact">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="min-w-0 flex-1">
              <p className="mb-1 text-[12px] font-medium text-[var(--mute)]">Generation Job ID</p>
              <label className="relative block">
                <span className="sr-only">Generation job ID</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--mute)]" />
                <input
                  value={jobId}
                  onChange={(e) => setJobId(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void submit()}
                  placeholder="e.g. 9ff906be-f5ac-4e06-8ce7-9943937b2466"
                  className={`${fieldBase} h-10 pl-9 pr-3 font-mono text-[12.5px] ${focus}`}
                />
              </label>
              {recover.isError && (
                <p className="mt-1.5 text-[12px] text-[var(--bad)]">{recover.error instanceof Error ? recover.error.message : "Recovery failed — check the generation job ID"}</p>
              )}
            </div>
            <button type="button" onClick={() => void submit()} disabled={!jobId.trim() || recover.isPending || !canMutate} title={!canMutate ? "You don't have permission to recover artifacts" : undefined} className={primaryBtn}>
              {recover.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              Recover Artifact
            </button>
          </div>
        </section>

        {/* Results */}
        <section className={`${card} cr-in mt-4`} style={{ animationDelay: "160ms" }} aria-label="Recovered artifacts">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3">
            <div className="flex flex-wrap items-center gap-3 text-[12.5px]">
              <span className="font-medium">{results.length} recovered {results.length === 1 ? "artifact" : "artifacts"}</span>
            </div>
            <label className="relative block w-full sm:w-[280px]">
              <span className="sr-only">Search recovered artifacts</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--mute)]" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by ID, checksum, product…" className={`${fieldBase} h-9 pl-9 pr-3 ${focus}`} />
            </label>
          </div>

          {rows.length === 0 ? (
            <div className="grid place-items-center px-6 py-14 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-2xl" style={{ background: soft("--accent", 12), color: "var(--accent)" }}><Database className="h-5 w-5" /></span>
              <p className="mt-3 text-[14px] font-semibold">{results.length ? "No artifacts match" : "No artifacts recovered yet"}</p>
              <p className="mt-1 text-[12.5px] text-[var(--mute)]">{results.length ? "Try a different search." : "Enter a generation job ID above to recover its speech artifact."}</p>
            </div>
          ) : (
            <ul className="divide-y divide-[var(--line)]">
              {rows.map((a, i) => {
                const prev = open.has(a.artifactId);
                const idEl = (
                  <span className="flex items-start gap-1">
                    <span title={a.artifactId} className="break-all font-mono text-[11.5px] font-medium leading-snug text-[var(--accent)]">{a.artifactId}</span>
                    <CopyBtn text={a.artifactId} label="Artifact ID" onCopy={copy} />
                  </span>
                );
                const metaEl = (
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]">
                    <span className="font-medium">{a.mediaFileName || "audio"}</span>
                    <span className="rounded-md px-2 py-0.5 font-mono text-[11px] font-medium" style={{ background: soft("--accent", 12), color: "var(--accent)" }}>{a.productCode}</span>
                    <span className="text-[var(--mute)]">{a.fileFormat?.toUpperCase()}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-[var(--mute)]"><Clock className="h-3 w-3" />{dur(a.durationMs)}</span>
                    <span className="tabular-nums text-[var(--mute)]">{fmtSize(a.mediaSize)}</span>
                    <span className="tabular-nums text-[var(--mute)]">{a.sampleRate ? `${(a.sampleRate / 1000).toFixed(1)} kHz` : ""}{a.channels ? ` · ${a.channels}ch` : ""}</span>
                  </div>
                );
                const sumEl = a.checksumSha256 ? (
                  <span className="flex items-center gap-1">
                    <span title={a.checksumSha256} className="truncate font-mono text-[11.5px] text-[var(--mute)]">{a.checksumSha256.slice(0, 20)}…</span>
                    <CopyBtn text={a.checksumSha256} label="Checksum" onCopy={copy} />
                  </span>
                ) : null;
                const textEl = (
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-[12px]">
                      <span className="text-[var(--mute)]">Generation job</span>
                      <span className="flex min-w-0 items-center gap-1">
                        <span title={a.generationJobId} className="truncate font-mono text-[11.5px] text-[var(--accent)]">{a.generationJobId}</span>
                        <CopyBtn text={a.generationJobId} label="Generation job ID" onCopy={copy} />
                      </span>
                    </div>
                    <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${prev ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}><div className="overflow-hidden"><div className="pt-1.5"><InlinePlayer src={a.mediaUrl} seconds={a.durationMs / 1000} fileName={a.mediaFileName || a.artifactId} onDownload={() => download(a)} /></div></div></div>
                    <button type="button" onClick={() => togglePreview(a.artifactId)} aria-expanded={prev} className={`mt-1 inline-flex items-center gap-1 rounded text-[11.5px] font-medium text-[var(--accent)] hover:underline ${focus}`}><Headphones className="h-3 w-3" />{prev ? "Hide preview" : "Preview audio"}</button>
                  </div>
                );
                const dateEl = <span className="block text-[12px] leading-snug tabular-nums">{fmtDate(a.createdAt).slice(0, 10)}<span className="block text-[var(--mute)]">{fmtDate(a.createdAt).slice(11)}</span></span>;
                const menuEl = (
                  <RowMenu label={`Actions for ${a.artifactId}`} items={[
                    { label: "Copy artifact ID", icon: Copy, run: () => copy(a.artifactId, "Artifact ID copied") },
                    { label: "Copy generation job ID", icon: Copy, run: () => copy(a.generationJobId, "Generation job ID copied") },
                    { label: "Copy checksum", icon: Copy, run: () => copy(a.checksumSha256, "Checksum copied"), disabled: !a.checksumSha256 },
                    { label: "Copy conversation ID", icon: Copy, run: () => copy(a.conversationId, "Conversation ID copied"), disabled: !a.conversationId },
                    { label: "Download audio", icon: Download, run: () => download(a) },
                  ]} />
                );
                return (
                  <li key={a.artifactId} className={`cr-line cr-in grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 px-4 py-3 transition-colors duration-200 hover:bg-[var(--soft)]/70`} style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                    <div className="pt-0.5"><span className="mt-1 grid h-[18px] w-[18px] place-items-center rounded-[5px] border border-[var(--ok)] bg-[var(--ok)] text-white"><Check className="h-3 w-3" strokeWidth={3} /></span></div>

                    {/* Compact layout */}
                    <div className="min-w-0 space-y-1.5">
                      {idEl}
                      {metaEl}
                      {textEl}
                      <div className="max-w-[300px]">{sumEl}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-medium" style={{ background: soft("--ok", 13), color: "var(--ok)" }}>
                        <CheckCircle2 className="h-3.5 w-3.5" />Recovered
                      </span>
                      <div className="text-right">{dateEl}</div>
                      {menuEl}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {toast && (
        <div role="status" className="cr-toast fixed left-1/2 top-4 z-[80] flex items-center gap-2 rounded-full bg-[#14122B] py-2 pl-3.5 pr-4 text-[12.5px] font-medium text-white shadow-2xl ring-1 ring-white/10">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />{toast}
        </div>
      )}
    </div>
  );
}
