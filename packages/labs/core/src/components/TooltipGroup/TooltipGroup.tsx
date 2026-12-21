import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { useMemo } from 'react';
import type {
  TooltipGroupProps,
  TooltipWords,
} from '@ValenceLabs/core/components/Tooltip/Tooltip.types';
import { TooltipFace } from '@ValenceLabs/core/components/Tooltip/components/TooltipFace/TooltipFace';
import { TooltipGroupContext } from '@ValenceLabs/core/components/Tooltip/TooltipGroupContext';
import { tooltipArrowStyles } from '@ValenceLabs/core/components/Tooltip/tooltipArrowStyles';
import { tooltipPositionerStyles } from '@ValenceLabs/core/components/Tooltip/tooltipPositionerStyles';
import { tooltipStyles } from '@ValenceLabs/core/components/Tooltip/tooltipStyles';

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
              className={tooltipPositionerStyles({ grouped: true })}
              data-grouped=""
              side={side}
              sideOffset={arrow ? 10 : 8}
              collisionPadding={8}
            >
              <BaseTooltip.Popup
                className={tooltipStyles({ grouped: true })}
                data-grouped=""
                data-arrow={arrow || undefined}
              >
                {arrow ? <BaseTooltip.Arrow className={tooltipArrowStyles()} /> : null}
                <BaseTooltip.Viewport className="relative size-full overflow-clip [&_:is([data-current][data-starting-style],[data-previous][data-ending-style])]:opacity-0 [&_[data-previous]]:absolute [&_[data-previous]]:[inset:0_auto_auto_0] [&>div]:box-border [&>div]:w-max [&>div]:max-w-[min(32rem,calc(100vw-2rem))] [&>div]:px-2.5 [&>div]:py-1.5 [&>div]:opacity-100 [&>div]:transition-[opacity] [&>div]:duration-[0.12s] [&>div]:ease-(--ease-out)">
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
