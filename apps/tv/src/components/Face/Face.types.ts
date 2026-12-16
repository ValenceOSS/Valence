import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type FaceProps = {
  profile: Pick<ViewerProfile, 'id' | 'name' | 'colour' | 'avatar' | 'updatedAt'> & {
    pictureUrl?: string | undefined;
    isKids?: boolean | undefined;
    hasPin?: boolean | undefined;
    needsAPin?: boolean | undefined;
  };
  size: number;
  isFocused?: boolean;
  isRound?: boolean;
  showsPin?: boolean;
};

export type { FaceProps };
