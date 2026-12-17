import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { useMemo } from 'react';
import type {
  TooltipGroupProps,
  TooltipWords,
} from '@ValenceLabs/core/components/Tooltip/Tooltip.types';
import { TooltipFace } from '@ValenceLabs/core/components/Tooltip/components/TooltipFace/TooltipFace';
import { TooltipGroupContext } from '@ValenceLabs/core/components/Tooltip/TooltipGroupContext';
import '@ValenceLabs/core/components/Tooltip/tooltip.css';

/** One chip shared by the tooltips inside it, such as a toolbar's or a rail's, which glides to each control the pointer moves on to and changes its words rather than closing and opening again. */
const TooltipGroup = ({
  children,
  side = 'top',
  delay = 250,
  arrow = false,
}: TooltipGroupProps) => {
  const handle = useMemo(() => BaseTooltip.createHandle<TooltipWords>(), []);
  const shared = useMemo(() => ({ handle, delay }), [handle, delay]);
  return (
    <TooltipGroupContext.Provider value={shared}>
      {children}
      <BaseTooltip.Root handle={handle} disableHoverablePopup>
        {({ payload }) => (
          <BaseTooltip.Portal>
            <BaseTooltip.Positioner
              className="v-tooltip-pos"
              data-grouped=""
              side={side}
              sideOffset={arrow ? 10 : 8}
              collisionPadding={8}
            >
              <BaseTooltip.Popup
                className="v-tooltip"
                data-grouped=""
                data-arrow={arrow || undefined}
              >
                {arrow ? <BaseTooltip.Arrow className="v-tooltip-arrow" /> : null}
                <BaseTooltip.Viewport className="v-tooltip-viewport">
                  {payload === undefined ? null : <TooltipFace {...payload} />}
                </BaseTooltip.Viewport>
              </BaseTooltip.Popup>
            </BaseTooltip.Positioner>
          </BaseTooltip.Portal>
        )}
      </BaseTooltip.Root>
    </TooltipGroupContext.Provider>
  );
};
TooltipGroup.displayName = 'TooltipGroup';

export { TooltipGroup };
