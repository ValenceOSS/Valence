import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type ProfileFaceProps = {
  profile: ViewerProfile;
  pending?: File | null;
  shape?: 'circle' | 'tile';
  isLifted?: boolean;
  showsPin?: boolean;
  isUnmarked?: boolean;
  className?: string;
};

export type { ProfileFaceProps };
