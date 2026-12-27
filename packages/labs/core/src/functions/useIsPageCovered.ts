import { useSyncExternalStore } from 'react';
import { isPageCovered } from '@ValenceLabs/core/functions/isPageCovered';
import { watchPageCover } from '@ValenceLabs/core/functions/watchPageCover';

/** Whether a dialog stands over the page, for the parts of a screen that should hold still meanwhile. */
const useIsPageCovered = (): boolean =>
  useSyncExternalStore(watchPageCover, isPageCovered, () => false);

export { useIsPageCovered };
