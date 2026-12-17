import { ContextMenu } from '@base-ui/react/context-menu';
import type { ComponentProps } from 'react';
import { useDropdown } from '@ValenceLabs/core/components/Dropdown/DropdownContext';
import { assignRef } from '@ValenceLabs/core/functions/assignRef';

type ContextMenuTriggerProps = ComponentProps<typeof ContextMenu.Trigger>;

const ContextMenuTrigger = ({
  onContextMenu,
  onPointerDown,
  ...props
}: ContextMenuTriggerProps) => {
  const { trigger, point } = useDropdown();
  return (
    <ContextMenu.Trigger
      {...props}
      ref={(el: HTMLElement | null) => assignRef(trigger, el)}
      onPointerDown={(e) => {
        if (e.pointerType !== 'mouse') assignRef(point, { x: e.clientX, y: e.clientY });
        onPointerDown?.(e);
      }}
      onContextMenu={(e) => {
        assignRef(point, { x: e.clientX, y: e.clientY });
        onContextMenu?.(e);
      }}
    />
  );
};
ContextMenuTrigger.displayName = 'ContextMenuTrigger';

export { ContextMenuTrigger };
