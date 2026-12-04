import type { LiveChannel, LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type GuideCatchUpProps = {
  channel: LiveChannel;
  now: number;
  onPlay: (recording: LiveRecording) => void;
  onClose: () => void;
};

export type { GuideCatchUpProps };
