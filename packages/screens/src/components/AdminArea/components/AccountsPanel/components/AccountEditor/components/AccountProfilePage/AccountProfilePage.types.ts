import type { Account } from '@ValenceContracts/schemas/Account';

type AccountProfilePageProps = {
  account: Account;
  isSendingFace: boolean;
  onChangeFace: (() => void) | null;
  onKept: () => void;
};

export type { AccountProfilePageProps };
