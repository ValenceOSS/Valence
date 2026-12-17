import type { ReactNode, RefObject } from 'react';
import type { PreviewCard as BasePreviewCard } from '@base-ui/react/preview-card';

type PreviewCardProps = {
  children: ReactNode;
  detail: ReactNode;
  side?: 'top' | 'bottom' | 'inline-start' | 'inline-end' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  list?: boolean | undefined;
  media?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  delay?: number | undefined;
  block?: boolean | undefined;
  className?: string | undefined;
};

type PreviewCardStillProps = {
  src: string;
  alt?: string | undefined;
  children?: ReactNode | undefined;
};

type PreviewCardGroupProps = {
  children: ReactNode;
  side?: 'top' | 'bottom' | 'inline-start' | 'inline-end' | undefined;
  align?: 'start' | 'center' | 'end' | undefined;
  list?: boolean | undefined;
  delay?: number | undefined;
  block?: boolean | undefined;
  className?: string | undefined;
};

type PreviewCardGroupState = {
  handle: BasePreviewCard.Handle<ReactNode>;
  delay: number;
  block: boolean;
  active: RefObject<HTMLElement | null>;
};

export type {
  PreviewCardGroupProps,
  PreviewCardGroupState,
  PreviewCardProps,
  PreviewCardStillProps,
};
