import type { LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type TheCatchUpProps = {
  channelId: string;
  now: number;
  playing: LiveRecording | null;
  onPlay: (recording: LiveRecording) => void;
  onBackToLive: () => void;
  onClose: () => void;
};

export type { TheCatchUpProps };
