import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  activateMusicTrack,
  createMusicStyle,
  deactivateMusicTrack,
  getMusicCatalogueSummary,
  getMusicStyles,
  getMusicTrack,
  getMusicTracks,
  prepareMusicTrack,
  revokeMusicTrackLicence,
  setMusicStyleActive,
  updateMusicStyle,
  updateMusicTrackLicence,
  updateMusicTrackMetadata,
  uploadMusicTrack,
  verifyMusicTrackLicence,
  type MusicTracksQuery,
  type UploadMusicTrackPayload,
} from "@/api/music-catalogue";
import type {
  CreateMusicStylePayload,
  UpdateMusicStylePayload,
  UpdateMusicTrackLicencePayload,
  UpdateMusicTrackMetadataPayload,
} from "@/types/music-catalogue";

export const musicCatalogueKeys = {
  all: ["music-catalogue"] as const,
  styles: () => [...musicCatalogueKeys.all, "styles"] as const,
  tracks: () => [...musicCatalogueKeys.all, "tracks"] as const,
  trackLists: () => [...musicCatalogueKeys.tracks(), "list"] as const,
  trackList: (query?: MusicTracksQuery) => [...musicCatalogueKeys.trackLists(), query] as const,
  track: (id: string) => [...musicCatalogueKeys.tracks(), "detail", id] as const,
  summary: () => [...musicCatalogueKeys.all, "summary"] as const,
};

export function useMusicStyles() {
  return useQuery({
    queryKey: musicCatalogueKeys.styles(),
    queryFn: getMusicStyles,
  });
}

export function useMusicTracks(query: MusicTracksQuery = {}) {
  return useQuery({
    queryKey: musicCatalogueKeys.trackList(query),
    queryFn: () => getMusicTracks(query),
  });
}

export function useMusicTrack(id: string | null) {
  return useQuery({
    queryKey: musicCatalogueKeys.track(id ?? ""),
    queryFn: () => getMusicTrack(id as string),
    enabled: !!id,
  });
}

export function useMusicCatalogueSummary() {
  return useQuery({
    queryKey: musicCatalogueKeys.summary(),
    queryFn: getMusicCatalogueSummary,
  });
}

function useInvalidateMusicCatalogue() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: musicCatalogueKeys.all });
  };
}

export function useCreateMusicStyle() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: (payload: CreateMusicStylePayload) => createMusicStyle(payload),
    onSuccess: invalidate,
  });
}

export function useUpdateMusicStyle() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMusicStylePayload }) => updateMusicStyle(id, payload),
    onSuccess: invalidate,
  });
}

export function useSetMusicStyleActive() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => setMusicStyleActive(id, active),
    onSuccess: invalidate,
  });
}

export function useUploadMusicTrack() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: (payload: UploadMusicTrackPayload) => uploadMusicTrack(payload),
    onSuccess: invalidate,
  });
}

export function usePrepareMusicTrack() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: (id: string) => prepareMusicTrack(id),
    onSuccess: invalidate,
  });
}

export function useActivateMusicTrack() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: (id: string) => activateMusicTrack(id),
    onSuccess: invalidate,
  });
}

export function useDeactivateMusicTrack() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: (id: string) => deactivateMusicTrack(id),
    onSuccess: invalidate,
  });
}

export function useUpdateMusicTrackMetadata() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMusicTrackMetadataPayload }) =>
      updateMusicTrackMetadata(id, payload),
    onSuccess: invalidate,
  });
}

export function useUpdateMusicTrackLicence() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateMusicTrackLicencePayload }) =>
      updateMusicTrackLicence(id, payload),
    onSuccess: invalidate,
  });
}

export function useVerifyMusicTrackLicence() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: (id: string) => verifyMusicTrackLicence(id),
    onSuccess: invalidate,
  });
}

export function useRevokeMusicTrackLicence() {
  const invalidate = useInvalidateMusicCatalogue();
  return useMutation({
    mutationFn: (id: string) => revokeMusicTrackLicence(id),
    onSuccess: invalidate,
  });
}
