import type { ToneMappingCheck } from "@ValenceClient/playback/ToneMappingCheck";

type ConfigProbe<Config> = (config: Config) => Promise<boolean>;

type EnginesBrowser = {
  isSecureContext: boolean;
  hasGpu: () => Promise<boolean>;
  canDecodeVideo: ConfigProbe<{ codec: string; codedWidth: number; codedHeight: number }> | null;
  canDecodeAudio: ConfigProbe<{
    codec: string;
    sampleRate: number;
    numberOfChannels: number;
  }> | null;
  canEncodeAudio: ConfigProbe<{
    codec: string;
    sampleRate: number;
    numberOfChannels: number;
    bitrate: number;
  }> | null;
  canStream: ((mimeType: string) => boolean) | null;
  checkToneMapping: ((codec: string) => Promise<ToneMappingCheck>) | null;
  hasDecoders: () => Promise<boolean>;
  canRunWebAssembly: () => boolean;
  needsIdrKeyframes?: boolean;
};

export type { EnginesBrowser };
