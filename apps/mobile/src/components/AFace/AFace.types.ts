import type { ComponentProps } from 'react';
import type { Animated } from 'react-native';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';

type AFaceProps = {
  profile: Pick<ViewerProfile, 'id' | 'updatedAt' | 'avatar' | 'name' | 'colour'> & {
    pictureUrl?: string | undefined;
    isKids?: boolean | undefined;
    needsAPin?: boolean | undefined;
    hasPin?: boolean | undefined;
  };
  picked?: string | null;
  isLarge?: boolean;
  isSmall?: boolean;
  side?: number;
  isCarried?: boolean;
  nameMotion?: ComponentProps<typeof Animated.View>['style'];
  isUnmarked?: boolean;
  showsPin?: boolean;
  isBare?: boolean;
};

export type { AFaceProps };
