type LiveStation = {
  key: string;
  name: string;
  logoUrl: string | null;
  streamUrl: string;
  codec: string | null;
  bitrate: number | null;
};

export type { LiveStation };
