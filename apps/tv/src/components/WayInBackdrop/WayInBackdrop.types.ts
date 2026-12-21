import type { Animated } from 'react-native';

type WayInBackdropProps = {
  tint?: string | null;
};

type GlowLayer = {
  key: number;
  colour: string;
  shows: Animated.Value;
};

export type { GlowLayer, WayInBackdropProps };
