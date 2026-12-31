import { useLayoutEffect, useRef } from "react";
import { GripVertical as GripVerticalIcon } from "@keyline-icons/react";
import { Button } from "@ValenceUI/Button";
import { Icon } from "@ValenceUI/Icon";
import type { ReorderGripProps } from "@ValenceUI/ReorderGrip.types";

/**
 * The handle a row of a reorderable table is moved by: dragged with the row around it, or focused
 * and moved a place up or down with the arrow keys, keeping focus as its row moves. Pressing it
 * does not also choose the row.
 *
 * @param label - What the handle is called, naming the row it moves.
 * @param onMove - Told to move the row a place up or down, answering whether it moved.
 */
const ReorderGrip = ({ label, onMove }: ReorderGripProps) => {
  const button = useRef<HTMLButtonElement | null>(null);
  const hasMoved = useRef(false);

  useLayoutEffect(() => {
    if (hasMoved.current) {
      hasMoved.current = false;
      button.current?.focus();
    }
  });

  return (
    <Button
      ref={button}
      variant="bare"
      size="none"
      label={label}
      shortcut={["↑", "↓"]}
      aria-keyshortcuts={["ArrowUp", "ArrowDown"].join(" ")}
      data-reorder-grip=""
      className="flex cursor-grab items-center rounded-sm active:cursor-grabbing"
      onClick={(event) => {
        event.stopPropagation();
      }}
      onKeyDown={(event) => {
        const by = event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : null;

        if (by !== null) {
          event.preventDefault();
          hasMoved.current = onMove(by);
        }
      }}
    >
      <Icon of={GripVerticalIcon} size={16} tone="muted" />
    </Button>
  );
};

ReorderGrip.displayName = "ReorderGrip";

export { ReorderGrip };
