import { PaginationArrows } from '@ValenceLabs/core/components/Pagination/components/PaginationArrows/PaginationArrows';
import { PaginationDots } from '@ValenceLabs/core/components/Pagination/components/PaginationDots/PaginationDots';
import type { PaginationProps } from './Pagination.types';
import './pagination.css';

/** Moves between pages: dots for a carousel or a hero, arrows with a summary for a table, and nothing at all when there's only one page. */
const Pagination = (props: PaginationProps) => {
  if (props.count <= 1) return null;
  return props.look === 'arrows' ? <PaginationArrows {...props} /> : <PaginationDots {...props} />;
};
Pagination.displayName = 'Pagination';

export { Pagination };
