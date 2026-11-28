"use client";

import { Icon } from "@/components/Icon";

const card =
  "rounded-md border border-slate-200/70 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_30px_-18px_rgba(99,102,241,0.12)] " +
  "dark:border-white/[0.08] dark:bg-[#060A17]/90 dark:backdrop-blur-sm dark:shadow-none dark:ring-1 dark:ring-inset dark:ring-white/[0.03]";

export default function SourceArtifactRecoveryPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <header>
        <h1 className="text-[20px] font-light text-slate-900 dark:text-white">Source Artifact Recovery</h1>
        <p className="mt-1 text-[12px] text-slate-400 dark:text-slate-500">
          Recover and verify source audio artifacts.
        </p>
      </header>

      <div className={`${card} p-8`}>
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="relative mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50/80 ring-1 ring-inset ring-indigo-500/15 dark:bg-indigo-500/10 dark:ring-indigo-400/20">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl blur-lg opacity-40 dark:opacity-30"
              style={{ background: "#6366F1" }}
            />
            <span className="relative text-indigo-500">
              <Icon name="refresh" className="h-5 w-5" strokeWidth={1.7} />
            </span>
          </div>
          <h2 className="text-[16px] font-light text-slate-800 dark:text-slate-200">Source Artifact Recovery</h2>
          <p className="mt-2 max-w-lg text-[12px] leading-relaxed text-slate-400 dark:text-slate-500">
            This page will allow you to recover and verify source audio artifacts from the composition pipeline. Feature coming soon.
          </p>
        </div>
      </div>
    </div>
  );
}
