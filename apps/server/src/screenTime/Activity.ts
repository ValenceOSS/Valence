import type { ScreenTimeKind } from '@ValenceContracts/schemas/ScreenTime';

type Activity = {
  clientId: string;
  kind: ScreenTimeKind;
  itemId: string;
  isPlaying: boolean;
  transcoderSessionId: string | null;
};

export type { Activity };
