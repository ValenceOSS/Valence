import type { Ref } from 'react';
import type { View } from 'react-native';
import type { KeylineIcon } from '@ValenceTv/components/Icon/Icon.types';

type SettingRowProps = {
  label: string;
  icon?: KeylineIcon;
  hint?: string;
  detail?: string;
  count?: number;
  isSet?: boolean;
  opensAList?: boolean;
  isDanger?: boolean;
  isMarked?: boolean;
  onPress: () => void;
  onFocus?: () => void;
  ref?: Ref<View> | undefined;
};

export type { SettingRowProps };
