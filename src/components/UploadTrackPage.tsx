"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Check,
  ChevronDown,
  Clock,
  FileAudio,
  FileText,
  HardDrive,
  Headphones,
  Info,
  Loader2,
  Music2,
  Pencil,
  UploadCloud,
  X,
  type LucideIcon,
} from "lucide-react";

/* ────────────────────────────── Public types ────────────────────────────── */

export interface UploadStyleOption {
  id: string;
  name: string;
  active: boolean;
}

export interface NewTrackInput {
  styleId: string;
  code: string;
  title: string;
  description: string;
  bpm: number;
  key: string;
  loopable: boolean;
  licenceType: string;
  attribution: string;
  reference: string;
  commercialUse: boolean;
  durationSec: number;
  /** The original file, so you can send it to your upload endpoint. */
  file: File;
}

interface AudioMeta {
  duration: number;
  channels: number;
  sampleRate: number;
}

/* ────────────────────────────── Config ────────────────────────────── */

const KEYS = ["C Minor", "C Major", "A Minor", "F Major", "D Major", "G Minor", "E Minor", "B♭ Major"];
const LICENCE_TYPES = ["Royalty Free", "Licensed", "Creative Commons"];
const EXTENSIONS = ["mp3", "wav", "m4a", "aac", "flac"];
const MAX_MB = 50;

const STEPS = [
  { label: "Audio file", sub: "Upload instrumental audio", title: "Audio file", desc: "Upload the original instrumental track (no vocals)." },
  { label: "Track details", sub: "Metadata and musical properties", title: "Track details", desc: "Describe the track so it is matched to the right style." },
  { label: "Licence", sub: "Commercial use and rights", title: "Licence", desc: "Record how this track may be used commercially." },
  { label: "Review", sub: "Confirm and create", title: "Review", desc: "Confirm the details before creating the track." },
];

const SUBMIT_STAGES = ["Uploading audio file…", "Registering track metadata…", "Preparing audio for composition…"];

const mono = "font-mono";
const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40";
const panel =
  "rounded-md border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(30,27,75,0.04)] dark:border-white/[0.08] dark:bg-[#0A0F1E]";
const inputCls =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200";
const btnPrimary = `inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-violet-500 to-violet-600 px-5 text-[13px] font-medium text-white shadow-[0_8px_20px_-8px_rgba(124,58,237,0.7)] transition hover:from-violet-500 hover:to-violet-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none ${focusRing}`;
const btnSecondary = `inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-[13px] font-medium text-slate-700 transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-50 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 dark:hover:bg-white/[0.06] ${focusRing}`;

const CSS = `
@keyframes ut-rise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
.ut-rise{opacity:0;animation:ut-rise .55s cubic-bezier(.22,1,.36,1) forwards;animation-delay:var(--d,0ms)}
@keyframes ut-pop{from{opacity:0;transform:translateY(6px) scale(.98)}to{opacity:1;transform:none}}
.ut-pop{animation:ut-pop .2s cubic-bezier(.22,1,.36,1) both}
@keyframes ut-indet{0%{transform:translateX(-100%)}100%{transform:translateX(320%)}}
.ut-indet{animation:ut-indet 1.2s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){.ut-rise,.ut-pop{animation:none;opacity:1}.ut-indet{animation:none}}
`;

/* ────────────────────────────── Helpers ────────────────────────────── */

const fmtMB = (bytes: number) => `${(bytes / 1048576).toFixed(2)} MB`;
const fmtClock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const extOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
const prettify = (name: string) => name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();

/* ────────────────────────────── Small controls ────────────────────────────── */

type Option = { value: string; label: string };

function Select({
  id,
  value,
  onChange,
  options,
  placeholder = "Select…",
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: Option[];
  placeholder?: string;
}) {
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
  const choose = (o: Option) => {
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
      <button
        ref={triggerRef}
        id={id}
        type="button"
        onClick={() => (open ? setOpen(false) : openList())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        className={`${inputCls} flex cursor-pointer items-center justify-between gap-2 text-left`}
      >
        <span className={`truncate ${selected ? "" : "text-slate-400"}`}>{selected?.label ?? placeholder}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className="ut-pop absolute left-0 top-full z-30 mt-1.5 max-h-64 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.3)] dark:border-white/[0.08] dark:bg-[#0F1526]"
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

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-300 ${focusRing} ${checked ? "bg-violet-600" : "bg-slate-300 dark:bg-slate-700"}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] ${checked ? "translate-x-5" : ""}`}
      />
    </button>
  );
}

function Field({ label, htmlFor, hint, children }: { label: string; htmlFor?: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[12px] font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[11.5px] text-slate-400">{hint}</p>}
    </div>
  );
}

function ToggleRow({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/80 px-4 py-3 dark:border-white/[0.08]">
      <div>
        <p className="text-[13px] font-medium text-slate-800 dark:text-slate-200">{label}</p>
        <p className="text-[12px] text-slate-400">{hint}</p>
      </div>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

/* ────────────────────────────── Stepper ────────────────────────────── */

function Stepper({ step, onStep }: { step: number; onStep: (i: number) => void }) {
  return (
    <nav aria-label="Upload progress" className={`${panel} ut-rise overflow-x-auto px-2`} style={{ ["--d" as string]: "60ms" }}>
      <ol className="flex min-w-[640px] items-stretch">
        {STEPS.map((s, i) => {
          const done = i < step;
          const current = i === step;
          return (
            <li key={s.label} className="flex flex-1 items-center">
              <button
                type="button"
                disabled={i > step}
                onClick={() => onStep(i)}
                aria-current={current ? "step" : undefined}
                className={`group relative flex w-full items-center gap-3 px-4 py-4 text-left transition-colors ${focusRing} disabled:cursor-default`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold tabular-nums transition-all duration-300 ${
                    current
                      ? "bg-violet-600 text-white shadow-[0_8px_18px_-6px_rgba(124,58,237,0.7)]"
                      : done
                      ? "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300"
                      : "border border-slate-200 bg-white text-slate-400 dark:border-white/[0.1] dark:bg-transparent"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" strokeWidth={2.6} /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={`block text-[14px] font-light ${current || done ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400"}`}>{s.label}</span>
                  <span className="block truncate font-light text-[12px] text-slate-400">{s.sub}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-4 bottom-0 h-[2px] origin-left rounded-full bg-violet-600 transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${current ? "scale-x-100" : "scale-x-0"}`}
                />
              </button>
              {i < STEPS.length - 1 && (
                <span aria-hidden="true" className={`h-px w-10 shrink-0 transition-colors duration-500 ${done ? "bg-violet-300" : "bg-slate-200 dark:bg-white/10"}`} />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ────────────────────────────── Page ────────────────────────────── */

export function UploadTrackPage({
  styles,
  nextCode,
  onClose,
  onCreate,
}: {
  styles: UploadStyleOption[];
  nextCode: (styleId: string) => string;
  onClose: () => void;
  onCreate: (d: NewTrackInput) => void | Promise<unknown>;
}) {
  const [step, setStep] = useState(0);

  // Step 1: audio file
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [drag, setDrag] = useState(false);
  const [meta, setMeta] = useState<AudioMeta | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const done = !!file && progress >= 100;

  // Step 2: track details
  const [styleId, setStyleId] = useState(styles.find((s) => s.active)?.id ?? styles[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [bpm, setBpm] = useState("100");
  const [key, setKey] = useState(KEYS[0]);
  const [loopable, setLoopable] = useState(true);

  // Step 3: licence
  const [licenceType, setLicenceType] = useState(LICENCE_TYPES[0]);
  const [attribution, setAttribution] = useState("");
  const [reference, setReference] = useState("");
  const [commercialUse, setCommercialUse] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (!submitting) return;
    const id = window.setInterval(() => setStage((s) => (s + 1) % SUBMIT_STAGES.length), 2200);
    return () => window.clearInterval(id);
  }, [submitting]);

  const finalCode = code || nextCode(styleId);
  const styleName = styles.find((s) => s.id === styleId)?.name ?? "—";
  const bpmNum = Number(bpm);
  const bpmValid = bpmNum >= 40 && bpmNum <= 240;

  // Step-1 progress mirrors the real file analysis (duration/channels/sample rate).
  // The actual upload happens on the final step via onCreate.

  // Read real duration, channels and sample rate from the file in the browser.
  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    void (async () => {
      setAnalysing(true);
      setMeta(null);
      setProgress(35);
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) throw new Error("No AudioContext");
        const ctx = new Ctx();
        const buf = await ctx.decodeAudioData(await file.arrayBuffer());
        void ctx.close();
        if (!cancelled) setMeta({ duration: buf.duration, channels: buf.numberOfChannels, sampleRate: buf.sampleRate });
      } catch {
        if (!cancelled) setMeta(null);
      } finally {
        if (!cancelled) {
          setAnalysing(false);
          setProgress(100);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [file]);

  const pick = (f?: File | null) => {
    if (!f) return;
    if (!EXTENSIONS.includes(extOf(f.name))) {
      setFileError("Unsupported format. Use MP3, WAV, M4A, AAC or FLAC.");
      return;
    }
    if (f.size > MAX_MB * 1048576) {
      setFileError(`That file is larger than ${MAX_MB} MB.`);
      return;
    }
    setFileError(null);
    setFile(f);
    setProgress(0);
    if (!title) setTitle(prettify(f.name));
  };

  const removeFile = () => {
    setFile(null);
    setProgress(0);
    setMeta(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  /* ----- step gating ----- */
  const canContinue = [done, !!styleId && title.trim().length > 0 && bpmValid, !!licenceType, true][step];
  const hint =
    step === 0
      ? !file
        ? "Upload an audio file to continue."
        : !done
        ? "Preparing the file…"
        : ""
      : step === 1
      ? !title.trim()
        ? "Enter a title to continue."
        : !bpmValid
        ? "BPM must be between 40 and 240."
        : ""
      : "";

  const next = () => {
    if (!canContinue) return;
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    if (!file || submitting) return;
    setSubmitting(true);
    setStage(0);
    void Promise.resolve(
      onCreate({
        styleId,
        code: finalCode,
        title: title.trim(),
        description: description.trim(),
        bpm: bpmNum,
        key,
        loopable,
        licenceType,
        attribution: attribution.trim(),
        reference: reference.trim(),
        commercialUse,
        durationSec: Math.round(meta?.duration ?? 60),
        file,
      })
    ).finally(() => setSubmitting(false));
  };

  /* ----- guidelines + summary ----- */
  const checks = [
    { label: "Stereo (2 channels) recommended", state: !meta ? "idle" : meta.channels >= 2 ? "ok" : "warn" },
    { label: "Sample rate ≥ 44.1 kHz", state: !meta ? "idle" : meta.sampleRate >= 44100 ? "ok" : "warn" },
    { label: "Duration ≤ 60 seconds", state: !meta ? "idle" : meta.duration <= 60 ? "ok" : "warn" },
  ] as const;

  const pending = analysing ? "Analysing…" : "—";
  const summaryRows: { icon: LucideIcon; label: string; value: string }[] = [
    { icon: FileText, label: "File name", value: file?.name ?? "—" },
    { icon: FileAudio, label: "Format", value: file ? `${extOf(file.name).toUpperCase()} (${file.type || "audio"})` : "—" },
    { icon: HardDrive, label: "File size", value: file ? fmtMB(file.size) : "—" },
    { icon: Clock, label: "Duration", value: meta ? `${fmtClock(meta.duration)} (${meta.duration.toFixed(2)} seconds)` : file ? pending : "—" },
    { icon: Headphones, label: "Channels", value: meta ? `${meta.channels === 1 ? "Mono" : meta.channels === 2 ? "Stereo" : `${meta.channels} channels`} (${meta.channels})` : file ? pending : "—" },
    { icon: Activity, label: "Sample rate", value: meta ? `${meta.sampleRate.toLocaleString("en-US")} Hz` : file ? pending : "—" },
  ];
  const detailRows: { label: string; value: string }[] =
    step > 0
      ? [
          { label: "Style", value: styleName },
          { label: "Title", value: title.trim() || "—" },
          { label: "BPM · Key", value: `${bpm || "—"} · ${key}` },
          ...(step > 1 ? [{ label: "Licence", value: licenceType }] : []),
        ]
      : [];

  const uploaded = file ? Math.min(file.size, (file.size * progress) / 100) : 0;
  const styleOptions = useMemo<Option[]>(() => styles.map((s) => ({ value: s.id, label: s.active ? s.name : `${s.name} (inactive)` })), [styles]);
  const keyOptions = useMemo<Option[]>(() => KEYS.map((k) => ({ value: k, label: k })), []);
  const licenceOptions = useMemo<Option[]>(() => LICENCE_TYPES.map((k) => ({ value: k, label: k })), []);

  return (
    <div className="relative flex min-h-full flex-col bg-[#F7F6FC] dark:bg-transparent">
      <style>{CSS}</style>

      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-6 p-5 sm:p-6">
        {/* Header */}
        <header className="ut-rise flex items-start gap-4">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back to music catalogue"
            className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 active:scale-95 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-300 ${focusRing}`}
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <p className={`text-[11px] uppercase tracking-[0.22em] text-slate-400 ${mono}`}>Music catalogue</p>
            <h1 className="mt-1.5 text-[30px] font-semibold leading-tight tracking-tight text-[#12111F] sm:text-[34px] dark:text-white">
              Upload Music <span className="text-violet-600 dark:text-violet-400">Track</span>
            </h1>
            <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-400">
              Onboard a new instrumental track to the music catalogue. The audio will be analysed and prepared for composition.
            </p>
          </div>
        </header>

        <Stepper step={step} onStep={setStep} />

        {/* Content */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <section className={`${panel} ut-rise p-6 sm:p-7`} style={{ ["--d" as string]: "120ms" }}>
            <h2 className="text-[19px] font-medium tracking-tight">{STEPS[step].title}</h2>
            <p className="mt-1 text-[13px] text-slate-500 dark:text-slate-400">{STEPS[step].desc}</p>

            <div key={step} className="ut-rise mt-6 space-y-5 cursor-pointer">
              {/* ───── Step 1: Audio file ───── */}
              {step === 0 && (
                <>
                  <input ref={inputRef} type="file" accept="audio/*,.mp3,.wav,.m4a,.aac,.flac" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDrag(true);
                    }}
                    onDragLeave={() => setDrag(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDrag(false);
                      pick(e.dataTransfer.files?.[0]);
                    }}
                    className={`cursor-pointer group flex w-full flex-col items-center gap-3.5 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-300 ${focusRing} ${
                      drag
                        ? "scale-[1.01] border-violet-500 bg-violet-50 dark:bg-violet-500/10"
                        : "border-violet-200 bg-violet-50/30 hover:border-violet-400 hover:bg-violet-50/60 dark:border-violet-400/25 dark:bg-white/[0.02]"
                    }`}
                  >
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 transition-transform duration-300 group-hover:-translate-y-1 dark:bg-violet-500/15 dark:text-violet-300">
                      {file ? <Music2 className="h-7 w-7" /> : <UploadCloud className="h-7 w-7" />}
                    </span>
                    <span className="text-[17px] font-light tracking-tight">
                      Drop an audio file here or <span className="text-violet-500 dark:text-violet-300">browse</span>
                    </span>
                    <span className="space-y-1 text-[12.5px] text-slate-500 dark:text-slate-400">
                      <span className="block">Supported formats: MP3, WAV, M4A, AAC, FLAC</span>
                      <span className="block">Maximum file size: {MAX_MB} MB &nbsp;•&nbsp; Recommended duration: ≤ 60 seconds</span>
                    </span>
                  </button>

                  {fileError && (
                    <p role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {fileError}
                    </p>
                  )}

                  {file && (
                    <div className="ut-pop rounded-2xl border border-slate-200/80 p-4 dark:border-white/[0.08]">
                      <div className="flex items-center gap-3.5">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                          <Music2 className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-semibold" title={file.name}>{file.name}</p>
                          <p className="mt-0.5 text-[12px] text-slate-400">
                            {extOf(file.name).toUpperCase()} &nbsp;•&nbsp; {fmtMB(file.size)}
                            {meta && <> &nbsp;•&nbsp; {fmtClock(meta.duration)}</>}
                          </p>
                        </div>
                        <button type="button" onClick={removeFile} aria-label="Remove file" className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] ${focusRing}`}>
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-[12px]">
                        {done ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400"><Check className="h-3.5 w-3.5" strokeWidth={2.6} />Ready to continue</span>
                        ) : analysing ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-violet-600 dark:text-violet-300"><Loader2 className="h-3.5 w-3.5 animate-spin" />Analysing audio…</span>
                        ) : (
                          <span className="font-medium text-violet-600 dark:text-violet-300">Preparing file… {Math.round(progress)}%</span>
                        )}
                        <span className="tabular-nums text-slate-400">{fmtMB(uploaded)} / {fmtMB(file.size)}</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
                        <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-violet-600 transition-[width] duration-200" style={{ width: `${progress}%` }} />
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3.5 rounded-2xl bg-violet-50/70 p-4 dark:bg-violet-500/[0.07]">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
                    <div>
                      <p className="text-[13px] font-medium">Audio guidelines</p>
                      <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1.5 text-[12.5px] text-slate-600 dark:text-slate-300">
                        <li>High-quality instrumental (no vocals)</li>
                        {checks.map((c) => (
                          <li key={c.label} className="inline-flex items-center gap-1.5">
                            {c.state === "warn" ? (
                              <AlertCircle className="h-3.5 w-3.5 text-amber-500" />
                            ) : (
                              <Check className={`h-3.5 w-3.5 ${c.state === "ok" ? "text-emerald-500" : "text-slate-300 dark:text-slate-600"}`} strokeWidth={2.6} />
                            )}
                            {c.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </>
              )}

              {/* ───── Step 2: Track details ───── */}
              {step === 1 && (
                <>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <Field label="Music style" htmlFor="ut-style">
                      <Select
                        id="ut-style"
                        value={styleId}
                        onChange={(v) => {
                          setStyleId(v);
                          setCode("");
                        }}
                        options={styleOptions}
                        placeholder="Choose a style"
                      />
                    </Field>
                    <Field label="Track code" htmlFor="ut-code" hint="Generated from the style. Edit it if you need a different code.">
                      <input id="ut-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, "_"))} placeholder={nextCode(styleId)} className={`${inputCls} ${mono}`} />
                    </Field>
                  </div>
                  <Field label="Title" htmlFor="ut-title">
                    <input id="ut-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Afrobeats Instrumental 004" className={inputCls} />
                  </Field>
                  <Field label="Description" htmlFor="ut-desc" hint="Optional. A short note for admins.">
                    <textarea id="ut-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Upbeat instrumental for personalised voice and music composition." className={`${inputCls} h-auto resize-none py-2.5`} />
                  </Field>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <Field label="BPM" htmlFor="ut-bpm" hint="Between 40 and 240.">
                      <input id="ut-bpm" inputMode="numeric" value={bpm} onChange={(e) => setBpm(e.target.value.replace(/\D/g, "").slice(0, 3))} className={inputCls} />
                    </Field>
                    <Field label="Musical key" htmlFor="ut-key">
                      <Select id="ut-key" value={key} onChange={setKey} options={keyOptions} />
                    </Field>
                  </div>
                  <ToggleRow label="Loopable" hint="The track can repeat seamlessly for longer compositions." checked={loopable} onChange={setLoopable} />
                </>
              )}

              {/* ───── Step 3: Licence ───── */}
              {step === 2 && (
                <>
                  <Field label="Licence type" htmlFor="ut-licence">
                    <Select id="ut-licence" value={licenceType} onChange={setLicenceType} options={licenceOptions} />
                  </Field>
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <Field label="Attribution" htmlFor="ut-attr" hint="Optional. Who should be credited.">
                      <input id="ut-attr" value={attribution} onChange={(e) => setAttribution(e.target.value)} placeholder="e.g. Kiravale" className={inputCls} />
                    </Field>
                    <Field label="Licence reference" htmlFor="ut-ref" hint="Optional. A link to the licence document.">
                      <input id="ut-ref" type="url" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="https://" className={`${inputCls} ${mono}`} />
                    </Field>
                  </div>
                  <ToggleRow label="Commercial use allowed" hint="Required for the track to be used in NameTune, SmartBiz and BdayHype." checked={commercialUse} onChange={setCommercialUse} />
                  <div className="flex gap-3.5 rounded-2xl bg-violet-50/70 p-4 text-[12.5px] leading-relaxed text-slate-600 dark:bg-violet-500/[0.07] dark:text-slate-300">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
                    New tracks start as unverified. A licence must be verified before the track can be activated.
                  </div>
                </>
              )}

              {/* ───── Step 4: Review ───── */}
              {step === 3 && (
                <>
                  {(
                    [
                      { title: "Audio file", at: 0, rows: [["File name", file?.name ?? "—"], ["Size", file ? fmtMB(file.size) : "—"], ["Duration", meta ? fmtClock(meta.duration) : "—"]] },
                      { title: "Track details", at: 1, rows: [["Style", styleName], ["Track code", finalCode], ["Title", title.trim()], ["BPM", bpm], ["Musical key", key], ["Loopable", loopable ? "Yes" : "No"], ["Description", description.trim() || "—"]] },
                      { title: "Licence", at: 2, rows: [["Licence type", licenceType], ["Commercial use", commercialUse ? "Allowed" : "Not allowed"], ["Attribution", attribution.trim() || "—"], ["Reference", reference.trim() || "—"]] },
                    ] as { title: string; at: number; rows: [string, string][] }[]
                  ).map((sec) => (
                    <div key={sec.title} className="rounded-2xl border border-slate-200/80 p-5 dark:border-white/[0.08]">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[14px] font-semibold">{sec.title}</h3>
                        <button type="button" onClick={() => setStep(sec.at)} className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[12px] font-medium text-violet-600 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-violet-500/10 ${focusRing}`}>
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                      </div>
                      <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
                        {sec.rows.map(([k, v]) => (
                          <div key={k} className="min-w-0">
                            <dt className="text-[12px] text-slate-400">{k}</dt>
                            <dd className="mt-0.5 break-words text-[13px] font-medium">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                  <div className="flex gap-3.5 rounded-2xl bg-violet-50/70 p-4 text-[12.5px] leading-relaxed text-slate-600 dark:bg-violet-500/[0.07] dark:text-slate-300">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
                    After you create the track it is analysed and prepared for composition. It stays inactive until its licence is verified.
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Track summary */}
          <aside className={`${panel} ut-rise p-6 sm:p-7 xl:sticky xl:top-6 xl:self-start`} style={{ ["--d" as string]: "180ms" }} aria-label="Track summary">
            <h2 className="text-[19px] font-medium tracking-tight">Track summary</h2>
            <p className="mt-1 text-[13px] text-slate-500 font-light dark:text-slate-400">A quick overview of the track you are uploading.</p>

            <div className="mt-5 flex h-28 items-center justify-center rounded-2xl bg-violet-50/70 dark:bg-violet-500/[0.07]">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                <AudioLines className="h-8 w-8" />
              </span>
            </div>

            <dl className="mt-5 divide-y divide-slate-100 dark:divide-white/[0.06]">
              {summaryRows.map((r) => (
                <div key={r.label} className="flex items-center gap-3 py-3 text-[13px]">
                  <r.icon className="h-4 w-4 shrink-0 text-slate-400" />
                  <dt className="w-24 shrink-0 text-slate-500 dark:text-slate-400">{r.label}</dt>
                  <dd className="min-w-0 flex-1 truncate text-right font-medium" title={r.value}>{r.value}</dd>
                </div>
              ))}
              {detailRows.map((r) => (
                <div key={r.label} className="flex items-center gap-3 py-3 pl-7 text-[13px]">
                  <dt className="w-24 shrink-0 text-slate-500 dark:text-slate-400">{r.label}</dt>
                  <dd className="min-w-0 flex-1 truncate text-right font-medium" title={r.value}>{r.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-4 flex gap-3 rounded-xl bg-violet-50/70 p-3.5 text-[12.5px] leading-relaxed text-slate-600 dark:bg-violet-500/[0.07] dark:text-slate-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
              {step === 0
                ? "Track details (style, title, BPM, key, etc.) and licence information will be added in the next steps."
                : "You can review and edit everything on the last step before the track is created."}
            </div>
          </aside>
        </div>
      </div>

      {/* Footer actions */}
      <div className="sticky bottom-0 z-20 border-t border-slate-200/70 bg-white/90 backdrop-blur dark:border-white/[0.08] dark:bg-[#0A0F1E]/90">
        <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
          <p className="min-h-[18px] text-[12.5px] text-slate-400" aria-live="polite">{hint}</p>
          <div className="flex items-center gap-2.5">
            <button type="button" onClick={onClose} className={btnSecondary}>
              Cancel
            </button>
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)} className={btnSecondary}>
                Back
              </button>
            )}
            <button type="button" onClick={next} disabled={!canContinue || submitting} className={btnPrimary}>
              {step === STEPS.length - 1 ? (submitting ? "Creating…" : "Create track") : "Continue"}
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Processing overlay while the track is being uploaded and prepared */}
      {submitting && (
        <div className="fixed inset-0 z-[90] grid place-items-center bg-[#0B0F1E]/60 p-4 backdrop-blur-sm" role="alertdialog" aria-modal="true" aria-label="Creating track">
          <div className="ut-pop w-[min(420px,100%)] rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-white/10 dark:bg-[#0A0F1E]">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
              <Loader2 className="h-7 w-7 animate-spin" />
            </span>
            <h3 className="mt-4 text-[16px] font-semibold tracking-tight">Creating your track</h3>
            <p className="mt-1 text-[12.5px] text-slate-500 dark:text-slate-400" aria-live="polite">{SUBMIT_STAGES[stage]}</p>
            {file && <p className="mt-3 truncate font-mono text-[11px] text-slate-400" title={file.name}>{file.name}</p>}
            <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10" role="progressbar" aria-label="Upload in progress">
              <div className="ut-indet h-full w-1/3 rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500" />
            </div>
            <p className="mt-3 text-[11.5px] text-slate-400">This can take a moment for larger files. Please keep this page open.</p>
          </div>
        </div>
      )}
    </div>
  );
}