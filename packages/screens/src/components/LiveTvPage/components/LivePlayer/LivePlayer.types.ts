import type { LiveChannel, LiveProgramme, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type LivePlayerProps = {
  channel: LiveChannel;
  onNow: LiveProgramme | null;
  upNext?: LiveProgramme | null | undefined;
  now: number;
  onToggleFavourite: () => void;
  recording?: LiveRecording | null;
  onCatchUp?: (() => void) | undefined;
  className?: string | undefined;
};

export type { LivePlayerProps };
