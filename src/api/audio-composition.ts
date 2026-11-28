import { apiClient } from "./client";
import { ENDPOINTS } from "./endpoints";
import type {
  CompositionSummary,
  CompositionProfile,
  CreateCompositionJobRequest,
  CompositionJob,
  CompositionJobPage,
  RecoverArtifactRequest,
  RecoveredArtifact,
  ComposedAudioOutput,
} from "../types/audio-composition";

/**
 * Get audio composition summary stats
 */
export async function getCompositionSummary(): Promise<CompositionSummary> {
  return apiClient<CompositionSummary>(ENDPOINTS.audioComposition.summary);
}

/**
 * Get composition profiles
 * @param productCode - Optional filter by product code
 * @param active - Optional filter by active status
 */
export async function getCompositionProfiles(params?: {
  productCode?: string;
  active?: boolean;
}): Promise<CompositionProfile[]> {
  const searchParams = new URLSearchParams();
  if (params?.productCode) searchParams.set("productCode", params.productCode);
  if (params?.active !== undefined) searchParams.set("active", String(params.active));
  const query = searchParams.toString();
  const url = query ? `${ENDPOINTS.audioComposition.profiles}?${query}` : ENDPOINTS.audioComposition.profiles;
  return apiClient<CompositionProfile[]>(url);
}

/**
 * List composition jobs (paginated)
 */
export async function listCompositionJobs(params?: {
  page?: number;
  size?: number;
  sort?: string;
  status?: string;
  productCode?: string;
}): Promise<CompositionJobPage> {
  const searchParams = new URLSearchParams();
  if (params?.page !== undefined) searchParams.set("page", String(params.page));
  if (params?.size !== undefined) searchParams.set("size", String(params.size));
  if (params?.sort) searchParams.set("sort", params.sort);
  if (params?.status) searchParams.set("status", params.status);
  if (params?.productCode) searchParams.set("productCode", params.productCode);
  const query = searchParams.toString();
  const url = query ? `${ENDPOINTS.audioComposition.jobs}?${query}` : ENDPOINTS.audioComposition.jobs;
  const res = await apiClient<CompositionJobPage | CompositionJob[]>(url);
  if (Array.isArray(res)) {
    return {
      content: res,
      totalElements: res.length,
      totalPages: 1,
      number: 0,
      size: res.length,
      first: true,
      last: true,
      empty: res.length === 0,
    };
  }
  return res;
}

/**
 * Create a new audio composition job
 */
export async function createCompositionJob(data: CreateCompositionJobRequest): Promise<CompositionJob> {
  return apiClient<CompositionJob>(ENDPOINTS.audioComposition.jobs, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/**
 * Get composition job by ID (monitor status)
 */
export async function getCompositionJob(jobId: string): Promise<CompositionJob> {
  return apiClient<CompositionJob>(ENDPOINTS.audioComposition.jobById(jobId));
}

/**
 * Get composed audio output for a job
 */
export async function getCompositionJobOutput(jobId: string): Promise<ComposedAudioOutput> {
  return apiClient<ComposedAudioOutput>(ENDPOINTS.audioComposition.jobOutput(jobId));
}

/**
 * Recover a source artifact from a generation job
 */
export async function recoverSourceArtifact(data: RecoverArtifactRequest): Promise<RecoveredArtifact> {
  return apiClient<RecoveredArtifact>(ENDPOINTS.audioComposition.recoverArtifact, {
    method: "POST",
    body: JSON.stringify(data),
  });
}
