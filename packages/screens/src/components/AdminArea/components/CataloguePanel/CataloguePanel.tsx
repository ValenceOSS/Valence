import { useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@ValenceUI/ConfirmDialog';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { hasRequestFailed } from '@ValenceContracts/functions/hasRequestFailed';
import { menuGroupsOf } from '@ValenceUI/menuGroupsOf';
import { librariesByPlace } from '@ValenceClient/library/librariesByPlace';
import { linkingQueries } from '@ValenceClient/query/linkingQueries';
import { ChevronDown as ChevronDownIcon } from '@keyline-icons/react';
import {
  Eye as EyeFilledIcon,
  Plus as PlusFilledIcon,
  Search as SearchFilledIcon,
} from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { Spinner } from '@ValenceUI/Spinner';
import { ScopedField } from '@ValenceUI/ScopedField';
import { notify } from '@ValenceUI/notify';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { useLookAgainWhenShown } from '@ValenceClient/query/useLookAgainWhenShown';
import { freshnessOf } from '@ValenceClient/query/freshnessOf';
import { catalogueShown } from '@ValenceClient/requests/catalogueShown';
import { countTitleStatuses } from '@ValenceClient/requests/countTitleStatuses';
import { decideMediaRequests, searchMissing } from '@ValenceClient/requests/fetchMediaRequests';
import { catalogueTabsOf } from '@ValenceClient/requests/catalogueTabsOf';
import { LIBRARY_KIND_OF_TAB } from '@ValenceClient/requests/LIBRARY_KIND_OF_TAB';
import { libraryQueries } from '@ValenceClient/query/libraryQueries';
import { GridSizeChooser } from '@ValenceScreens/components/GridSizeChooser/GridSizeChooser';
import { PanelCard } from '@ValenceUI/PanelCard';
import { PanelCardAction } from '@ValenceScreens/components/PanelCardAction/PanelCardAction';
import { readGridSize, saveGridSize } from '@ValenceScreens/library/gridSizePreference';
import { AskForMediaDialog } from '@ValenceScreens/components/AdminArea/components/AskForMediaDialog/AskForMediaDialog';
import { RefuseRequestDialog } from '@ValenceScreens/components/AdminArea/components/RefuseRequestDialog/RefuseRequestDialog';
import { TitlePage } from '@ValenceScreens/components/AdminArea/components/TitlePage/TitlePage';
import { CatalogueGrid } from './components/CatalogueGrid/CatalogueGrid';
import { CatalogueTiles } from './components/CatalogueTiles/CatalogueTiles';
import { FollowAllDialog } from './components/FollowAllDialog/FollowAllDialog';
import type { CatalogueTab, TitleStatus } from '@ValenceContracts/schemas/AdminCatalogue';
import type { CatalogueKind, CatalogueSort } from '@ValenceClient/requests/CatalogueView.types';
import type { MediaGridSize } from '@ValenceScreens/components/MediaGrid/MediaGrid.types';
import type { CataloguePanelProps } from './CataloguePanel.types';
import { say } from '@ValenceI18n/say';
import { useAdminCommand } from '@ValenceScreens/admin/useAdminCommand';
import { sayCount } from '@ValenceI18n/sayCount';

const TAB_NAMES: Readonly<Record<CatalogueTab, string>> = {
  films: say('common.films'),
  shows: say('common.shows'),
  anime: say('common.anime'),
  music: say('common.music'),
  books: say('common.books'),
};

const PLACEHOLDERS: Readonly<Record<CatalogueTab, string>> = {
  films: say('screens.adminArea.cataloguePanel.findAFilm'),
  shows: say('screens.adminArea.cataloguePanel.findAShow'),
  anime: say('screens.adminArea.cataloguePanel.findAnAnime'),
  music: say('screens.adminArea.cataloguePanel.findAnArtistOrAlbum'),
  books: say('screens.adminArea.cataloguePanel.findABookOrAuthor'),
};

const KINDS: Readonly<
  Record<CatalogueTab, readonly { id: CatalogueKind; label: string }[] | null>
> = {
  films: null,
  shows: null,
  anime: null,
  music: [
    { id: 'all', label: say('common.all') },
    { id: 'artist', label: say('common.artists') },
    { id: 'album', label: say('common.albums') },
  ],
  books: [
    { id: 'all', label: say('common.all') },
    { id: 'ebook', label: say('screens.adminArea.cataloguePanel.ebooks') },
    { id: 'audiobook', label: say('screens.adminArea.cataloguePanel.audiobooks') },
  ],
};

const SORTS: readonly { id: CatalogueSort; label: string }[] = [
  { id: 'recent', label: say('common.recentlyAdded') },
  { id: 'title', label: say('common.title') },
];

/**
 * What a menu in the Catalogue's toolbar shows on its face: its choice, and the chevron that says it
 * opens.
 *
 * @param text - The choice in force.
 * @returns The trigger's contents.
 */
const fieldTrigger = (text: string) => (
  <>
    <span>{text}</span>
    <Icon of={ChevronDownIcon} size={14} className="valence-chevron shrink-0" />
  </>
);

/**
 * Admin › Requests › Catalogue: every title the libraries hold and every title asked for, one kind
 * of library at a time, chosen beside the sort, as posters with a bar under each saying where it
 * stands. The statuses are tiles that filter it, and titles waiting on approval can be chosen and approved or declined
 * together. Follow all follows every title the libraries hold that nothing follows yet, once its
 * dialog has said how many from each library. Opening a title shows its own page in place of the
 * grid.
 *
 * @param tab - The kind of library shown.
 * @param title - The key of the title open, or nothing for the grid.
 * @param onTab - Told the kind of library chosen.
 * @param onOpen - Told the title opened, or nothing to go back to the grid.
 * @param onOpenFolder - Called with a folder to open in Files.
 * @param onChooseArtwork - Called to choose the artwork of a title in the library.
 */
const CataloguePanel = ({
  tab: asked,
  title,
  onTab,
  onOpen,
  onOpenFolder,
  onChooseArtwork,
}: CataloguePanelProps) => {
  const cache = useQueryClient();
  const libraries = useQuery(libraryQueries.all());
  const faces = useQuery(linkingQueries.faces());
  const tabs = catalogueTabsOf(libraries.data);
  const tab = tabs.includes(asked) ? asked : (tabs[0] ?? asked);
  const catalogue = useQuery(requestsQueries.titleCatalogue());
  const requests = useQuery(requestsQueries.mediaRequests());
  const isLookingAgain = useLookAgainWhenShown(true, [
    requestsQueries.titleCatalogue().queryKey,
    requestsQueries.mediaRequests().queryKey,
  ]);
  const [libraryId, setLibraryId] = useState<string | null>(null);
  const [status, setStatus] = useState<TitleStatus | 'all'>('all');
  const [kind, setKind] = useState<CatalogueKind>('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<CatalogueSort>('recent');
  const [size, setSize] = useState<MediaGridSize>(readGridSize);
  const [isAdding, setIsAdding] = useState(false);

  useAdminCommand('addTitle', () => {
    setIsAdding(true);
  });
  const [isFollowingAll, setIsFollowingAll] = useState(false);

  useAdminCommand('followAll', () => {
    setIsFollowingAll(true);
  });
  const [isSearching, setIsSearching] = useState(false);
  const [isConfirmingSearch, setIsConfirmingSearch] = useState(false);
  const [isChoosing, setIsChoosing] = useState(false);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [isDeciding, setIsDeciding] = useState(false);
  const [isDeclining, setIsDeclining] = useState(false);

  const reread = async () => {
    await Promise.all([
      cache.invalidateQueries({ queryKey: requestsQueries.titleCatalogue().queryKey }),
      cache.invalidateQueries({ queryKey: requestsQueries.mediaRequests().queryKey }),
    ]);
  };

  const failedNow = useQuery(requestsQueries.overview()).data?.work.failed ?? null;
  const failedSeen = useRef(failedNow);

  useEffect(() => {
    if (failedNow === null || failedNow === failedSeen.current) {
      return;
    }

    const isFirst = failedSeen.current === null;

    failedSeen.current = failedNow;

    if (!isFirst) {
      void cache.invalidateQueries({ queryKey: requestsQueries.titleCatalogue().queryKey });
      void cache.invalidateQueries({ queryKey: requestsQueries.mediaRequests().queryKey });
    }
  }, [cache, failedNow]);

  const tabLibraries = (libraries.data ?? []).filter(
    (library) => library.kind === LIBRARY_KIND_OF_TAB[tab],
  );
  const library = tabLibraries.find((one) => one.id === libraryId) ?? null;
  const inTab = (catalogue.data ?? []).filter(
    (entry) => entry.tab === tab && (library === null || entry.libraryId === library.id),
  );
  const shown = catalogueShown(inTab, {
    tab,
    libraryId: library?.id ?? null,
    status,
    kind,
    query,
    sort,
  });
  const counts = countTitleStatuses(inTab);
  const failedRequests = new Set<string | null>(
    (requests.data ?? []).filter(hasRequestFailed).map((request) => request.id),
  );
  const chosenRequests = (requests.data ?? []).filter((request) =>
    shown.some((entry) => chosen.has(entry.key) && entry.requestId === request.id),
  );

  const choose = (key: string, isChosen: boolean) => {
    setChosen((held) => {
      const next = new Set(held);

      if (isChosen) {
        next.add(key);
      } else {
        next.delete(key);
      }

      return next;
    });
  };

  const decide = (decision: 'approve' | 'refuse', reason = '') => {
    setIsDeciding(true);

    void decideMediaRequests(
      chosenRequests.map((request) => request.id),
      decision,
      reason,
    )
      .then(({ value, refusal }) => {
        if (value === null) {
          notify.failed(refusal?.message ?? say('screens.adminArea.cataloguePanel.couldNotDecide'));

          return;
        }

        notify.worked(
          sayCount(
            decision === 'approve'
              ? 'screens.adminArea.cataloguePanel.countApproved'
              : 'screens.adminArea.cataloguePanel.countDeclined',
            value.decided.length,
          ),
        );
        setChosen(new Set());
        setIsChoosing(false);
      })
      .then(reread)
      .finally(() => {
        setIsDeciding(false);
      });
  };

  const searchEverythingMissing = () => {
    setIsSearching(true);

    void searchMissing()
      .then(({ value, refusal }) => {
        if (value === null) {
          notify.failed(
            refusal?.message ?? say('screens.adminArea.cataloguePanel.theSearchCouldNotStart'),
          );

          return;
        }

        notify.worked(
          value.searched === 0
            ? say('screens.adminArea.cataloguePanel.nothingIsMissing')
            : sayCount('screens.adminArea.cataloguePanel.searchingAgainForCount', value.searched),
        );
      })
      .then(reread)
      .finally(() => {
        setIsSearching(false);
      });
  };

  useAdminCommand('searchAllMissing', () => {
    void searchEverythingMissing();
  });

  if (title !== null) {
    return (
      <TitlePage
        titleKey={title}
        onBack={() => {
          onOpen(null);
        }}
        onOpenTitle={onOpen}
        {...(onOpenFolder === undefined ? {} : { onOpenFolder })}
        {...(onChooseArtwork === undefined ? {} : { onChooseArtwork })}
      />
    );
  }

  const kinds = KINDS[tab];

  return (
    <PanelCard
      title={say('common.catalogue')}
      freshness={freshnessOf([catalogue], isLookingAgain)}
      actions={
        <>
          <ConfirmDialog
            isOpen={isConfirmingSearch}
            title={say('screens.adminArea.cataloguePanel.searchForEverythingMissing')}
            detail={say('screens.adminArea.cataloguePanel.searchForEverythingMissingDetail')}
            confirmLabel={say('common.search')}
            onClose={() => {
              setIsConfirmingSearch(false);
            }}
            onConfirm={() => {
              setIsConfirmingSearch(false);
              searchEverythingMissing();
            }}
          />

          <PanelCardAction
            icon={SearchFilledIcon}
            isLoading={isSearching}
            onClick={() => {
              setIsConfirmingSearch(true);
            }}
          >
            {say('screens.adminArea.cataloguePanel.searchAllMissing')}
          </PanelCardAction>

          <PanelCardAction
            icon={EyeFilledIcon}
            onClick={() => {
              setIsFollowingAll(true);
            }}
          >
            {say('screens.adminArea.cataloguePanel.followAll')}
          </PanelCardAction>

          <PanelCardAction
            icon={PlusFilledIcon}
            onClick={() => {
              setIsAdding(true);
            }}
          >
            {say('screens.adminArea.cataloguePanel.addATitle')}
          </PanelCardAction>
        </>
      }
    >
      <AskForMediaDialog
        isOpen={isAdding}
        onClose={() => {
          setIsAdding(false);
        }}
        onAsked={() => {
          void reread();
        }}
      />

      <FollowAllDialog
        isOpen={isFollowingAll}
        entries={catalogue.data ?? []}
        libraries={libraries.data ?? []}
        onClose={() => {
          setIsFollowingAll(false);
        }}
        onFollowed={() => {
          void reread();
        }}
      />

      <RefuseRequestDialog
        request={isDeclining ? (chosenRequests[0] ?? null) : null}
        howMany={chosenRequests.length}
        onClose={() => {
          setIsDeclining(false);
        }}
        onRefused={() => {
          void reread();
        }}
        onRefuseMany={(reason) => {
          setIsDeclining(false);
          decide('refuse', reason);
        }}
      />

      <div className="flex flex-col gap-4">
        <div className="sticky top-[calc(var(--valence-bar-over-page,0px)+var(--admin-chrome,0px))] z-20 -mx-4 -mt-4 flex flex-col gap-3 rounded-t-xl bg-[var(--card-face)] px-4 pb-3 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <ScopedField
              label={say('common.findATitle')}
              isLabelHidden
              value={query}
              onValueChange={setQuery}
              placeholder={PLACEHOLDERS[tab]}
              choices={
                tabs.length < 2
                  ? []
                  : [
                      {
                        label: say('screens.adminArea.cataloguePanel.kindsOfLibrary'),
                        options: tabs.map((id) => {
                          const failed = new Set(
                            (catalogue.data ?? [])
                              .filter((entry) => entry.tab === id && entry.requestId !== null)
                              .map((entry) => entry.requestId)
                              .filter((requestId) => failedRequests.has(requestId)),
                          ).size;

                          return {
                            id,
                            label:
                              failed === 0
                                ? TAB_NAMES[id]
                                : sayCount(
                                    'screens.adminArea.cataloguePanel.count.nameFailed',
                                    failed,
                                    {
                                      name: TAB_NAMES[id],
                                    },
                                  ),
                          };
                        }),
                        value: tab,
                        onChange: (next) => {
                          const found = tabs.find((one) => one === next);

                          if (found !== undefined) {
                            setKind('all');
                            setLibraryId(null);
                            setChosen(new Set());
                            onTab(found);
                          }
                        },
                      },
                    ]
              }
              className="w-full sm:w-96"
            />

            <span className="flex-1" />

            {counts.toApprove === 0 ? null : isChoosing ? (
              <span className="flex items-center gap-2">
                <span className="text-sm text-text-muted">
                  {sayCount('common.count.selected', chosenRequests.length)}
                </span>

                <Button
                  variant="secondary"
                  size="md"
                  isLoading={isDeciding}
                  disabled={chosenRequests.length === 0}
                  onClick={() => {
                    decide('approve');
                  }}
                >
                  {say('common.approve')}
                </Button>

                <Button
                  variant="ghost"
                  size="md"
                  disabled={isDeciding || chosenRequests.length === 0}
                  onClick={() => {
                    setIsDeclining(true);
                  }}
                >
                  {say('common.refuse')}
                </Button>

                <Button
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    setIsChoosing(false);
                    setChosen(new Set());
                  }}
                >
                  {say('common.done')}
                </Button>
              </span>
            ) : (
              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  setIsChoosing(true);
                }}
              >
                {say('screens.adminArea.cataloguePanel.chooseSeveral')}
              </Button>
            )}

            {tabLibraries.length < 2 ? null : (
              <OptionMenu
                label={say('common.whichLibrary')}
                triggerShape="field"
                className="w-auto"
                trigger={fieldTrigger(
                  library?.name ?? say('screens.adminArea.cataloguePanel.allLibraries'),
                )}
                groups={menuGroupsOf(
                  say('common.whichLibrary'),
                  [
                    { id: 'all', label: say('screens.adminArea.cataloguePanel.allLibraries') },
                    ...librariesByPlace(tabLibraries, faces.data ?? []).map((one) => ({
                      id: one.library.id,
                      label: one.library.name,
                      group: one.group,
                    })),
                  ],
                  library?.id ?? 'all',
                  (next) => {
                    setLibraryId(next === 'all' ? null : next);
                    setChosen(new Set());
                  },
                )}
              />
            )}

            {kinds === null ? null : (
              <OptionMenu
                label={say('common.kind')}
                triggerShape="field"
                className="w-auto"
                trigger={fieldTrigger(kinds.find((one) => one.id === kind)?.label ?? '')}
                groups={[
                  {
                    name: say('common.kind'),
                    selectedId: kind,
                    onSelect: (next) => {
                      const found = kinds.find((one) => one.id === next);

                      if (found !== undefined) {
                        setKind(found.id);
                      }
                    },
                    options: [...kinds],
                  },
                ]}
              />
            )}

            <OptionMenu
              label={say('screens.adminArea.cataloguePanel.sort')}
              triggerShape="field"
              className="w-auto"
              trigger={fieldTrigger(
                say('screens.adminArea.cataloguePanel.sortSort', {
                  sort: SORTS.find((one) => one.id === sort)?.label ?? '',
                }),
              )}
              groups={[
                {
                  name: say('screens.adminArea.cataloguePanel.sort'),
                  selectedId: sort,
                  onSelect: (next) => {
                    const found = SORTS.find((one) => one.id === next);

                    if (found !== undefined) {
                      setSort(found.id);
                    }
                  },
                  options: [...SORTS],
                },
              ]}
            />

            <GridSizeChooser
              value={size}
              onValueChange={(next) => {
                setSize(next);
                saveGridSize(next);
              }}
            />
          </div>

          <CatalogueTiles
            counts={counts}
            total={inTab.length}
            value={status}
            onChange={(next) => {
              setStatus(next);
              setChosen(new Set());
            }}
          />
        </div>

        {catalogue.isLoadingError ? (
          <CouldNotRead
            said={say('screens.adminArea.cataloguePanel.theCatalogueCouldNotBeRead')}
            isTryingAgain={catalogue.isFetching}
            onTryAgain={() => {
              void catalogue.refetch();
            }}
          />
        ) : catalogue.isPending ? (
          <Spinner isCentered size="sm" label={say('screens.adminArea.cataloguePanel.reading')} />
        ) : shown.length === 0 ? (
          <p className="py-16 text-center text-sm text-text-muted">
            {inTab.length === 0
              ? say('ui.dataTable.nothingHereYet')
              : say('screens.adminArea.cataloguePanel.nothingMatches')}
          </p>
        ) : (
          <CatalogueGrid
            entries={shown}
            size={size}
            isSquare={tab === 'music'}
            isChoosing={isChoosing}
            chosen={chosen}
            onChoose={choose}
            onOpen={(entry) => {
              onOpen(entry.key);
            }}
          />
        )}
      </div>
    </PanelCard>
  );
};

CataloguePanel.displayName = 'CataloguePanel';

export { CataloguePanel };
