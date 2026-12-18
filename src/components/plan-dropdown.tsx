"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

export type PlanDropdownOption = {
  value: string;
  label: string;
};

export function PlanDropdown({
  id,
  value,
  onChange,
  options,
  placeholder = "Select…",
  disabled = false,
  icon,
  triggerClassName = "h-10 w-full",
  ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: PlanDropdownOption[];
  placeholder?: string;
  disabled?: boolean;
  icon?: ReactNode;
  triggerClassName?: string;
  ariaLabel?: string;
}) {
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const open = pos !== null;
  const selected = options.find((o) => o.value === value);

  const openList = () => {
    if (disabled || options.length === 0 || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    setActive(Math.max(options.findIndex((o) => o.value === value), 0));
    setPos({
      top: rect.bottom + 6,
      left: rect.left,
      width: rect.width,
    });
  };

  const closeList = () => setPos(null);

  const choose = (o: PlanDropdownOption) => {
    onChange(o.value);
    closeList();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !listRef.current?.contains(target)) {
        closeList();
      }
    };
    const onScrollOrResize = () => closeList();
    document.addEventListener("mousedown", onDown);
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, true);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize, true);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
    }
  }, [open, active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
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
      closeList();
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
      closeList();
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => (open ? closeList() : openList())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        className={`${triggerClassName} flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 text-left text-[13px] font-light text-slate-700 outline-none transition-all duration-200 hover:border-slate-300 focus:border-violet-500 focus:bg-white focus:shadow-[0_0_0_4px_rgba(139,92,246,0.12)] disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/[0.08] dark:bg-white/[0.03] dark:text-slate-200 dark:hover:border-white/15 dark:focus:border-violet-500 dark:focus:bg-white/[0.05]`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon && <span className="shrink-0">{icon}</span>}
          <span className={`truncate ${selected ? "" : "text-slate-400 dark:text-slate-500"}`}>
            {selected?.label ?? placeholder}
          </span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-180 text-violet-500" : ""
          }`}
        />
      </button>

      {open &&
        pos &&
        createPortal(
          <>
            <style>{`
              @keyframes sv-drop-pop { from { opacity: 0; transform: translateY(-4px) scale(.98); } to { opacity: 1; transform: none; } }
              .sv-drop-pop { animation: sv-drop-pop .16s cubic-bezier(.22,1,.36,1) both; }
              @media (prefers-reduced-motion: reduce) { .sv-drop-pop { animation: none; } }
            `}</style>
            <ul
              ref={listRef}
              id={listId}
              role="listbox"
              style={{
                position: "fixed",
                top: pos.top,
                left: pos.left,
                minWidth: pos.width,
              }}
              className="sv-drop-pop z-[100] max-h-64 max-w-xs overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.28)] dark:border-white/[0.08] dark:bg-[#060A17]"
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
                  className={
                    "flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-[13px] font-light transition-colors duration-150 " +
                    (i === active
                      ? "bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300"
                      : "text-slate-600 dark:text-slate-300")
                  }
                >
                  <span className="truncate">{o.label}</span>
                  {o.value === value && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-violet-600 dark:text-violet-300" />
                  )}
                </li>
              ))}
            </ul>
          </>,
          document.body
        )}
    </div>
  );
}
