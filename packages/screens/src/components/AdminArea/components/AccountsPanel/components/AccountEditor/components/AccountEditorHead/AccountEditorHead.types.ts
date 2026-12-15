import type { Account } from '@ValenceContracts/schemas/Account';

type AccountEditorHeadProps = {
  account: Account;
  now: number;
  isSendingFace: boolean;
  onChangeFace: (() => void) | null;
};

export type { AccountEditorHeadProps };
