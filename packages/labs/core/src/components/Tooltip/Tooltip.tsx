import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import type { TooltipProps } from './Tooltip.types';
import { TooltipFace } from '@ValenceLabs/core/components/Tooltip/components/TooltipFace/TooltipFace';
import { useTooltipGroup } from './TooltipGroupContext';
import './tooltip.css';

/** Names a control for the pointer that has stopped on it, in a chip of the page's colours turned over that grows from the edge nearest the control. */
const Tooltip = ({
  label,
  detail,
  keys,
  children,
  side = 'top',
  disabled = false,
  open,
  delay = 250,
  arrow = false,
}: TooltipProps) => {
  const group = useTooltipGroup();
  if (disabled) return children;
  if (group !== null) {
    return (
      <BaseTooltip.Trigger
        handle={group.handle}
        payload={{ label, detail, keys }}
        delay={group.delay}
        closeDelay={0}
        render={children}
      />
    );
  }
  return (
    <BaseTooltip.Root open={open} disableHoverablePopup>
      <BaseTooltip.Trigger delay={delay} closeDelay={0} render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          className="v-tooltip-pos"
          side={side}
          sideOffset={arrow ? 10 : 8}
          collisionPadding={8}
        >
          <BaseTooltip.Popup className="v-tooltip" data-arrow={arrow || undefined}>
            {arrow ? <BaseTooltip.Arrow className="v-tooltip-arrow" /> : null}
            <TooltipFace label={label} detail={detail} keys={keys} />
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
};
Tooltip.displayName = 'Tooltip';

export { Tooltip };
