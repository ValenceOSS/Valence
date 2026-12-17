import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { useMemo } from 'react';
import type { TooltipAtProps } from './Tooltip.types';
import { TooltipFace } from './TooltipFace';
import './tooltip.css';

/** A tooltip pinned to a point inside an element rather than to a control, such as the reading under the pointer on a chart: our tooltip's chip for a word or two, or the popover's panel for several rows. */
const TooltipAt = ({ at, label, detail, children, look = 'tooltip', side = 'top', offset = 12 }: TooltipAtProps) => {
  const within = at?.within;
  const x = at?.x ?? 0;
  const y = at?.y ?? 0;
  const anchor = useMemo(
    () => ({
      getBoundingClientRect: () => {
        const box = within?.current?.getBoundingClientRect();
        return new DOMRect((box?.left ?? 0) + x, (box?.top ?? 0) + y, 0, 0);
      },
    }),
    [within, x, y],
  );
  return (
    <BaseTooltip.Root open={at !== null} disableHoverablePopup>
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner className="v-tooltip-pos" anchor={anchor} side={side} sideOffset={offset} collisionPadding={8}>
          <BaseTooltip.Popup className={look === 'panel' ? 'v-tooltip-panel' : 'v-tooltip'}>
            {children ?? <TooltipFace label={label ?? ''} detail={detail} />}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
};
TooltipAt.displayName = 'TooltipAt';

export { TooltipAt };
