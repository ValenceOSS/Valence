import type { Share } from '@ValenceContracts/schemas/Share';

type ShareRowProps = {
  share: Share;
  now: number;
  onWithdraw: (share: Share) => void;
};

export type { ShareRowProps };
