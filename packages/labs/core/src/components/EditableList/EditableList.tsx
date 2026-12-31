import { Plus as PlusIcon } from "@keyline-icons/react";
import { Children, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { reduced } from "@ValenceLabs/core/animations/reduced";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { cn } from "@ValenceLabs/core/functions/cn";
import { EditableListContext } from "@ValenceLabs/core/components/EditableList/EditableListContext";
import type { EditableListProps } from "@ValenceLabs/core/components/EditableList/EditableList.types";

const FOLDS_MS = 220;

/**
 * Rows somebody builds up one at a time, such as a smart collection's rules: each row holds its
 * own controls and a way to take it away, and a button beneath adds another. A row that is added
 * opens into place and one that is taken away folds shut, handing over to the line that stands in
 * for none as the last one goes, and the button to add another takes the focus a removed row leaves
 * behind.
 *
 * @param label - What the rows are, read out for the whole list.
 * @param children - The rows, each an EditableListRow.
 * @param onAdd - Told to add a row.
 * @param addLabel - The add button's words.
 * @param addIcon - The add button's mark.
 * @param empty - What stands in for the rows while there are none.
 * @param className - Extra classes for the caller's own layout.
 */
const EditableList = ({
  label,
  children,
  onAdd,
  addLabel = "Add",
  addIcon = PlusIcon,
  empty,
  className,
}: EditableListProps) => {
  const [settled, setSettled] = useState(false);
  const [leaving, setLeaving] = useState(0);
  const footRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rows = Children.toArray(children);
  const isEmpty = rows.length === 0 || leaving >= rows.length;
  const [wasEmpty, setWasEmpty] = useState(isEmpty);
  const [isEmptyLeaving, setIsEmptyLeaving] = useState(false);

  if (wasEmpty !== isEmpty) {
    setWasEmpty(isEmpty);
    setIsEmptyLeaving(!isEmpty && settled && !reduced());
  }

  useEffect(() => {
    setSettled(true);
  }, []);

  useEffect(() => {
    if (!isEmptyLeaving) {
      return undefined;
    }

    timerRef.current = setTimeout(() => {
      setIsEmptyLeaving(false);
    }, FOLDS_MS);

    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, [isEmptyLeaving]);

  const leaves = useCallback(() => {
    setLeaving((count) => count + 1);
  }, []);
  const goes = useCallback(() => {
    setLeaving((count) => Math.max(0, count - 1));
  }, []);

  const shared = useMemo(
    () => ({
      settled,
      afterRemove: () => {
        footRef.current?.querySelector("button")?.focus();
      },
      leaves,
      goes,
    }),
    [settled, leaves, goes],
  );
  const showsEmpty = empty !== undefined && (isEmpty || isEmptyLeaving);

  return (
    <EditableListContext.Provider value={shared}>
      <div
        role="group"
        aria-label={label}
        className={cn(
          "v-editable-list overflow-hidden rounded-[calc(2.75rem*var(--round))] bg-field",
          className,
        )}
      >
        {rows.length === 0 ? null : (
          <ul className="m-0 flex list-none flex-col p-0 [&>li+li]:border-t [&>li+li]:border-line">
            {rows}
          </ul>
        )}

        {showsEmpty ? (
          <div
            data-fresh={settled ? "" : undefined}
            data-leaving={isEmpty ? undefined : ""}
            className="grid grid-rows-[1fr] opacity-100 [transition:grid-template-rows_0.22s_var(--ease-out),opacity_0.16s_ease-out] data-fresh:starting:grid-rows-[0fr] data-fresh:starting:opacity-0 data-leaving:grid-rows-[0fr] data-leaving:opacity-0 motion-reduce:[transition:none]"
          >
            <div className="min-h-0 overflow-hidden">
              <div className="px-4 py-3.5 text-[0.8125rem] text-muted">{empty}</div>
            </div>
          </div>
        ) : null}

        <div
          ref={footRef}
          className={cn(
            "p-1.5",
            rows.length === 0 && empty === undefined ? "" : "border-t border-line",
          )}
        >
          <Button variant="ghost" size="sm" icon={addIcon} onClick={onAdd}>
            {addLabel}
          </Button>
        </div>
      </div>
    </EditableListContext.Provider>
  );
};

EditableList.displayName = "EditableList";

export { EditableList };
