/*
 * MusicLoader: a spectrum-analyzer style loading indicator.
 * Eleven fine bars shaped like a waveform lens, floating peak caps that trail each bar,
 * a light that travels across the bars, a scan dot gliding along the baseline, a faint
 * reflection beneath, and a breathing two-tone glow. Pure CSS animation, no JS.
 *
 * Same API as before: <MusicLoader label="Loading" className="" />
 */

import type { CSSProperties } from "react";

const H = 56; // bar field height in px

/* Heights follow a centred envelope; colour moves indigo → violet → teal → violet → indigo. */
const SHAPE = [30, 44, 60, 76, 92, 100, 88, 70, 56, 42, 30];
const DUR = [1.05, 0.85, 1.2, 0.78, 1.1, 0.92, 1.18, 0.82, 1.0, 1.14, 0.9];
const TONES: [string, string][] = [
  ["#818CF8", "#6366F1"], ["#818CF8", "#6366F1"], ["#A78BFA", "#8B5CF6"], ["#A78BFA", "#8B5CF6"], ["#8EE3D4", "#2DD4BF"], ["#5EEAD4", "#14B8A6"],
  ["#8EE3D4", "#2DD4BF"], ["#A78BFA", "#8B5CF6"], ["#A78BFA", "#8B5CF6"], ["#818CF8", "#6366F1"], ["#818CF8", "#6366F1"],
];

const BARS = SHAPE.map((h, i) => ({
  h,
  d: `${DUR[i]}s`,
  delay: `${(-0.18 - ((i * 0.37) % 1)).toFixed(2)}s`,
  shine: `${(i * 0.13).toFixed(2)}s`,
  from: TONES[i][0],
  to: TONES[i][1],
  bh: Math.round((H * h) / 100),
}));

const CSS = `
@keyframes ml-eq{0%,100%{transform:scaleY(.22)}45%{transform:scaleY(1)}70%{transform:scaleY(.55)}}
@keyframes ml-peak{
  0%,100%{transform:translateY(calc(var(--bh) * -.22 - 5px))}
  45%{transform:translateY(calc(var(--bh) * -1 - 5px))}
  70%{transform:translateY(calc(var(--bh) * -.55 - 5px))}}
@keyframes ml-shine{0%,22%,100%{filter:brightness(1) saturate(1)}8%{filter:brightness(1.55) saturate(1.25)}}
@keyframes ml-glow{0%,100%{opacity:.4;transform:scale(.85)}50%{opacity:.85;transform:scale(1.12)}}
@keyframes ml-scan{0%,100%{left:0}50%{left:calc(100% - 5px)}}
@keyframes ml-dot{0%,80%,100%{transform:translateY(0);opacity:.35}40%{transform:translateY(-3px);opacity:1}}
@keyframes ml-text{from{background-position:120% 0}to{background-position:-120% 0}}

.ml-meter{-webkit-box-reflect:below 3px linear-gradient(to bottom,transparent 52%,rgba(255,255,255,.16))}
.ml-bar{transform-origin:bottom;
  animation:ml-eq var(--d) cubic-bezier(.45,0,.55,1) var(--dl) infinite,
            ml-shine 2.6s ease-in-out var(--sh) infinite}
.ml-cap{animation:ml-peak var(--d) cubic-bezier(.3,0,.5,1) calc(var(--dl) + .07s) infinite}
.ml-glow{animation:ml-glow 2.8s ease-in-out infinite}
.ml-scan{animation:ml-scan 2.4s cubic-bezier(.65,0,.35,1) infinite}
.ml-dot{animation:ml-dot 1.2s ease-in-out infinite}
.ml-label{--ml-c:#94A3B8;--ml-hi:#8B5CF6}
.dark .ml-label,.dark.ml-label{--ml-c:#64748B;--ml-hi:#C4B5FD}
.ml-text{background-image:linear-gradient(100deg,var(--ml-c) 38%,var(--ml-hi) 50%,var(--ml-c) 62%);
  background-size:260% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;
  animation:ml-text 2.8s linear infinite}
.ml-dotc{background:var(--ml-c)}

@media (prefers-reduced-motion:reduce){
  .ml-bar{animation:none;transform:scaleY(.55)}
  .ml-cap{animation:none;transform:translateY(calc(var(--bh) * -.55 - 5px))}
  .ml-glow,.ml-dot,.ml-text{animation:none}
  .ml-scan{animation:none;left:calc(50% - 2.5px)}
  .ml-text{background-position:50% 0}
}
`;

export function MusicLoader({ label = "Loading", className = "" }: { label?: string; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-6 ${className}`} role="status" aria-label={label || "Loading"}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <div className="relative flex flex-col items-center">
        {/* Ambient two-tone glow */}
        <span aria-hidden="true" className="ml-glow pointer-events-none absolute -inset-x-12 -bottom-4 -top-8 rounded-full" style={{ background: "radial-gradient(closest-side, rgba(139,92,246,.32), rgba(99,102,241,.1) 58%, transparent), radial-gradient(closest-side at 50% 80%, rgba(45,212,191,.22), transparent 70%)", filter: "blur(6px)" }} />

        {/* Bars + peak caps */}
        <div className="ml-meter relative flex items-end gap-[4px]" style={{ height: H }}>
          {BARS.map((b, i) => (
            <span key={i} className="relative flex h-full w-[3px] items-end" aria-hidden="true">
              <span
                className="ml-bar block w-full rounded-full"
                style={{
                  height: `${b.h}%`,
                  background: `linear-gradient(180deg, ${b.from}, ${b.to})`,
                  boxShadow: `0 0 10px ${b.to}59`,
                  ["--d" as string]: b.d,
                  ["--dl" as string]: b.delay,
                  ["--sh" as string]: b.shine,
                } as CSSProperties}
              />
              <span
                className="ml-cap absolute bottom-0 left-0 block h-[2px] w-full rounded-full"
                style={{
                  background: b.from,
                  boxShadow: `0 0 6px ${b.from}`,
                  ["--bh" as string]: `${b.bh}px`,
                  ["--d" as string]: b.d,
                  ["--dl" as string]: b.delay,
                } as CSSProperties}
              />
            </span>
          ))}
        </div>

        {/* Baseline with a gliding scan dot */}
        <span aria-hidden="true" className="relative mt-[7px] block h-px w-full rounded-full bg-gradient-to-r from-transparent via-slate-300 to-transparent dark:via-white/25">
          <span className="ml-scan absolute -top-[2px] block h-[5px] w-[5px] rounded-full bg-violet-400" style={{ boxShadow: "0 0 8px 1px rgba(167,139,250,.9)" }} />
        </span>
      </div>

      {label && (
        <span className="ml-label flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.28em]">
          <span className="ml-text">{label}</span>
          <span className="flex items-center gap-[3px]" aria-hidden="true">
            {[0, 0.15, 0.3].map((d) => <span key={d} className="ml-dot ml-dotc inline-block h-[3px] w-[3px] rounded-full" style={{ animationDelay: `${d}s` }} />)}
          </span>
        </span>
      )}
    </div>
  );
}

export default MusicLoader;