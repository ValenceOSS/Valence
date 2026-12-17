import type { PreviewCard as BasePreviewCard } from '@base-ui/react/preview-card';
import { createContext, useContext, type ReactNode, type RefObject } from 'react';

type PreviewCardGroupState = {
  handle: BasePreviewCard.Handle<ReactNode>;
  delay: number;
  block: boolean;
  active: RefObject<HTMLElement | null>;
};

const PreviewCardGroupContext = createContext<PreviewCardGroupState | null>(null);

/** The shared card that preview cards inside a PreviewCardGroup hand their detail to, if there is one. */
const usePreviewCardGroup = () => useContext(PreviewCardGroupContext);

export { PreviewCardGroupContext, usePreviewCardGroup };
export type { PreviewCardGroupState };
