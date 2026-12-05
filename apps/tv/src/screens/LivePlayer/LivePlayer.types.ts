import type { LiveRecording } from '@ValenceContracts/schemas/LiveTv';

type LivePlayerProps = {
  channelId: string;
  onLeave: (channelId: string) => void;
  onShowing: (channelId: string) => void;
  startsOn?: LiveRecording | undefined;
};

export type { LivePlayerProps };
