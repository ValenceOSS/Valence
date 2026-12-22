import { User as UserIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import type { OnScreenPersonProps } from './OnScreenPerson.types';

/**
 * Somebody in the scene, over the film: their photo, their name and who they play, opening their
 * own page.
 *
 * @param person - Who they are.
 * @param onOpen - Told whose page to open.
 */
const OnScreenPerson = ({ person, onOpen }: OnScreenPersonProps) => (
  <Button
    variant="bare"
    size="none"
    hasTooltip={false}
    data-highlight={person.personId.toString()}
    onClick={() => {
      onOpen(person.personId);
    }}
    className="flex w-full min-w-0 items-center gap-3 rounded-lg p-1.5 text-start outline-none focus-visible:focus-ring"
  >
    <span className="grid h-14 w-10 shrink-0 place-items-center overflow-hidden rounded-md bg-surface-raised ring-1 ring-line">
      {person.imageUrl === null ? (
        <Icon of={UserIcon} size={20} tone="muted" />
      ) : (
        <img src={person.imageUrl} alt="" className="h-full w-full object-cover" />
      )}
    </span>

    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="truncate text-sm font-medium text-text">{person.name}</span>
      {person.role === '' ? null : (
        <span className="truncate text-xs text-text-muted">{person.role}</span>
      )}
    </span>
  </Button>
);

OnScreenPerson.displayName = 'OnScreenPerson';

export { OnScreenPerson };
