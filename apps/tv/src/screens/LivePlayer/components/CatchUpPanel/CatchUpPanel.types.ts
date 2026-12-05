import type { LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type CatchUpPanelProps = {
  channelId: string;
  now: number;
  playing: LiveRecording | null;
  onPlay: (recording: LiveRecording) => void;
  onBackToLive: () => void;
  title?: string;
  isOverAPage?: boolean;
};

export type { CatchUpPanelProps };
