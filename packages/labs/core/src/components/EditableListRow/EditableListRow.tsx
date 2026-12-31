import { X as XIcon } from "@keyline-icons/react";
import { useContext, useEffect, useRef, useState } from "react";
import { reduced } from "@ValenceLabs/core/animations/reduced";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { EditableListContext } from "@ValenceLabs/core/components/EditableList/EditableListContext";
import { cn } from "@ValenceLabs/core/functions/cn";
import type { EditableListRowProps } from "@ValenceLabs/core/components/EditableListRow/EditableListRow.types";

const FOLDS_MS = 220;

/**
 * One row of an EditableList: the controls it holds, and a button at its end to take it away. A
 * row added once the list is showing opens into place; taking one away folds it shut before its
 * caller is told, unless less motion was asked for.
 *
 * @param children - The row's own controls, and any line beneath them.
 * @param onRemove - Told to take the row away, once it has folded shut.
 * @param removeLabel - What the remove button is called.
 * @param className - Extra classes for the caller's own layout.
 */
const EditableListRow = ({
  children,
  onRemove,
  removeLabel = "Remove",
  className,
}: EditableListRowProps) => {
  const { settled, afterRemove, leaves, goes } = useContext(EditableListContext);
  const [isFresh] = useState(settled);
  const [isLeaving, setIsLeaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!isLeaving) {
      return undefined;
    }

    leaves();

    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }

      goes();
    };
  }, [isLeaving, leaves, goes]);

  const remove = () => {
    if (isLeaving) {
      return;
    }

    afterRemove();

    if (reduced()) {
      onRemove();

      return;
    }

    setIsLeaving(true);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onRemove();
    }, FOLDS_MS);
  };

  return (
    <li
      data-fresh={isFresh ? "" : undefined}
      data-leaving={isLeaving ? "" : undefined}
      inert={isLeaving}
      className={cn(
        "v-editable-row grid grid-rows-[1fr] opacity-100 [transition:grid-template-rows_0.22s_var(--ease-out),opacity_0.16s_ease-out] data-fresh:starting:grid-rows-[0fr] data-fresh:starting:opacity-0 data-leaving:grid-rows-[0fr] data-leaving:opacity-0 motion-reduce:[transition:opacity_0.16s_ease-out] motion-reduce:data-fresh:starting:grid-rows-[1fr]",
        className,
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="flex items-center gap-2 px-3 py-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">{children}</div>
          <Button variant="ghost" size="xs" icon={XIcon} label={removeLabel} onClick={remove} />
        </div>
      </div>
    </li>
  );
};

EditableListRow.displayName = "EditableListRow";

export { EditableListRow };
