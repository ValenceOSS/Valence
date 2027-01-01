import type { ReactNode, Ref } from "react";
import type { StyleProp, View, ViewStyle } from "react-native";

type FocusableProps = {
  children: ReactNode | ((isFocused: boolean) => ReactNode);
  onPress?: () => void;
  onHold?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  shadow?: { height: number; cornerRadius: number; reach?: number } | null;
  isRinged?: boolean;
  ref?: Ref<View> | undefined;
  label: string;
  hasPreferredFocus?: boolean;
  isDisabled?: boolean;
  isChosen?: boolean;
  scale?: number;
  isAnchoredLeft?: boolean;
  nextFocusRight?: View | null;
  nextFocusDown?: View | null;
  nextFocusUp?: View | null;
  style?: StyleProp<ViewStyle>;
};

export type { FocusableProps };
