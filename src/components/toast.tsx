"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { Check, X, AlertTriangle, Info } from "lucide-react";

/* ────────────────────────────── Types ────────────────────────────── */

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface Toast {
  id: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastContextValue {
  toast: (opts: Omit<Toast, "id">) => void;
  dismiss: (id: string) => void;
}

/* ────────────────────────────── Context ────────────────────────────── */

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within <ToastProvider>");
  return ctx;
}

/* ────────────────────────────── Single Toast ────────────────────────────── */

const ICONS: Record<ToastVariant, ReactNode> = {
  success: <Check className="h-4 w-4" />,
  error: <X className="h-4 w-4" />,
  warning: <AlertTriangle className="h-4 w-4" />,
  info: <Info className="h-4 w-4" />,
};

const ICON_STYLES: Record<ToastVariant, string> = {
  success:
    "bg-teal-50 text-teal-600 ring-teal-500/20 dark:bg-teal-500/10 dark:text-teal-400 dark:ring-teal-400/20",
  error:
    "bg-rose-50 text-rose-600 ring-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-400/20",
  warning:
    "bg-amber-50 text-amber-600 ring-amber-500/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-400/20",
  info:
    "bg-indigo-50 text-indigo-600 ring-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-400 dark:ring-indigo-400/20",
};

const PROGRESS_STYLES: Record<ToastVariant, string> = {
  success: "bg-teal-400 dark:bg-teal-500",
  error: "bg-rose-400 dark:bg-rose-500",
  warning: "bg-amber-400 dark:bg-amber-500",
  info: "bg-indigo-400 dark:bg-indigo-500",
};

function ToastItem({
  toast,
  onDismiss,
}: {
  toast: Toast;
  onDismiss: (id: string) => void;
}) {
  const [exiting, setExiting] = useState(false);
  const duration = toast.duration ?? 4000;
  const variant = toast.variant ?? "info";

  const dismiss = useCallback(() => {
    setExiting(true);
    setTimeout(() => onDismiss(toast.id), 320);
  }, [toast.id, onDismiss]);

  useEffect(() => {
    const t = setTimeout(dismiss, duration);
    return () => clearTimeout(t);
  }, [dismiss, duration]);

  return (
    <div
      role="alert"
      aria-live="polite"
      className={
        "relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-[0_8px_30px_rgba(15,23,42,0.18)] transition-all duration-300 dark:border-white/[0.08] dark:bg-[#0d1526] dark:shadow-[0_8px_30px_rgba(0,0,0,0.5)] " +
        (exiting ? "translate-x-4 opacity-0 scale-95" : "translate-x-0 opacity-100 scale-100")
      }
    >
      {/* Icon badge */}
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${ICON_STYLES[variant]}`}
      >
        {ICONS[variant]}
      </span>

      {/* Text */}
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-sm font-medium text-slate-900 dark:text-white">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-xs font-light text-slate-500 dark:text-slate-400">
            {toast.description}
          </p>
        )}
      </div>

      {/* Close */}
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss notification"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/[0.06] dark:hover:text-slate-200"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      {/* Progress bar */}
      <span
        className={`absolute bottom-0 left-0 h-[2px] rounded-full ${PROGRESS_STYLES[variant]}`}
        style={{ animation: `toast-progress ${duration}ms linear forwards` }}
      />

      <style>{`
        @keyframes toast-progress {
          from { width: 100%; }
          to   { width: 0%; }
        }
      `}</style>
    </div>
  );
}

const emptySubscribe = () => () => {};

function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!isClient || toasts.length === 0) return null;

  return createPortal(
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-5 right-5 z-[9999] flex flex-col items-end gap-2.5"
    >
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} onDismiss={onDismiss} />
        </div>
      ))}
    </div>,
    document.body
  );
}

/* ────────────────────────────── Provider ────────────────────────────── */

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);

  const toast = useCallback((opts: Omit<Toast, "id">) => {
    const id = `toast-${++counter.current}`;
    setToasts((prev) => [...prev, { ...opts, id }]);
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

