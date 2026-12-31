import type { Account } from "@ValenceContracts/schemas/Account";
import type { Role } from "@ValenceContracts/schemas/Permission";
import type { IssuedSetupLink } from "@ValenceContracts/schemas/SetupLink";

type AccountEditorPage =
  | "profile"
  | "profiles"
  | "signIn"
  | "devices"
  | "streaming"
  | "roles"
  | "libraries";

type AccountEditorProps = {
  account: Account | null;
  page: AccountEditorPage;
  onPage: (page: AccountEditorPage) => void;
  onClose: () => void;
  now: number;
  held: IssuedSetupLink | null;
  onHeld: (link: IssuedSetupLink | null) => void;
  canEmailSetupLinks: boolean;
  isOutOfReach: boolean;
  roles: readonly Role[];
  onChanged: () => Promise<void>;
  onBan: (account: Account) => void;
  onLetBackIn: (account: Account) => void;
};

export type { AccountEditorPage, AccountEditorProps };
