import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Eye as EyeIcon, EyeOff as EyeOffIcon, Folder as FolderIcon } from '@keyline-icons/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { FramedPicture } from '@ValenceLabs/core/components/FramedPicture/FramedPicture';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { List } from '@ValenceLabs/core/components/List/List';
import { ListHeading } from '@ValenceLabs/core/components/ListHeading/ListHeading';
import { ListRow } from '@ValenceLabs/core/components/ListRow/ListRow';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Tab } from '@ValenceLabs/core/components/Tab/Tab';
import { TabList } from '@ValenceLabs/core/components/TabList/TabList';
import { Tabs } from '@ValenceLabs/core/components/Tabs/Tabs';
import { useShell } from '@ValenceClient/shell/useShell';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { useHidden } from '@ValenceClient/library/useHidden';
import { librariesToHide } from '@ValenceClient/library/librariesToHide';
import { hiddenByKind } from '@ValenceClient/library/hiddenByKind';
import { LIBRARY_KIND_NAMES } from '@ValenceClient/library/LIBRARY_KIND_NAMES';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { saidWhen } from '@ValenceClient/format/saidWhen';
import { LibraryKindSchema } from '@ValenceContracts/schemas/Library';
import { ConfirmHiding } from '@ValenceScreens/components/ConfirmHiding/ConfirmHiding';
import { IconTile } from '@ValenceScreens/components/IconTile/IconTile';
import { libraryLookOf } from '@ValenceScreens/components/AdminArea/libraryLookOf';
import { useLibrariesByOrigin } from '@ValenceScreens/linking/useLibrariesByOrigin';
import { say } from '@ValenceI18n/say';

const POSTER_ASPECT = 2 / 3;

/**
 * What this viewer has hidden from themselves, and the way back. Each library stands as a tile with
 * its own icon and colour, those of each linked server under its name, and is hidden by pressing it,
 * asked first, then drawn dimmed with its eye shut until pressed again. The titles hidden one by one
 * are sorted by the kind of media the server holds, a tab for each where it holds more than one,
 * opening on the first with anything hidden, and stand as posters, each saying when, with Unhide
 * over it on hover or focus, and always where there is no hovering.
 *
 * The list is the reason hiding is safe to offer at all. Something taken out of every row, every
 * search and the randomiser is otherwise gone with no way of remembering it existed, and a viewer
 * who hides a programme by accident has no way to undo it.
 *
 * Belongs to the face rather than the account, so somebody switching profiles sees their own.
 */
const HiddenPanel = () => {
  const { watcher } = useShell();
  const profileId = watcher?.id ?? null;
  const asked = useQuery(viewingQueries.hidden(profileId));
  const hiding = useHidden(profileId);
  const listed = useQuery(libraryQueries.all()).data ?? [];
  const shelves = librariesToHide(listed, hiding.entries);
  const librariesByOrigin = useLibrariesByOrigin();
  const places = librariesByOrigin(shelves);
  const kinds = hiddenByKind(listed, hiding.entries);
  const [showing, setShowing] = useState<string | null>(null);
  const chosen =
    kinds.find((one) => one.kind === showing) ??
    kinds.find((one) => one.hidden.length > 0) ??
    kinds[0];
  const titles = chosen?.hidden ?? [];

  /**
   * What a library is, as far as anything says: the server's list while it is shown, and what was
   * kept with it when it was hidden, since the server stops listing it then.
   *
   * @param libraryId - The library.
   * @returns Its kind and flavour, or nothing where neither says.
   */
  const kindOf = (libraryId: string) => {
    const known = listed.find((one) => one.id === libraryId);
    const kept = hiding.entries.find(
      (entry) => entry.kind === 'library' && entry.subjectId === libraryId,
    );
    const kind = LibraryKindSchema.safeParse(known?.kind ?? kept?.libraryKind);

    return kind.success
      ? { kind: kind.data, flavour: known?.flavour ?? kept?.libraryFlavour ?? null }
      : null;
  };

  return (
    <>
      {shelves.length === 0 ? null : (
        <Card title={say('common.libraries')} padding="none">
          {places.map((place) => (
            <List key={place.key} inset>
              {places.length === 1 ? null : (
                <ListHeading>
                  <span className="flex items-center gap-2">
                    {place.mark === undefined ? null : (
                      <Avatar
                        name={place.mark.label}
                        initials={place.mark.initial}
                        colour={place.mark.colour}
                        src={place.mark.pictureUrl ?? null}
                        size="xs"
                        tooltip={false}
                      />
                    )}
                    {place.name}
                  </span>
                </ListHeading>
              )}

              {place.libraries.map((shelf) => {
                const isHidden = hiding.isHidden({ kind: 'library', subjectId: shelf.id });
                const what = kindOf(shelf.id);
                const look = what === null ? null : libraryLookOf(what.kind, what.flavour);

                return (
                  <ListRow
                    key={shelf.id}
                    title={shelf.name}
                    {...(isHidden ? { description: say('common.hidden') } : {})}
                    media={<IconTile of={look?.icon ?? FolderIcon} colour={look?.colour ?? null} />}
                  >
                    <Button
                      variant={isHidden ? 'secondary' : 'ghost'}
                      size="sm"
                      icon={isHidden ? EyeIcon : EyeOffIcon}
                      tooltip={false}
                      aria-label={
                        isHidden
                          ? say('screens.accountArea.hiddenPanel.bringTheNameLibraryBack', {
                              name: shelf.name,
                            })
                          : say('screens.accountArea.hiddenPanel.hideTheWholeNameLibrary', {
                              name: shelf.name,
                            })
                      }
                      onClick={() => {
                        if (isHidden) {
                          hiding.show({ kind: 'library', subjectId: shelf.id });

                          return;
                        }

                        hiding.askLibrary(shelf.id, shelf.name, what ?? undefined);
                      }}
                    >
                      {isHidden
                        ? say('screens.accountArea.hiddenPanel.unhide')
                        : say('common.hide')}
                    </Button>
                  </ListRow>
                );
              })}
            </List>
          ))}
        </Card>
      )}

      <ConfirmHiding hiding={hiding} />

      <Tabs value={chosen?.kind ?? ''} onValueChange={setShowing}>
        <Card
          title={say('screens.householdProfiles.singleTitles')}
          {...(kinds.length < 2 || chosen === undefined
            ? {}
            : {
                tabs: (
                  <TabList
                    label={say('screens.householdProfiles.singleTitles')}
                    look="underline"
                    size="sm"
                  >
                    {kinds.map(({ kind }) => (
                      <Tab key={kind} value={kind}>
                        {LIBRARY_KIND_NAMES[kind]}
                      </Tab>
                    ))}
                  </TabList>
                ),
              })}
        >
          {asked.isError ? (
            <ErrorState
              title={say('screens.accountArea.hiddenPanel.whatYouHaveHiddenCouldNotBeRead')}
              tryingAgain={asked.isFetching}
              onTryAgain={() => {
                void asked.refetch();
              }}
            />
          ) : asked.isPending ? (
            <Spinner
              center="area"
              label={say('screens.accountArea.hiddenPanel.readingWhatYouHaveHidden')}
              size="sm"
            />
          ) : titles.length === 0 ? (
            <EmptyState
              icon={EyeOffIcon}
              title={say('screens.accountArea.hiddenPanel.youHaveNotHiddenAnythingHiding')}
              size="compact"
            />
          ) : (
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {titles.map((entry) => {
                const hidden = saidWhen(entry.hiddenAt);

                return (
                  <li
                    key={`${entry.kind}:${entry.subjectId}`}
                    className="flex min-w-0 flex-col gap-1.5"
                  >
                    <span className="group relative block aspect-[2/3] overflow-hidden rounded-lg bg-wash">
                      {entry.artworkMediaId === null ? (
                        <span className="block aspect-[2/3]" />
                      ) : (
                        <FramedPicture
                          src={artworkUrl(entry.artworkMediaId, 'poster', {
                            isOfTitle: entry.kind === 'series',
                            size: 'small',
                          })}
                          frame={null}
                          aspect={POSTER_ASPECT}
                        />
                      )}

                      <span className="absolute inset-x-0 bottom-0 flex justify-center bg-gradient-to-t from-scrim to-transparent p-2 pt-8 opacity-0 transition-opacity duration-[var(--duration-fast)] group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                        <Button
                          variant="glass"
                          size="sm"
                          icon={EyeIcon}
                          tooltip={false}
                          aria-label={say('common.bringTitleBack', { title: entry.title })}
                          onClick={() => {
                            hiding.show({ kind: entry.kind, subjectId: entry.subjectId });
                          }}
                        >
                          {say('screens.accountArea.hiddenPanel.unhide')}
                        </Button>
                      </span>
                    </span>

                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-semibold text-text">
                        {entry.title}
                      </span>
                      <span className="truncate text-xs text-muted">
                        {entry.kind === 'series'
                          ? say('screens.accountArea.hiddenPanel.programme')
                          : hidden === null
                            ? null
                            : say('common.hiddenHiddenAt', { hiddenAt: hidden })}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </Tabs>
    </>
  );
};

HiddenPanel.displayName = 'HiddenPanel';

export { HiddenPanel };
