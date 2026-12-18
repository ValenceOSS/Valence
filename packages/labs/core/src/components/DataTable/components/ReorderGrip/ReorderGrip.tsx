import { GripVertical } from '@keyline-icons/react';
import { useLayoutEffect, useRef } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { ReorderGripProps } from '@ValenceLabs/core/components/DataTable/DataTable.types';

/** The handle a row is dragged by, which also moves it a place up or down with the arrow keys and keeps focus as it goes. */
const ReorderGrip = ({ label, onMove, onGrab }: ReorderGripProps) => {
  const button = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  useLayoutEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    button.current?.focus();
  });
  return (
    <Button
      ref={button}
      variant="ghost"
      size="xs"
      icon={GripVertical}
      label={label}
      shortcut={['↑', '↓']}
      aria-keyshortcuts="ArrowUp ArrowDown"
      className="v-table-grip"
      onPointerDown={onGrab}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        const by = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : null;
        if (by === null) return;
        event.preventDefault();
        moved.current = onMove(by);
      }}
    />
  );
};
ReorderGrip.displayName = 'ReorderGrip';

export { ReorderGrip };
