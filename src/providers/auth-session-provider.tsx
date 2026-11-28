"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { LockKeyhole } from "lucide-react";

interface AuthSessionContextType {
  logout: (options?: { notify?: boolean; reason?: string }) => void;
}

const AuthSessionContext = createContext<AuthSessionContextType | null>(null);

export function useAuthSession() {
  const context = useContext(AuthSessionContext);
  if (!context) {
    throw new Error("useAuthSession must be used within an AuthSessionProvider");
  }
  return context;
}

export function clearAuthStorage() {
  if (typeof window === "undefined") return;
  localStorage.removeItem("smartvoice_token");
  localStorage.removeItem("smartvoice_user");
  document.cookie = "smartvoice_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax";
}

const REDIRECT_COUNTDOWN = 5; // seconds before auto-redirecting
const DEFAULT_REASON = "Your session expired, so we signed you out to keep your account safe.";

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState<string>(DEFAULT_REASON);
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_COUNTDOWN);
  const isOpenRef = useRef(false);
  const isRedirectingRef = useRef(false);
  const signInRef = useRef<HTMLButtonElement | null>(null);

  const performRedirect = useCallback(() => {
    if (isRedirectingRef.current) return;
    isRedirectingRef.current = true;
    isOpenRef.current = false;
    clearAuthStorage();
    setIsOpen(false);
    router.push("/login");
  }, [router]);

  // Reads a ref instead of state so the 401 listener isn't re-attached every time the modal opens.
  const triggerExpiredNotification = useCallback((message?: string) => {
    if (isOpenRef.current || isRedirectingRef.current) return;
    isOpenRef.current = true;
    clearAuthStorage();
    setReason(message || DEFAULT_REASON);
    setSecondsLeft(REDIRECT_COUNTDOWN);
    setIsOpen(true);
  }, []);

  const logout = useCallback(
    (options?: { notify?: boolean; reason?: string }) => {
      if (options?.notify) {
        triggerExpiredNotification(options.reason);
      } else {
        clearAuthStorage();
        router.push("/login");
      }
    },
    [triggerExpiredNotification, router]
  );

  // Tick the countdown once per second while the modal is open.
  useEffect(() => {
    if (!isOpen) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(s - 1, 0)), 1000);
    return () => clearInterval(id);
  }, [isOpen]);

  // Redirect when the countdown finishes (kept out of the state updater on purpose).
  useEffect(() => {
    if (isOpen && secondsLeft === 0) performRedirect();
  }, [isOpen, secondsLeft, performRedirect]);

  // Move focus to the primary action so keyboard users can act immediately.
  useEffect(() => {
    if (isOpen) signInRef.current?.focus();
  }, [isOpen]);

  // Listen for 401 events dispatched from apiClient
  useEffect(() => {
    const handleUnauthorized = (e: Event) => {
      const detail = (e as CustomEvent<{ message?: string }>).detail;
      triggerExpiredNotification(detail?.message);
    };
    window.addEventListener("smartvoice:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("smartvoice:unauthorized", handleUnauthorized);
  }, [triggerExpiredNotification]);

  return (
    <AuthSessionContext.Provider value={{ logout }}>
      {children}

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm" aria-hidden="true" />

            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="session-expired-title"
              aria-describedby="session-expired-desc"
              className="relative w-full max-w-sm overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900 text-slate-100 shadow-2xl shadow-black/40"
            >
              <div className="px-6 pb-6 pt-7">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-800 text-slate-300">
                  <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                </span>

                <h2 id="session-expired-title" className="mt-4 text-lg font-semibold tracking-tight text-white">
                  You've been signed out
                </h2>
                <p id="session-expired-desc" className="mt-2 text-sm leading-6 text-slate-400">
                  {reason}
                </p>

                <button
                  ref={signInRef}
                  type="button"
                  onClick={() => {
                    isRedirectingRef.current = true;
                    isOpenRef.current = false;
                    clearAuthStorage();
                    setIsOpen(false);
                    router.push("/login")
                  }}
                  className="mt-6 inline-flex cursor-pointer h-11 w-full items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                >
                  Sign in
                </button>

                <p className="mt-3 text-center text-xs text-slate-500" aria-live="off">
                  Logging you out in <span className="tabular-nums text-slate-300">{secondsLeft}s</span>
                </p>
              </div>

              {/* Countdown: a thin bar along the bottom edge that drains to zero */}
              <div className="h-1 w-full bg-slate-800" aria-hidden="true">
                <div
                  className="h-full bg-indigo-500 transition-[width] duration-1000 ease-linear motion-reduce:transition-none"
                  style={{ width: `${(secondsLeft / REDIRECT_COUNTDOWN) * 100}%` }}
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </AuthSessionContext.Provider>
  );
}