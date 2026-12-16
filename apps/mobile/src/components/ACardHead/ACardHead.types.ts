import type { SharedValue } from 'react-native-reanimated';
import type { ComponentRef, ReactNode, Ref } from 'react';
import type { View } from 'react-native';

type ACardHeadProps = {
  title: string;
  detail?: string;
  inRing?: ReactNode;
  ringMark?: ReactNode;
  side?: number;
  discRef?: Ref<ComponentRef<typeof View>>;
  onRing?: () => void;
  ringLabel?: string;
  lit?: number;
  hasGlow?: boolean;
  tucked?: SharedValue<number>;
  isTucked?: boolean;
  tuckedTitle?: string;
  tuckedDetail?: string;
};

export type { ACardHeadProps };
