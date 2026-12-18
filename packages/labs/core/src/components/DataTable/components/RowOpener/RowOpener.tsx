import { ChevronRight } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import type { RowOpenerProps } from '@ValenceLabs/core/components/DataTable/DataTable.types';

/** The chevron that opens a row onto the rows beneath it, turning as it does. */
const RowOpener = ({ open, label, onToggle }: RowOpenerProps) => (
  <Button
    variant="ghost"
    size="xs"
    icon={ChevronRight}
    label={label}
    tooltip={false}
    aria-expanded={open}
    className="[&_svg]:[transition:rotate_0.22s_var(--ease-out)] motion-reduce:[&_svg]:[transition:none] data-open:[&_svg]:[rotate:90deg]"
    data-open={open ? '' : undefined}
    onClick={(event) => {
      event.stopPropagation();
      onToggle();
    }}
  />
);
RowOpener.displayName = 'RowOpener';

export { RowOpener };
