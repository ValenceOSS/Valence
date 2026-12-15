import type { Account } from '@ValenceContracts/schemas/Account';
import type { IssuedSetupLink } from '@ValenceContracts/schemas/SetupLink';

type AccountSecurityPageProps = {
  account: Account;
  held: IssuedSetupLink | null;
  canEmail: boolean;
  mayManage: boolean;
  onHeld: (link: IssuedSetupLink | null) => void;
  onChanged: () => Promise<void>;
};

export type { AccountSecurityPageProps };
