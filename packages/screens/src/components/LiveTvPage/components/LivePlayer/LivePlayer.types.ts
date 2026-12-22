import type { LiveChannel, LiveProgramme, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type LivePlayerProps = {
  channel: LiveChannel;
  onNow: LiveProgramme | null;
  now: number;
  onToggleFavourite: () => void;
  recording?: LiveRecording | null;
  isWaiting?: boolean;
  onStart?: () => void;
  className?: string | undefined;
};

export type { LivePlayerProps };
