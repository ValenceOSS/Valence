import type { LiveChannel, LiveProgramme, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type ALivePlayerProps = {
  channel: LiveChannel;
  onNow: LiveProgramme | null;
  upNext: LiveProgramme | null;
  now: number;
  onPrevious?: (() => void) | undefined;
  onNext?: (() => void) | undefined;
  onToggleFavourite: () => void;
  onClose: () => void;
  startsOn?: LiveRecording | null;
};

export type { ALivePlayerProps };
