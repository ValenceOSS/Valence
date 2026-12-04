import type { ServerBrand } from '@ValenceClient/session/ServerBrand';
import type { NearbyValence } from '@ValenceContracts/schemas/NearbyValence';

type ConnectToServerProps = {
  onConnected: (address: string) => void;
  startWith?: string;
  couldNotReach?: string;
  reach?: (address: string) => Promise<boolean>;
  found?: readonly string[];
  nearby?: readonly NearbyValence[];
  recent?: readonly string[];
  readBrand?: (address: string) => Promise<ServerBrand | null>;
  readBackdrop?: (address: string) => Promise<string | null>;
  build?: string | null;
};

export type { ConnectToServerProps };
