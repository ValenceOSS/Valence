import type { LiveChannel, LiveProgramme, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type LiveProgrammeDetailsProps = {
  channel: LiveChannel;
  onNow: LiveProgramme | null;
  upNext: LiveProgramme | null;
  now: number;
  hasProxy?: boolean | undefined;
  recording?: LiveRecording | null | undefined;
};

export type { LiveProgrammeDetailsProps };
