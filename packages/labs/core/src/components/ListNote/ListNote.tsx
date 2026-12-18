import type { ListNoteProps } from '@ValenceLabs/core/components/List/List.types';

/** A sentence that qualifies the facts above it, in quieter type, so it doesn't read as one more fact. */
const ListNote = ({ children }: ListNoteProps) => <p className="v-list-note">{children}</p>;
ListNote.displayName = 'ListNote';

export { ListNote };
