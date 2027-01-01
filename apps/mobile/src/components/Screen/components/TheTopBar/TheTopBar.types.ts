import type { ComponentRef, RefObject } from "react";
import type { Animated, View } from "react-native";

type TheTopBarProps = {
  over: RefObject<ComponentRef<typeof View> | null>;
  title?: string | undefined;
  scrolled: Animated.Value;
  from: number;
  isPast: boolean;
  clockTakes?: number | null;
};

export type { TheTopBarProps };
