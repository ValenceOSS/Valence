import { ChevronRight as ChevronRightIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { sayCount } from '@ValenceI18n/sayCount';
import type { TitlesRowProps } from './TitlesRow.types';

/**
 * A row of the parental controls that opens a page of their own: the blocked titles or the allowed
 * ones, with how many there are at its end, quieter until it is pointed at, and an arrow saying it
 * goes further in.
 *
 * @param title - Which titles the page holds.
 * @param count - How many there are, or nothing while they are being read.
 * @param onOpen - Told to open the page.
 */
const TitlesRow = ({ title, count, onOpen }: TitlesRowProps) => (
  <Button
    variant="bare"
    size="none"
    onClick={onOpen}
    className="group flex w-full items-center gap-3 py-4 text-start"
  >
    <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-semibold leading-tight text-text">
      {title}
    </span>

    <span className="flex shrink-0 items-center gap-3 text-sm text-text-muted transition-colors duration-[var(--duration-fast)] ease-[var(--ease-soft)] group-hover:text-text group-focus-visible:text-text motion-reduce:transition-none">
      {count === null ? null : sayCount('common.count.titles', count)}
      <Icon of={ChevronRightIcon} size={16} />
    </span>
  </Button>
);

TitlesRow.displayName = 'TitlesRow';

export { TitlesRow };
