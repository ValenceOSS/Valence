import type { LiveChannel, LiveProgramme, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type NowAndNextProps = {
  channel: LiveChannel;
  onNow: LiveProgramme | null;
  upNext: LiveProgramme | null;
  now: number;
  problem: string | null;
  recording?: { item: LiveRecording; played: number } | null;
};

export type { NowAndNextProps };
