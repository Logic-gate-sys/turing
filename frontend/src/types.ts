export type ThemeMode = 'dark' | 'white';
export type UiFontFamily = 'system' | 'arial' | 'verdana' | 'tahoma' | 'georgia' | 'times' | 'monospace';

export type ToolSection =
  | 'trim'
  | 'region'
  | 'cleanup'
  | 'metadata'
  | 'agent';

export interface MediaInfo {
  width: number;
  height: number;
  durationSec: number;
  hasAudio: boolean;
}

export interface TrimCutConfig {
  startSec: number;
  endSec: number;
  cutStartSec: number;
  cutEndSec: number;
}

export interface RegionConfig {
  watermarkMode: 'none' | 'delogo' | 'blur' | string;
  cropEnabled: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DenoiseConfig {
  videoLevel: 'none' | 'light' | 'medium' | 'strong' | string;
  audioClean: boolean;
}

export interface ToneAudioConfig {
  brightness: number;
  contrast: number;
  saturation: number;
  volume: number;
  mute: boolean;
}

export interface MetadataConfig {
  stripAll: boolean;
}

export interface PipelineJob {
  inputPath: string;
  outputPath: string;
  trimCut: TrimCutConfig;
  region: RegionConfig;
  denoise: DenoiseConfig;
  toneAudio: ToneAudioConfig;
  metadata: MetadataConfig;
}

export interface AgentSkill {
  name: string;
  description: string;
  schema: unknown;
}

export interface AgentStep {
  skill: string;
  args: Record<string, unknown>;
}

export interface PlanResult {
  steps: AgentStep[];
  previewJob: PipelineJob;
  warnings: string[];
  summary: string;
}

export type StatusTone = 'neutral' | 'ok' | 'err';