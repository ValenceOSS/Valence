import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { Spot } from '@ValenceTv/components/Flight/Flight.types';

type ChooseProfileProps = {
  profiles: readonly ViewerProfile[];
  onChosen: () => void;
  onLitBy: (colour: string) => void;
  onSignOut: () => void;
  isArriving: boolean;
  isMarkArriving: boolean;
  onFaceAt: (at: Spot) => void;
  onPicked: (profile: ViewerProfile, from: Spot) => void;
  onMarkAt: (at: Spot) => void;
};

export type { ChooseProfileProps };
