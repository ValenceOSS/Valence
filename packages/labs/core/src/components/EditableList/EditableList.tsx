import { Plus as PlusIcon } from '@keyline-icons/react';
import { Children, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { cn } from '@ValenceLabs/core/functions/cn';
import { EditableListContext } from './EditableListContext';
import type { EditableListProps } from './EditableList.types';

/**
 * Rows somebody builds up one at a time, such as a smart collection's rules: each row holds its
 * own controls and a way to take it away, and a button beneath adds another. A row that is added
 * opens into place and one that is taken away folds shut, and the button to add another takes the
 * focus a removed row leaves behind.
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
  addLabel = 'Add',
  addIcon = PlusIcon,
  empty,
  className,
}: EditableListProps) => {
  const [settled, setSettled] = useState(false);
  const footRef = useRef<HTMLDivElement>(null);
  const rows = Children.toArray(children);

  useEffect(() => {
    setSettled(true);
  }, []);

  const shared = useMemo(
    () => ({
      settled,
      afterRemove: () => {
        footRef.current?.querySelector('button')?.focus();
      },
    }),
    [settled],
  );

  return (
    <EditableListContext.Provider value={shared}>
      <div
        role="group"
        aria-label={label}
        className={cn(
          'v-editable-list overflow-hidden rounded-[calc(2.75rem*var(--round))] bg-wash',
          className,
        )}
      >
        {rows.length === 0 ? (
          empty === undefined ? null : (
            <div className="px-4 py-3.5 text-[0.8125rem] text-muted">{empty}</div>
          )
        ) : (
          <ul className="m-0 flex list-none flex-col p-0 [&>li+li]:border-t [&>li+li]:border-line">
            {rows}
          </ul>
        )}

        <div
          ref={footRef}
          className={cn(
            'p-1.5',
            rows.length === 0 && empty === undefined ? '' : 'border-t border-line',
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

EditableList.displayName = 'EditableList';

export { EditableList };
