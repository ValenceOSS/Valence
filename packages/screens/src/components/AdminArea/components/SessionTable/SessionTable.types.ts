import type { ActiveSession } from '@ValenceClient/admin/fetchAdmin';
import type { MenuChoice } from '@ValenceScreens/components/GroupedMenu/GroupedMenu.types';
import type { Account } from '@ValenceContracts/schemas/Account';

type SessionRow = {
  id: string;
  session: ActiveSession;
  group: { label: string; count: number } | null;
  parts: SessionRow[];
  account: Account | undefined;
  actions: MenuChoice[];
};

type SessionTableProps = {
  sessions: readonly ActiveSession[];
  busyClientId: string | null;
  onStop: (clientId: string) => void;
  onPause: (clientId: string) => void;
  onResume: (clientId: string) => void;
  onMessage: (session: ActiveSession) => void;
  onSignOut?: (session: ActiveSession) => void;
};

export type { SessionRow, SessionTableProps };
