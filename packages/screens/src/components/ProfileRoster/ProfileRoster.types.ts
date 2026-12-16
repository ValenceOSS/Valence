import type { ReactNode } from 'react';
import type { ProfileColour, ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type ProfileRosterProps = {
  profiles: readonly ViewerProfile[];
  menuFor?: (profile: ViewerProfile) => ReactNode;
  mayMakeKids?: boolean;
  onAdd: (name: string, colour: ProfileColour, isKids: boolean) => Promise<boolean>;
};

export type { ProfileRosterProps };
