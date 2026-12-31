type DitherGradientProps = {
  isShown: boolean;
  word?: string;
  stops?: readonly (readonly [number, number, number])[] | undefined;
  isFrozen?: boolean;
  isFromTop?: boolean;
  className?: string;
};

export type { DitherGradientProps };
