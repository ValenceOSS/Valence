import type { ComponentRef, ReactNode, Ref } from 'react';
import type { View } from 'react-native';

type AGlassRingProps = {
  side: number;
  discRef?: Ref<ComponentRef<typeof View>>;
  children: ReactNode;
};

export type { AGlassRingProps };
