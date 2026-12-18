import '@ValenceLabs/core/components/DataTable/data-table.css';
import { cn } from '@ValenceLabs/core/functions/cn';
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
    className={cn(
      'flex min-h-8 flex-1 animate-[v-table-in_0.18s_var(--ease-out)] flex-wrap items-center gap-1.5 ps-1.5 motion-reduce:animate-none motion-reduce:[transition:none]',
      className,
    )}
  >
    <span className="me-1.5 text-[13px] font-medium tabular-nums">
      {count.toLocaleString()} selected
    </span>
    {onSelectAll === undefined || total === undefined || total <= count ? null : (
      <Button variant="ghost" size="sm" loading={selectingAll} onClick={onSelectAll}>
        Select all {total.toLocaleString()}
      </Button>
    )}
    <span className="flex flex-1 flex-wrap gap-1.5">{children}</span>
    <Button variant="ghost" size="sm" onClick={onClear}>
      Clear
    </Button>
  </div>
);
SelectionBar.displayName = 'SelectionBar';

export { SelectionBar };
