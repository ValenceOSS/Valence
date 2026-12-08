import type { RefObject } from 'react';

type ScrollTrackProps = {
  targetRef: RefObject<HTMLElement | null>;
  isDisabled?: boolean;
  className?: string;
};

export type { ScrollTrackProps };
