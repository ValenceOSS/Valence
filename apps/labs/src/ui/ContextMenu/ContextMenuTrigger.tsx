import { ContextMenu } from '@base-ui/react/context-menu';
import type { ComponentProps } from 'react';
import { useDropdown } from '../Dropdown/DropdownContext';

type ContextMenuTriggerProps = ComponentProps<typeof ContextMenu.Trigger>;

const ContextMenuTrigger = ({ onContextMenu, onPointerDown, ...props }: ContextMenuTriggerProps) => {
  const { trigger, point } = useDropdown();
  return (
    <ContextMenu.Trigger
      {...props}
      ref={(el: HTMLElement | null) => { trigger.current = el; }}
      onPointerDown={(e) => {
        if (point && e.pointerType !== 'mouse') point.current = { x: e.clientX, y: e.clientY };
        onPointerDown?.(e);
      }}
      onContextMenu={(e) => {
        if (point) point.current = { x: e.clientX, y: e.clientY };
        onContextMenu?.(e);
      }}
    />
  );
};
ContextMenuTrigger.displayName = 'ContextMenuTrigger';

export { ContextMenuTrigger };
