import { useEffect, useRef, useState } from "react";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { hasRequestFailed } from "@ValenceContracts/functions/hasRequestFailed";
import { librariesByPlace } from "@ValenceClient/library/librariesByPlace";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import {
  ArrowDownWideNarrow as ArrowDownWideNarrowIcon,
  Film as FilmIcon,
  MoreHorizontal as MoreHorizontalIcon,
  Search as SearchIcon,
} from "@keyline-icons/react";
import {
  Eye as EyeFilledIcon,
  Plus as PlusFilledIcon,
  Search as SearchFilledIcon,
} from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { useLookAgainWhenShown } from "@ValenceClient/query/useLookAgainWhenShown";
import { freshnessOf } from "@ValenceClient/query/freshnessOf";
import { catalogueShown } from "@ValenceClient/requests/catalogueShown";
import { countTitleStatuses } from "@ValenceClient/requests/countTitleStatuses";
import { decideMediaRequests, searchMissing } from "@ValenceClient/requests/fetchMediaRequests";
import { catalogueTabsOf } from "@ValenceClient/requests/catalogueTabsOf";
import { LIBRARY_KIND_OF_TAB } from "@ValenceClient/requests/LIBRARY_KIND_OF_TAB";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { ToolbarChoice } from "@ValenceScreens/components/ToolbarChoice/ToolbarChoice";
import { libraryLookOf } from "@ValenceScreens/components/AdminArea/libraryLookOf";
import { GridSizeChooser } from "@ValenceScreens/components/GridSizeChooser/GridSizeChooser";
import { FreshnessNote } from "@ValenceScreens/components/FreshnessNote/FreshnessNote";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { readGridSize, saveGridSize } from "@ValenceScreens/library/gridSizePreference";
import { AskForMediaDialog } from "@ValenceScreens/components/AdminArea/components/AskForMediaDialog/AskForMediaDialog";
import { RefuseRequestDialog } from "@ValenceScreens/components/AdminArea/components/RefuseRequestDialog/RefuseRequestDialog";
import { TitlePage } from "@ValenceScreens/components/AdminArea/components/TitlePage/TitlePage";
import { CatalogueGrid } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/components/CatalogueGrid/CatalogueGrid";
import { CatalogueTiles } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/components/CatalogueTiles/CatalogueTiles";
import { FollowAllDialog } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/components/FollowAllDialog/FollowAllDialog";
import type { CatalogueTab, TitleStatus } from "@ValenceContracts/schemas/AdminCatalogue";
import type { CatalogueKind, CatalogueSort } from "@ValenceClient/requests/CatalogueView.types";
import type { MediaGridSize } from "@ValenceScreens/components/MediaGrid/MediaGrid.types";
import type { CataloguePanelProps } from "@ValenceScreens/components/AdminArea/components/CataloguePanel/CataloguePanel.types";
import { t } from "@ValenceI18n/t";
import { useAdminCommand } from "@ValenceScreens/admin/useAdminCommand";

const TAB_NAMES: Readonly<Record<CatalogueTab, string>> = {
  films: t("common.films"),
  shows: t("common.shows"),
  anime: t("common.anime"),
  music: t("common.music"),
  books: t("common.books"),
};

const PLACEHOLDERS: Readonly<Record<CatalogueTab, string>> = {
  films: t("screens.adminArea.cataloguePanel.findAFilm"),
  shows: t("screens.adminArea.cataloguePanel.findAShow"),
  anime: t("screens.adminArea.cataloguePanel.findAnAnime"),
  music: t("screens.adminArea.cataloguePanel.findAnArtistOrAlbum"),
  books: t("screens.adminArea.cataloguePanel.findABookOrAuthor"),
};

const KINDS: Readonly<
  Record<CatalogueTab, readonly { id: CatalogueKind; label: string }[] | null>
> = {
  films: null,
  shows: null,
  anime: null,
  music: [
    { id: "all", label: t("common.all") },
    { id: "artist", label: t("common.artists") },
    { id: "album", label: t("common.albums") },
  ],
  books: [
    { id: "all", label: t("common.all") },
    { id: "ebook", label: t("screens.adminArea.cataloguePanel.ebooks") },
    { id: "audiobook", label: t("screens.adminArea.cataloguePanel.audiobooks") },
  ],
};

const SORTS: readonly { id: CatalogueSort; label: string }[] = [
  { id: "recent", label: t("common.recentlyAdded") },
  { id: "title", label: t("common.title") },
];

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
  const [status, setStatus] = useState<TitleStatus | "all">("all");
  const [kind, setKind] = useState<CatalogueKind>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<CatalogueSort>("recent");
  const [size, setSize] = useState<MediaGridSize>(readGridSize);
  const [isAdding, setIsAdding] = useState(false);

  useAdminCommand("addTitle", () => {
    setIsAdding(true);
  });
  const [isFollowingAll, setIsFollowingAll] = useState(false);

  useAdminCommand("followAll", () => {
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

  const decide = (decision: "approve" | "refuse", reason = "") => {
    setIsDeciding(true);

    void decideMediaRequests(
      chosenRequests.map((request) => request.id),
      decision,
      reason,
    )
      .then(({ value, refusal }) => {
        if (value === null) {
          failed(refusal?.message ?? t("screens.adminArea.cataloguePanel.couldNotDecide"));

          return;
        }

        worked(
          t(
            decision === "approve"
              ? "screens.adminArea.cataloguePanel.countApproved"
              : "screens.adminArea.cataloguePanel.countDeclined",
            { count: value.decided.length },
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
          failed(refusal?.message ?? t("screens.adminArea.cataloguePanel.theSearchCouldNotStart"));

          return;
        }

        worked(
          value.searched === 0
            ? t("screens.adminArea.cataloguePanel.nothingIsMissing")
            : t("screens.adminArea.cataloguePanel.searchingAgainForCount", {
                count: value.searched,
              }),
        );
      })
      .then(reread)
      .finally(() => {
        setIsSearching(false);
      });
  };

  useAdminCommand("searchAllMissing", () => {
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
    <Card
      title={t("common.catalogue")}
      padding="none"
      className="min-h-[calc(100dvh-5.5rem)] [&>.v-card-body]:flex [&>.v-card-body]:flex-col"
      tabs={
        <CatalogueTiles
          counts={counts}
          total={inTab.length}
          value={status}
          onChange={(next) => {
            setStatus(next);
            setChosen(new Set());
          }}
        />
      }
      actions={
        <>
          <FreshnessNote {...freshnessOf([catalogue], isLookingAgain)} />
          <AlertDialog
            open={isConfirmingSearch}
            title={t("screens.adminArea.cataloguePanel.searchForEverythingMissing")}
            detail={t("screens.adminArea.cataloguePanel.searchForEverythingMissingDetail")}
            confirmLabel={t("common.search")}
            onOpenChange={(open) => {
              if (!open) {
                setIsConfirmingSearch(false);
              }
            }}
            onConfirm={() => {
              setIsConfirmingSearch(false);
              searchEverythingMissing();
            }}
          />

          <GroupedMenu
            label={t("common.actions")}
            icon={MoreHorizontalIcon}
            variant="secondary"
            size="xs"
            align="end"
            groups={[
              {
                items: [
                  {
                    id: "add",
                    label: t("screens.adminArea.cataloguePanel.addATitle"),
                    icon: PlusFilledIcon,
                    onChoose: () => {
                      setIsAdding(true);
                    },
                  },
                  {
                    id: "follow",
                    label: t("screens.adminArea.cataloguePanel.followAll"),
                    icon: EyeFilledIcon,
                    onChoose: () => {
                      setIsFollowingAll(true);
                    },
                  },
                  {
                    id: "search",
                    label: t("screens.adminArea.cataloguePanel.searchAllMissing"),
                    icon: SearchFilledIcon,
                    isDisabled: isSearching,
                    onChoose: () => {
                      setIsConfirmingSearch(true);
                    },
                  },
                ],
              },
            ]}
          >
            {t("common.actions")}
          </GroupedMenu>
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
          decide("refuse", reason);
        }}
      />

      <div className="sticky top-[calc(var(--valence-bar-over-page,0px)+var(--admin-chrome,0px))] z-20 flex flex-wrap items-center gap-2 border-b border-border bg-[var(--card-face)] px-2 py-1.5">
        {tabs.length < 2 ? null : (
          <ToolbarChoice
            label={t("screens.adminArea.cataloguePanel.kindsOfLibrary")}
            options={tabs.map((id) => {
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
                    : t("screens.adminArea.cataloguePanel.count.nameFailed", {
                        name: TAB_NAMES[id],
                        count: failed,
                      }),
                icon: libraryLookOf(LIBRARY_KIND_OF_TAB[id], null).icon,
              };
            })}
            value={tab}
            onValueChange={(next) => {
              const found = tabs.find((one) => one === next);

              if (found !== undefined) {
                setKind("all");
                setLibraryId(null);
                setChosen(new Set());
                onTab(found);
              }
            }}
          />
        )}

        {tabLibraries.length < 2 ? null : (
          <ToolbarChoice
            label={t("common.whichLibrary")}
            options={[
              { id: "all", label: t("screens.adminArea.cataloguePanel.allLibraries") },
              ...librariesByPlace(tabLibraries, faces.data ?? []).map((one) => ({
                id: one.library.id,
                label: one.library.name,
                group: one.group,
              })),
            ]}
            value={library?.id ?? "all"}
            onValueChange={(next) => {
              setLibraryId(next === "all" ? null : next);
              setChosen(new Set());
            }}
          />
        )}

        {kinds === null ? null : (
          <ToolbarChoice
            label={t("common.kind")}
            options={kinds}
            value={kind}
            onValueChange={(next) => {
              const found = kinds.find((one) => one.id === next);

              if (found !== undefined) {
                setKind(found.id);
              }
            }}
          />
        )}

        <ToolbarChoice
          label={t("screens.adminArea.cataloguePanel.sort")}
          icon={ArrowDownWideNarrowIcon}
          options={SORTS}
          value={sort}
          onValueChange={(next) => {
            const found = SORTS.find((one) => one.id === next);

            if (found !== undefined) {
              setSort(found.id);
            }
          }}
        />

        <div className="ms-auto flex flex-wrap items-center gap-2">
          {counts.toApprove === 0 ? null : isChoosing ? (
            <span className="flex items-center gap-2">
              <span className="text-sm text-muted">
                {t("common.count.selected", { count: chosenRequests.length })}
              </span>

              <Button
                variant="secondary"
                size="sm"
                loading={isDeciding}
                disabled={chosenRequests.length === 0}
                onClick={() => {
                  decide("approve");
                }}
              >
                {t("common.approve")}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                disabled={isDeciding || chosenRequests.length === 0}
                onClick={() => {
                  setIsDeclining(true);
                }}
              >
                {t("common.refuse")}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsChoosing(false);
                  setChosen(new Set());
                }}
              >
                {t("common.done")}
              </Button>
            </span>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setIsChoosing(true);
              }}
            >
              {t("screens.adminArea.cataloguePanel.chooseSeveral")}
            </Button>
          )}

          <Input
            size="sm"
            icon={SearchIcon}
            type="search"
            aria-label={t("common.findATitle")}
            value={query}
            onValueChange={setQuery}
            placeholder={PLACEHOLDERS[tab]}
            className="w-52"
          />

          <GridSizeChooser
            value={size}
            onValueChange={(next) => {
              setSize(next);
              saveGridSize(next);
            }}
          />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        {catalogue.isLoadingError ? (
          <ErrorState
            tryAgainLabel={t("common.tryAgain")}
            size="section"
            className="flex-1"
            title={t("screens.adminArea.cataloguePanel.theCatalogueCouldNotBeRead")}
            tryingAgain={catalogue.isFetching}
            onTryAgain={() => {
              void catalogue.refetch();
            }}
          />
        ) : catalogue.isPending ? (
          <Spinner center="area" size="sm" label={t("screens.adminArea.cataloguePanel.reading")} />
        ) : shown.length === 0 ? (
          <EmptyState
            icon={inTab.length === 0 ? FilmIcon : SearchIcon}
            size="section"
            className="flex-1"
            title={
              inTab.length === 0
                ? t("ui.dataTable.nothingHereYet")
                : t("screens.adminArea.cataloguePanel.nothingMatches")
            }
          />
        ) : (
          <CatalogueGrid
            entries={shown}
            size={size}
            isSquare={tab === "music"}
            isChoosing={isChoosing}
            chosen={chosen}
            onChoose={choose}
            onOpen={(entry) => {
              onOpen(entry.key);
            }}
          />
        )}
      </div>
    </Card>
  );
};

CataloguePanel.displayName = "CataloguePanel";

export { CataloguePanel };
