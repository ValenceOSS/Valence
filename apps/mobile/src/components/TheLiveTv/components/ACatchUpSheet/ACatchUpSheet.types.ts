import type { LiveChannel, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type ACatchUpSheetProps = {
  channel: LiveChannel | null;
  now: number;
  onPlay: (channel: LiveChannel, recording: LiveRecording) => void;
  onClose: () => void;
};

export type { ACatchUpSheetProps };
