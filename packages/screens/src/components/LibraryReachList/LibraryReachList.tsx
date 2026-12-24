import { ChevronsUpDown as ChevronsUpDownIcon } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownCheckboxItem } from '@ValenceLabs/core/components/DropdownCheckboxItem/DropdownCheckboxItem';
import { DropdownGroup } from '@ValenceLabs/core/components/DropdownGroup/DropdownGroup';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { cn } from '@ValenceLabs/core/functions/cn';
import { reachInWords } from '@ValenceClient/profiles/reachInWords';
import type { LibraryReach } from '@ValenceContracts/schemas/LibraryAccess';
import { AGE_CHOICES } from '@ValenceClient/profiles/AGE_CHOICES';
import type { LibraryReachListProps } from './LibraryReachList.types';
import { say } from '@ValenceI18n/say';

const NOTHING_CHANGING: ReadonlySet<string> = new Set();

const NO_ACCESS = 'noAccess';

/**
 * Every library as a row, drawn as the phone draws it: its icon and name, and how far somebody may
 * watch there at the row's end, quieter until it is pointed at. Pressing the row opens one menu that
 * holds all there is to decide about it: no access at all, or the age they are limited to there,
 * and, under a limit, whether titles with no rating get through. It serves an administrator deciding
 * for an account and an owner deciding for one of its profiles.
 *
 * @param shelves - Every library, as it stands.
 * @param whose - The name of whoever is being decided for.
 * @param onChange - Told what changed about one library; choosing an age for a library they had no
 *   access to gives them access as well.
 * @param agesFor - The ages a library may be limited to, where not every age may be chosen.
 * @param changing - The libraries whose changes are being kept.
 * @param isInset - Whether the rows sit inside a card's edges rather than on the page.
 * @param describe - A line under a library's name, such as what tells it apart from another of the
 *   same name, or nothing.
 * @param lookOf - The icon a library is drawn with beside its name, or nothing.
 * @param serverOf - The linked server a library comes from, with the face it is shown by, or nothing
 *   for this server's own; each linked server's libraries sit apart under its face and name.
 * @param hereFace - This server's face, beside the heading its own libraries sit under where a
 *   linked server's libraries are listed too.
 */
const LibraryReachList = <Shelf extends LibraryReach>({
  shelves,
  whose,
  onChange,
  agesFor = () => AGE_CHOICES,
  changing = NOTHING_CHANGING,
  isInset = false,
  describe = () => null,
  lookOf = () => null,
  serverOf = () => null,
  hereFace = null,
}: LibraryReachListProps<Shelf>) => {
  const inset = isInset ? 'px-4' : '';
  const list = (rows: readonly Shelf[]) => (
    <div className="flex flex-col divide-y divide-border">{rows.map(rowOf)}</div>
  );

  const rowOf = (shelf: Shelf) => {
    const description = describe(shelf);
    const look = lookOf(shelf);

    return (
      <Button
        key={shelf.id}
        variant="plain"
        morph={false}
        tooltip={false}
        aria-label={say('screens.libraryReachList.whatNameCanWatchInLibrary', {
          name: whose,
          library: shelf.name,
        })}
        disabled={changing.has(shelf.id)}
        className={cn('group flex h-auto w-full items-center gap-3 py-4 text-start', inset)}
      >
        {look === null ? null : <Icon of={look.icon} size={18} />}

        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-[0.9375rem] leading-tight font-semibold text-text">
            {shelf.name}
          </span>

          {description === null ? null : (
            <span className="truncate text-[0.8125rem] text-muted">{description}</span>
          )}
        </span>

        <span className="flex shrink-0 items-center gap-2 text-sm text-muted transition-colors duration-150 ease-out group-hover:text-text group-focus-visible:text-text group-data-popup-open:text-text motion-reduce:transition-none">
          {reachInWords(shelf)}
          <Icon of={ChevronsUpDownIcon} size={14} />
        </span>

        <ButtonMenu align="end">
          <DropdownGroup label={say('common.access')}>
            <DropdownRadioGroup
              value={
                !shelf.mayView
                  ? NO_ACCESS
                  : shelf.maximumAge === null
                    ? 'none'
                    : String(shelf.maximumAge)
              }
              onValueChange={(id: string) => {
                if (id === NO_ACCESS) {
                  onChange(shelf, { mayView: false });

                  return;
                }

                onChange(shelf, {
                  ...(shelf.mayView ? {} : { mayView: true }),
                  maximumAge: id === 'none' ? null : Number.parseInt(id, 10),
                });
              }}
            >
              {[
                {
                  id: NO_ACCESS,
                  label: say('screens.libraryReachList.noAccess'),
                  detail: say('screens.libraryReachList.nothingInThisLibrary'),
                },
                ...agesFor(shelf),
              ].map((choice) => (
                <DropdownRadioItem key={choice.id} value={choice.id} detail={choice.detail}>
                  {choice.label}
                </DropdownRadioItem>
              ))}
            </DropdownRadioGroup>
          </DropdownGroup>

          {!shelf.mayView || shelf.maximumAge === null ? null : (
            <DropdownGroup label={say('screens.libraryReachList.unratedTitles')}>
              <DropdownCheckboxItem
                checked={shelf.allowsUnrated}
                onCheckedChange={(isChosen: boolean) => {
                  onChange(shelf, {
                    allowsUnrated: isChosen,
                    maximumAge: shelf.maximumAge ?? 0,
                  });
                }}
              >
                {say('common.allowUnrated')}
              </DropdownCheckboxItem>
            </DropdownGroup>
          )}
        </ButtonMenu>
      </Button>
    );
  };

  if (shelves.length === 0) {
    return (
      <p className={cn('text-sm text-muted', isInset ? 'p-4' : '')}>
        {say('common.thereAreNoLibrariesYet')}
      </p>
    );
  }

  const servers = [
    ...new Map(
      shelves.flatMap((shelf) => {
        const server = serverOf(shelf);

        return server === null ? [] : [[server.id, server] as const];
      }),
    ).values(),
  ];
  const own = shelves.filter((shelf) => serverOf(shelf) === null);
  const headingClass = cn(
    'flex items-center gap-2.5 pt-4 pb-1 text-[0.8125rem] font-semibold text-muted',
    inset,
  );

  return (
    <div className="flex flex-col">
      {own.length === 0 ? null : servers.length === 0 ? (
        list(own)
      ) : (
        <section aria-label={say('common.thisServer')}>
          <p className={headingClass}>
            {hereFace}
            {say('common.thisServer')}
          </p>

          {list(own)}
        </section>
      )}

      {servers.map((server, at) => (
        <section
          key={server.id}
          aria-label={say('common.fromName', { name: server.name })}
          className={at === 0 && own.length === 0 ? undefined : 'mt-2 border-t border-border'}
        >
          <p className={headingClass}>
            {server.face}
            {say('common.fromName', { name: server.name })}
          </p>

          {list(shelves.filter((shelf) => serverOf(shelf)?.id === server.id))}
        </section>
      ))}
    </div>
  );
};

LibraryReachList.displayName = 'LibraryReachList';

export { LibraryReachList };
