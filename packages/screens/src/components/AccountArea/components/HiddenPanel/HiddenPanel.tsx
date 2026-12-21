import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Eye as EyeIcon, EyeOff as EyeOffIcon, Folder as FolderIcon } from '@keyline-icons/react';
import { Button } from '@ValenceUI/Button';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { FramedPicture } from '@ValenceUI/FramedPicture';
import { Icon } from '@ValenceUI/Icon';
import { OriginMark } from '@ValenceUI/OriginMark';
import { PanelCard } from '@ValenceUI/PanelCard';
import { Spinner } from '@ValenceUI/Spinner';
import { TabRow } from '@ValenceUI/TabRow';
import { Tabs } from '@ValenceUI/Tabs';
import { cn } from '@ValenceUI/cn';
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
        <PanelCard title={say('common.libraries')} isFlush>
          <div className="flex flex-col gap-3 p-2">
            {places.map((place) => (
              <div key={place.key} className="flex flex-col gap-2">
                {places.length === 1 ? null : (
                  <span className="flex items-center gap-2 px-2 pt-1 text-xs font-medium text-text-muted">
                    {place.mark === undefined ? null : <OriginMark {...place.mark} />}
                    {place.name}
                  </span>
                )}

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {place.libraries.map((shelf) => {
                    const isHidden = hiding.isHidden({ kind: 'library', subjectId: shelf.id });
                    const what = kindOf(shelf.id);
                    const look = what === null ? null : libraryLookOf(what.kind, what.flavour);

                    return (
                      <Button
                        key={shelf.id}
                        variant="ghost"
                        size="none"
                        label={
                          isHidden
                            ? say('screens.accountArea.hiddenPanel.bringTheNameLibraryBack', {
                                name: shelf.name,
                              })
                            : say('screens.accountArea.hiddenPanel.hideTheWholeNameLibrary', {
                                name: shelf.name,
                              })
                        }
                        className="h-auto justify-start gap-3 rounded-xl bg-[var(--surface-hover)] p-3 text-start"
                        onClick={() => {
                          if (isHidden) {
                            hiding.show({ kind: 'library', subjectId: shelf.id });

                            return;
                          }

                          hiding.askLibrary(shelf.id, shelf.name, what ?? undefined);
                        }}
                      >
                        <span
                          className={cn(
                            'flex shrink-0 transition-opacity duration-[var(--duration-fast)]',
                            isHidden ? 'opacity-40 grayscale' : '',
                          )}
                        >
                          <IconTile of={look?.icon ?? FolderIcon} colour={look?.colour ?? null} />
                        </span>

                        <span
                          className={cn(
                            'min-w-0 flex-1 truncate text-sm font-semibold',
                            isHidden ? 'text-text-muted line-through' : 'text-text',
                          )}
                        >
                          {shelf.name}
                        </span>

                        <Icon of={isHidden ? EyeOffIcon : EyeIcon} size={16} tone="muted" />
                      </Button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </PanelCard>
      )}

      <ConfirmHiding hiding={hiding} />

      <PanelCard title={say('screens.householdProfiles.singleTitles')} isFlush>
        {kinds.length < 2 || chosen === undefined ? null : (
          <Tabs value={chosen.kind} onValueChange={setShowing}>
            <TabRow
              label={say('screens.householdProfiles.singleTitles')}
              tone="underlined"
              size="sm"
              value={chosen.kind}
              groups={[
                {
                  items: kinds.map(({ kind }) => ({ id: kind, label: LIBRARY_KIND_NAMES[kind] })),
                },
              ]}
              className="px-4 pt-1"
            />
          </Tabs>
        )}

        {asked.isError ? (
          <CouldNotRead
            said={say('screens.accountArea.hiddenPanel.whatYouHaveHiddenCouldNotBeRead')}
            isTryingAgain={asked.isFetching}
            onTryAgain={() => {
              void asked.refetch();
            }}
          />
        ) : asked.isPending ? (
          <Spinner
            isCentered
            label={say('screens.accountArea.hiddenPanel.readingWhatYouHaveHidden')}
            size="sm"
          />
        ) : titles.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-text-muted">
            {say('screens.accountArea.hiddenPanel.youHaveNotHiddenAnythingHiding')}
          </p>
        ) : (
          <ul className="grid grid-cols-3 gap-3 p-3 sm:grid-cols-4 md:grid-cols-5">
            {titles.map((entry) => {
              const hidden = saidWhen(entry.hiddenAt);

              return (
                <li
                  key={`${entry.kind}:${entry.subjectId}`}
                  className="flex min-w-0 flex-col gap-1.5"
                >
                  <span className="group relative block aspect-[2/3] overflow-hidden rounded-lg bg-[var(--surface-hover)]">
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
                        variant="overlay"
                        size="sm"
                        aria-label={say('common.bringTitleBack', { title: entry.title })}
                        onClick={() => {
                          hiding.show({ kind: entry.kind, subjectId: entry.subjectId });
                        }}
                      >
                        {say('screens.accountArea.hiddenPanel.unhide')}
                        <Icon of={EyeIcon} size={14} />
                      </Button>
                    </span>
                  </span>

                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-semibold text-text">{entry.title}</span>
                    <span className="truncate text-xs text-text-muted">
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
      </PanelCard>
    </>
  );
};

HiddenPanel.displayName = 'HiddenPanel';

export { HiddenPanel };
