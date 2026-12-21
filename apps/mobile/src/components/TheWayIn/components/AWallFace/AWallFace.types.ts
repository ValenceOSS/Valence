import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type AWallFaceProps = {
  profile: ViewerProfile;
  isReturning: boolean;
  onPicked: (profile: ViewerProfile) => void;
};

export type { AWallFaceProps };
