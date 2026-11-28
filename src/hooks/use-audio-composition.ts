import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getCompositionSummary,
  getCompositionProfiles,
  listCompositionJobs,
  createCompositionJob,
  getCompositionJob,
  getCompositionJobOutput,
  recoverSourceArtifact,
} from "../api/audio-composition";
import type {
  CreateCompositionJobRequest,
  RecoverArtifactRequest,
} from "../types/audio-composition";

export const audioCompositionKeys = {
  all: ["audio-composition"] as const,
  summary: () => ["audio-composition", "summary"] as const,
  profiles: (params?: { productCode?: string; active?: boolean }) =>
    ["audio-composition", "profiles", params] as const,
  job: (id: string) => ["audio-composition", "jobs", id] as const,
  jobOutput: (id: string) => ["audio-composition", "jobs", id, "output"] as const,
  jobs: (params?: { page?: number; size?: number; sort?: string; status?: string; productCode?: string }) =>
    ["audio-composition", "jobs", "list", params] as const,
};

/**
 * Get audio composition summary stats
 */
export function useCompositionSummary() {
  return useQuery({
    queryKey: audioCompositionKeys.summary(),
    queryFn: getCompositionSummary,
  });
}

/**
 * Get composition profiles
 */
export function useCompositionProfiles(params?: {
  productCode?: string;
  active?: boolean;
}) {
  return useQuery({
    queryKey: audioCompositionKeys.profiles(params),
    queryFn: () => getCompositionProfiles(params),
  });
}

/**
 * List composition jobs (polls while any job is still processing)
 */
export function useCompositionJobs(params?: {
  page?: number;
  size?: number;
  sort?: string;
  status?: string;
  productCode?: string;
}) {
  return useQuery({
    queryKey: audioCompositionKeys.jobs(params),
    queryFn: () => listCompositionJobs(params),
    refetchInterval: (query) => {
      const data = query.state.data;
      const list = Array.isArray(data) ? data : data?.content;
      const active = list?.some((j) =>
        j.status === "PENDING" || j.status === "PROCESSING" || j.status === "RETRY_PENDING"
      );
      return active ? 5000 : false;
    },
  });
}

const TERMINAL_STATUSES = new Set(["COMPLETED", "FAILED", "CANCELLED"]);

/**
 * Get composition job by ID — polls every 5s until the job reaches a
 * terminal status (COMPLETED / FAILED / CANCELLED).
 */
export function useCompositionJob(jobId: string) {
  return useQuery({
    queryKey: audioCompositionKeys.job(jobId),
    queryFn: () => getCompositionJob(jobId),
    enabled: !!jobId,
    refetchInterval: (query) =>
      TERMINAL_STATUSES.has(query.state.data?.status ?? "") ? false : 5000,
  });
}

/**
 * Get composed audio output for a job
 */
export function useCompositionJobOutput(jobId: string, enabled = true) {
  return useQuery({
    queryKey: audioCompositionKeys.jobOutput(jobId),
    queryFn: () => getCompositionJobOutput(jobId),
    enabled: !!jobId && enabled,
  });
}

/**
 * Create a new audio composition job
 */
export function useCreateCompositionJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCompositionJobRequest) => createCompositionJob(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: audioCompositionKeys.summary() });
      queryClient.invalidateQueries({ queryKey: ["audio-composition", "jobs"] });
    },
  });
}

/**
 * Recover a source artifact
 */
export function useRecoverSourceArtifact() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: RecoverArtifactRequest) => recoverSourceArtifact(data),
    onSuccess: () => {
      // Invalidate relevant queries if we have artifact list endpoint
      queryClient.invalidateQueries({ queryKey: audioCompositionKeys.all });
    },
  });
}
