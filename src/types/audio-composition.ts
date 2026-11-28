/* Audio Composition Types - Based on Postman collection */

export type CompositionJobStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "CANCELLED" | "RETRY_PENDING";

export interface CompositionSummary {
  enabled: boolean;
  workerProcessing: boolean;
  totalJobs: number;
  pendingJobs: number;
  processingJobs: number;
  retryPendingJobs: number;
  completedJobs: number;
  failedJobs: number;
  cancelledJobs: number;
  expiredLeases: number;
  activeProfiles: number;
  completionRate: number;
  statusCounts: Record<CompositionJobStatus, number>;
  generatedAt: string;
}

export interface CompositionProfileSettings {
  profileCode: string;
  profileRevision: number;
  productCode: string;
  targetDurationMs: number;
  maximumDurationMs: number;
  introDurationMs: number;
  outroDurationMs: number;
  fadeInMs: number;
  fadeOutMs: number;
  speechGainDb: number;
  musicGainDb: number;
  duckingEnabled: boolean;
  duckingThreshold: number;
  duckingRatio: number;
  duckingAttackMs: number;
  duckingReleaseMs: number;
  targetLoudnessLufs: number;
  truePeakDb: number;
  outputFormat: string;
  outputBitrateKbps: number;
  outputSampleRate: number;
  outputChannels: number;
}

export interface CompositionProfile {
  id: string;
  code: string;
  productCode: string;
  name: string;
  description: string;
  profileRevision: number;
  active: boolean;
  maximumSpeechDurationMs: number;
  settings: CompositionProfileSettings;
  createdAt: string;
  updatedAt: string;
}

export interface CompositionParameters {
  snapshotVersion: number;
  profileId: string;
  profileCode: string;
  profileRevision: number;
  productCode: string;
  speechDurationMs: number;
  compositionDurationMs: number;
  targetDurationMs: number;
  maximumDurationMs: number;
  introDurationMs: number;
  outroDurationMs: number;
  fadeInMs: number;
  fadeOutMs: number;
  speechGainDb: number;
  musicGainDb: number;
  duckingEnabled: boolean;
  duckingThreshold: number;
  duckingRatio: number;
  duckingAttackMs: number;
  duckingReleaseMs: number;
  targetLoudnessLufs: number;
  truePeakDb: number;
  outputFormat: string;
  outputBitrateKbps: number;
  outputSampleRate: number;
  outputChannels: number;
  settings: CompositionProfileSettings;
  musicBpm?: number;
  musicTrackId?: string;
  musicTrackCode?: string;
  musicLoopable?: boolean;
  musicKey?: string;
}

export interface CompositionJob {
  id: string;
  conversationId: string;
  productCode: string;
  generationJobId: string;
  sourceAudioArtifactId: string;
  musicTrackId: string;
  compositionProfileId: string;
  previousCompositionJobId: string | null;
  outputAudioArtifactId: string | null;
  idempotencyKey: string;
  generationReason: "INITIAL_GENERATION" | "CUSTOMER_REGENERATION";
  status: CompositionJobStatus;
  progressPercentage: number;
  attemptCount: number;
  compositionParameters: CompositionParameters;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  errorMessage?: string;
}

export interface CompositionJobPage {
  content: CompositionJob[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface RecoveredArtifact {
  artifactId: string;
  generationJobId: string;
  conversationId: string;
  productCode: string;
  artifactType: "AI_GENERATED_SPEECH";
  mediaFileName: string;
  mediaUrl: string;
  mediaSize: number;
  durationMs: number;
  sampleRate: number;
  channels: number;
  bitrateKbps: number;
  fileFormat: string;
  checksumSha256: string;
  createdAt: string;
}

export interface CreateCompositionJobRequest {
  conversationId: string;
  sourceAudioArtifactId: string;
  styleSelection: string;
  profileCode: string | null;
  previousCompositionJobId: string | null;
  generationReason: "INITIAL_GENERATION" | "CUSTOMER_REGENERATION";
  idempotencyKey: string;
}

export interface RecoverArtifactRequest {
  generationJobId: string;
}

export interface ComposedAudioOutput {
  artifactId: string;
  compositionJobId: string;
  conversationId: string;
  generationJobId: string;
  sourceAudioArtifactId: string;
  productCode: string;
  artifactType: "COMPOSED_AUDIO";
  mediaFileName: string;
  mediaUrl: string;
  mediaSize: number;
  durationMs: number;
  sampleRate: number;
  channels: number;
  bitrateKbps: number;
  fileFormat: string;
  checksumSha256: string;
  metadata: {
    codecName: string;
    engineCode: string;
    truePeakDb: number;
    profileCode: string;
    musicTrackId: string;
    loudnessRange: number;
    musicTrackCode: string;
    loopingRequired: boolean;
    profileRevision: number;
    actualDurationMs: number;
    compositionJobId: string;
    generationReason: string;
    processingTimeMs: number;
    sourceDurationMs: number;
    processingAttempt: number;
    expectedDurationMs: number;
    musicChecksumSha256: string;
    compositionProfileId: string;
    durationDifferenceMs: number;
    sourceChecksumSha256: string;
    compositionParameters: CompositionParameters;
  };
  createdAt: string;
}
