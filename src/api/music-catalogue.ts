import { apiClient } from "./client";
import { ENDPOINTS } from "./endpoints";
import type {
  CreateMusicStylePayload,
  MusicCatalogueSummary,
  MusicStyleApi,
  MusicTrackApi,
  MusicTrackPage,
  UpdateMusicStylePayload,
  UpdateMusicTrackLicencePayload,
  UpdateMusicTrackMetadataPayload,
  UploadMusicTrackMetadata,
} from "@/types/music-catalogue";

const MC = ENDPOINTS.musicCatalogue;

export interface MusicTracksQuery {
  page?: number;
  size?: number;
  sort?: string;
}

export async function getMusicStyles(): Promise<MusicStyleApi[]> {
  return apiClient<MusicStyleApi[]>(MC.styles, { method: "GET" });
}

export async function createMusicStyle(payload: CreateMusicStylePayload): Promise<MusicStyleApi> {
  return apiClient<MusicStyleApi>(MC.styles, { method: "POST", body: payload });
}

export async function updateMusicStyle(id: string, payload: UpdateMusicStylePayload): Promise<MusicStyleApi> {
  return apiClient<MusicStyleApi>(MC.styleById(id), { method: "PUT", body: payload });
}

export async function setMusicStyleActive(id: string, active: boolean): Promise<MusicStyleApi> {
  return apiClient<MusicStyleApi>(active ? MC.styleActivate(id) : MC.styleDeactivate(id), { method: "POST" });
}

export async function getMusicTracks(query: MusicTracksQuery = {}): Promise<MusicTrackPage> {
  const params = new URLSearchParams();
  if (query.page !== undefined) params.set("page", String(query.page));
  if (query.size !== undefined) params.set("size", String(query.size));
  if (query.sort) params.set("sort", query.sort);
  const qs = params.toString();
  return apiClient<MusicTrackPage>(`${MC.tracks}${qs ? `?${qs}` : ""}`, { method: "GET" });
}

export async function getMusicTrack(id: string): Promise<MusicTrackApi> {
  return apiClient<MusicTrackApi>(MC.trackById(id), { method: "GET" });
}

export async function getMusicCatalogueSummary(): Promise<MusicCatalogueSummary> {
  return apiClient<MusicCatalogueSummary>(MC.summary, { method: "GET" });
}

export interface UploadMusicTrackPayload {
  metadata: UploadMusicTrackMetadata;
  file: File;
  prepareImmediately?: boolean;
}

export async function uploadMusicTrack({ metadata, file, prepareImmediately = true }: UploadMusicTrackPayload): Promise<MusicTrackApi> {
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }), "metadata.json");
  form.append("file", file);
  const qs = `?prepareImmediately=${prepareImmediately}`;
  return apiClient<MusicTrackApi>(`${MC.tracks}${qs}`, { method: "POST", body: form });
}

export async function prepareMusicTrack(id: string): Promise<MusicTrackApi> {
  return apiClient<MusicTrackApi>(MC.trackPrepare(id), { method: "POST" });
}

export async function activateMusicTrack(id: string): Promise<MusicTrackApi> {
  return apiClient<MusicTrackApi>(MC.trackActivate(id), { method: "POST" });
}

export async function deactivateMusicTrack(id: string): Promise<MusicTrackApi> {
  return apiClient<MusicTrackApi>(MC.trackDeactivate(id), { method: "POST" });
}

export async function updateMusicTrackMetadata(id: string, payload: UpdateMusicTrackMetadataPayload): Promise<MusicTrackApi> {
  return apiClient<MusicTrackApi>(MC.trackMetadata(id), { method: "PUT", body: payload });
}

export async function updateMusicTrackLicence(id: string, payload: UpdateMusicTrackLicencePayload): Promise<MusicTrackApi> {
  return apiClient<MusicTrackApi>(MC.trackLicence(id), { method: "PUT", body: payload });
}

export async function verifyMusicTrackLicence(id: string): Promise<MusicTrackApi> {
  return apiClient<MusicTrackApi>(MC.trackLicenceVerify(id), { method: "POST" });
}

export async function revokeMusicTrackLicence(id: string): Promise<MusicTrackApi> {
  return apiClient<MusicTrackApi>(MC.trackLicenceRevoke(id), { method: "POST" });
}
