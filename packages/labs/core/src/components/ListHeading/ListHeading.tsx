import type { ListHeadingProps } from '@ValenceLabs/core/components/List/List.types';

/** The quiet line at the top of an information card saying what it's about or when it was read, drawn like a menu's own heading. */
const ListHeading = ({ children }: ListHeadingProps) => (
  <p className="v-list-heading">{children}</p>
);
ListHeading.displayName = 'ListHeading';

export { ListHeading };
