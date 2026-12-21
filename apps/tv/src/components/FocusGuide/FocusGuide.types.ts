import type { ReactNode } from 'react';
import type { StyleProp, View, ViewStyle } from 'react-native';

type FocusGuideProps = {
  isRemembering?: boolean;
  trapsUp?: boolean;
  trapsDown?: boolean;
  trapsLeft?: boolean;
  trapsRight?: boolean;
  onFocusInside?: () => void;
  sendsTo?: View | null;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  ref?: ((guide: View | null) => void) | undefined;
};

export type { FocusGuideProps };
