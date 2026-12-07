import type { SharedValue } from 'react-native-reanimated';
import type { AFaceProps } from '@ValenceMobile/components/AFace/AFace.types';

type AFaceSlotProps = {
  at: number;
  scrolled: SharedValue<number>;
  wide: number;
  side: number;
  profile: AFaceProps['profile'];
  isHidden: boolean;
};

export type { AFaceSlotProps };
