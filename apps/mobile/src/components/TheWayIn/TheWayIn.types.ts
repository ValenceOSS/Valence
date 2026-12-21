import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type TheWayInProps = {
  returningFrom?: string | null;
  onPicked: (profile: ViewerProfile, scrolledTo: number) => void;
  startsAt?: number;
  onIn: () => void;
  onElsewhere: () => void;
  onDownloads: () => void;
};

export type { TheWayInProps };
