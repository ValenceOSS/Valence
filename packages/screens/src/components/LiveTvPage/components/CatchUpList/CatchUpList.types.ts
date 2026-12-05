import type { LiveChannel, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type CatchUpListProps = {
  channel: LiveChannel;
  now: number;
  playing: LiveRecording | null;
  onPlay: (recording: LiveRecording) => void;
  onBackToLive: () => void;
};

export type { CatchUpListProps };
