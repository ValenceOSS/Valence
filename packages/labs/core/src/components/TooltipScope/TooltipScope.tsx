import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { TooltipScopeProps } from '@ValenceLabs/core/components/Tooltip/Tooltip.types';

/** Lets every tooltip under it agree that once one name is showing the next appears at once, wrapped once near the root. */
const TooltipScope = ({ children }: TooltipScopeProps) => (
  <BaseTooltip.Provider delay={250} closeDelay={0} timeout={300}>
    {children}
  </BaseTooltip.Provider>
);
TooltipScope.displayName = 'TooltipScope';

export { TooltipScope };
