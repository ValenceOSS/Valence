import type { SharedValue } from "react-native-reanimated";
import type { ReactNode } from "react";

type ACardHeadProps = {
  title: string;
  detail?: string;
  inRing?: ReactNode;
  ringMark?: ReactNode;
  side?: number;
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
