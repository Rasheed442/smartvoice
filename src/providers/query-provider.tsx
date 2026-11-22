"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { AuthSessionProvider } from "./auth-session-provider";
import { ApiClientError } from "@/api/client";
import { ToastProvider } from "@/components/toast";

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60, // 1 minute
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => {
              // Don't retry on 401 unauthorized errors
              if (error instanceof ApiClientError && error.status === 401) {
                return false;
              }
              return failureCount < 1;
            },
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthSessionProvider>
        <ToastProvider>
          {children}
        </ToastProvider>
      </AuthSessionProvider>
    </QueryClientProvider>
  );
}

