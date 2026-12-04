import type { LiveChannel, LiveProgramme, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type LivePlayerProps = {
  channel: LiveChannel;
  onNow: LiveProgramme | null;
  upNext: LiveProgramme | null;
  now: number;
  onToggleFavourite: () => void;
  hasProxy?: boolean;
  recording?: LiveRecording | null;
  isWaiting?: boolean;
  onStart?: () => void;
};

export type { LivePlayerProps };
