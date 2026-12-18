import type { ListNoteProps } from '@ValenceLabs/core/components/List/List.types';

/** A sentence that qualifies the facts above it, in quieter type, so it doesn't read as one more fact. */
const ListNote = ({ children }: ListNoteProps) => (
  <p className="m-0 mt-1 border-t border-border px-2.5 pt-1.5 pb-1 text-[12px] leading-[1.55] text-muted">
    {children}
  </p>
);
ListNote.displayName = 'ListNote';

export { ListNote };
