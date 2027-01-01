import type { ComponentRef, RefObject } from "react";
import type { View } from "react-native";

type ABlurOverProps = {
  over: RefObject<ComponentRef<typeof View> | null>;
  isDark: boolean;
  isOn: boolean;
  changesOver: number;
};

export type { ABlurOverProps };
