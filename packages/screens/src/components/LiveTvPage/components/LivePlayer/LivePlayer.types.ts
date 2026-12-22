import type { LiveChannel, LiveProgramme, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type LivePlayerProps = {
  channel: LiveChannel;
  onNow: LiveProgramme | null;
  upNext?: LiveProgramme | null | undefined;
  now: number;
  onToggleFavourite: () => void;
  recording?: LiveRecording | null;
  isWaiting?: boolean;
  onStart?: () => void;
  onCatchUp?: (() => void) | undefined;
  className?: string | undefined;
};

export type { LivePlayerProps };
