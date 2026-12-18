import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { SelectionBarProps } from '@ValenceLabs/core/components/DataTable/DataTable.types';

/** What can be done to the ticked rows all at once, standing where the table's own controls stand and at their height, so the rows beneath don't move. */
const SelectionBar = ({
  count,
  total,
  onSelectAll,
  selectingAll = false,
  children,
  onClear,
  className,
}: SelectionBarProps) => (
  <div
    role="toolbar"
    aria-label={`${count} selected`}
    className={['v-table-selection', className].filter(Boolean).join(' ')}
  >
    <span className="v-table-selected">{count.toLocaleString()} selected</span>
    {onSelectAll === undefined || total === undefined || total <= count ? null : (
      <Button variant="ghost" size="sm" loading={selectingAll} onClick={onSelectAll}>
        Select all {total.toLocaleString()}
      </Button>
    )}
    <span className="v-table-selection-actions">{children}</span>
    <Button variant="ghost" size="sm" onClick={onClear}>
      Clear
    </Button>
  </div>
);
SelectionBar.displayName = 'SelectionBar';

export { SelectionBar };
