import type { Share } from '@ValenceContracts/schemas/Share';

type AShareRowProps = {
  share: Share;
  now: number;
  onWithdraw: (share: Share) => void;
};

export type { AShareRowProps };
