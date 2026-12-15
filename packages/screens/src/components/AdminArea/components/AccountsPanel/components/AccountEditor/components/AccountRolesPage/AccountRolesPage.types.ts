import type { Role } from '@ValenceContracts/schemas/Permission';

type AccountRolesPageProps = {
  accountId: string;
  name: string;
  roles: readonly Role[];
  onChanged: () => Promise<void>;
};

export type { AccountRolesPageProps };
