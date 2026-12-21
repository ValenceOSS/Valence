import { MoveLeft, MoveRight } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonGroup } from '@ValenceLabs/core/components/ButtonGroup/ButtonGroup';
import type { PaginationProps } from '@ValenceLabs/core/components/Pagination/Pagination.types';
import { cn } from '@ValenceLabs/core/functions/cn';

/** A summary of what's showing beside buttons for the page before and the page after, as under a table. */
const PaginationArrows = ({
  label,
  count,
  page,
  onPageChange,
  summary,
  previousLabel = 'Previous page',
  nextLabel = 'Next page',
  className,
}: PaginationProps) => (
  <nav
    aria-label={label}
    className={cn(
      'v-pager flex items-center justify-between gap-4 [&_.v-btn-group]:ms-auto rtl:[&_.v-btn-group_.v-ic]:[scale:-1_1] [&_.v-btn-group>.v-btn[data-icon-only]]:w-(--h)! [&_.v-btn-group>.v-btn[data-icon-only]]:min-w-0!',
      className,
    )}
  >
    {summary === undefined ? null : (
      <p className="m-0 text-[12px] text-muted tabular-nums" aria-live="polite">
        {summary}
      </p>
    )}
    <ButtonGroup label={label}>
      <Button
        variant="secondary"
        size="sm"
        icon={MoveLeft}
        label={previousLabel}
        aria-label={previousLabel}
        disabled={page <= 0}
        onClick={() => onPageChange(Math.max(0, page - 1))}
      />
      <Button
        variant="secondary"
        size="sm"
        icon={MoveRight}
        label={nextLabel}
        aria-label={nextLabel}
        disabled={page >= count - 1}
        onClick={() => onPageChange(Math.min(count - 1, page + 1))}
      />
    </ButtonGroup>
  </nav>
);
PaginationArrows.displayName = 'PaginationArrows';

export { PaginationArrows };
