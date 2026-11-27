export interface MusicStyleApi {
  id: string;
  code: string;
  name: string;
  description: string;
  active: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface MusicAssetApi {
  mediaUrl: string;
  fileName: string;
  size: number;
  durationMs: number;
  sampleRate: number;
  channels: number;
  fileFormat: string;
  checksumSha256?: string;
}

export type MusicPrepStatus = "PENDING" | "PROCESSING" | "READY" | "FAILED";

export interface MusicTrackLicenceApi {
  type: string;
  reference: string | null;
  attribution: string | null;
  commercialUseAllowed: boolean;
  verified: boolean;
}

export interface MusicTrackPreparationApi {
  status: MusicPrepStatus | string;
  version: number;
  startedAt: string | null;
  preparedAt: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  codecName: string | null;
  loudnessLufs: number | null;
  truePeakDb: number | null;
  loudnessRange: number | null;
}

export interface MusicTrackApi {
  id: string;
  code: string;
  title: string;
  description: string;
  style: MusicStyleApi;
  bpm: number;
  musicalKey: string;
  loopable: boolean;
  active: boolean;
  eligibleForComposition: boolean;
  originalAsset: MusicAssetApi | null;
  preparedAsset: MusicAssetApi | null;
  licence: MusicTrackLicenceApi;
  preparation: MusicTrackPreparationApi;
  createdAt: string;
  updatedAt: string;
}

export interface MusicTrackPage {
  content: MusicTrackApi[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface MusicCatalogueSummary {
  totalStyles: number;
  activeStyles: number;
  totalTracks: number;
  pendingTracks: number;
  processingTracks: number;
  readyTracks: number;
  failedTracks: number;
  activeTracks: number;
  verifiedLicenceTracks: number;
  unverifiedLicenceTracks: number;
  eligibleTracks: number;
}

export interface CreateMusicStylePayload {
  code: string;
  name: string;
  description?: string;
  displayOrder?: number;
}

export interface UpdateMusicStylePayload {
  code: string;
  name: string;
  description?: string;
  displayOrder?: number;
}

export interface UpdateMusicTrackMetadataPayload {
  title?: string;
  description?: string;
  bpm?: number;
  musicalKey?: string;
  loopable?: boolean;
}

export interface UpdateMusicTrackLicencePayload {
  licenceType: string;
  licenceReference?: string | null;
  attribution?: string | null;
  commercialUseAllowed: boolean;
}

export interface UploadMusicTrackMetadata {
  styleCode: string;
  code: string;
  title: string;
  description?: string;
  bpm: number;
  musicalKey: string;
  loopable: boolean;
  licenceType: string;
  licenceReference?: string | null;
  attribution?: string | null;
  commercialUseAllowed: boolean;
}
