import type { ListHeadingProps } from '@ValenceLabs/core/components/List/List.types';

/** The quiet line at the top of an information card saying what it's about or when it was read, drawn like a menu's own heading. */
const ListHeading = ({ children }: ListHeadingProps) => (
  <p className="v-list-heading m-0 mb-1 border-b border-border px-2.5 pt-1 pb-1.5 text-[11px] leading-4 font-medium text-muted">
    {children}
  </p>
);
ListHeading.displayName = 'ListHeading';

export { ListHeading };
