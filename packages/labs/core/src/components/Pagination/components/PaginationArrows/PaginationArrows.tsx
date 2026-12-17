import { MoveLeft, MoveRight } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonGroup } from '@ValenceLabs/core/components/ButtonGroup/ButtonGroup';
import type { PaginationProps } from '@ValenceLabs/core/components/Pagination/Pagination.types';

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
  <nav aria-label={label} className={['v-pager', className].filter(Boolean).join(' ')}>
    {summary === undefined ? null : (
      <p className="v-pager-summary" aria-live="polite">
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
