import { useIsPageCovered as useIsCoveredByLabs } from '@ValenceLabs/core/functions/useIsPageCovered';
import { useIsPageCovered as useIsCoveredByUi } from '@ValenceUI/useIsPageCovered';

/**
 * Whether anything lies over the page, a labs dialog or one of the older ones that has yet to move.
 *
 * @returns Whether the page is covered.
 */
const useIsPageCovered = (): boolean => {
  const byLabs = useIsCoveredByLabs();
  const byUi = useIsCoveredByUi();
  return byLabs || byUi;
};

export { useIsPageCovered };
