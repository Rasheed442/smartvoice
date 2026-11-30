import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";
import { ENDPOINTS } from "@/api/endpoints";

export interface PlatformVoice {
  provider: string;
  voiceId: string;
  description: string | null;
  defaultVoice: boolean;
  languages: string[];
}

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
}

const FIVE_MINUTES = 5 * 60_000;

export const audioKeys = {
  voices: ["platform", "audio", "voices"] as const,
  languages: ["platform", "audio", "languages"] as const,
};

async function getData<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await apiClient<ApiEnvelope<T>>(path, { signal });
  if (!res || res.success === false) {
    throw new Error(res?.message || "The server returned an unsuccessful response.");
  }
  return res.data;
}

/** Available synthesis voices. A voice's `languages` tells you which languages it can speak. */
export function usePlatformVoices() {
  return useQuery({
    queryKey: audioKeys.voices,
    queryFn: async ({ signal }) => {
      const list = await getData<PlatformVoice[]>(ENDPOINTS.platformAudio.voices, signal);
      return (list ?? []).map((v) => ({ ...v, languages: v.languages ?? [] }));
    },
    staleTime: FIVE_MINUTES,
  });
}

/** Language codes the platform can synthesise, e.g. ["en", "pcm", "ha", "yo", "ig"]. */
export function usePlatformLanguages() {
  return useQuery({
    queryKey: audioKeys.languages,
    queryFn: async ({ signal }) => {
      const list = await getData<string[]>(ENDPOINTS.platformAudio.languages, signal);
      return Array.from(new Set(list ?? []));
    },
    staleTime: FIVE_MINUTES,
  });
}
