import type { Account } from '@ValenceContracts/schemas/Account';

type KeptAccountFaceEditorProps = {
  account: Account;
  isOpen: boolean;
  onClose: () => void;
  onSending: (isSending: boolean) => void;
  onKept: () => void;
};

export type { KeptAccountFaceEditorProps };
