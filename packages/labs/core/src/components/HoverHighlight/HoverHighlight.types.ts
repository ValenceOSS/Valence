import type { HighlightRect } from '@ValenceLabs/core/functions/useSlidingHighlight';

type HoverHighlightProps = {
  rect: HighlightRect | null;
  shape?: 'row' | 'pill' | undefined;
};

export type { HoverHighlightProps };
