import { exclusionOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/exclusionOf";
import { ExtraChoiceDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/ExtraChoiceDialog/ExtraChoiceDialog";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { TitleChapters } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleChapters/TitleChapters";
import { SkipMarkers } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/SkipMarkers/SkipMarkers";
import { EpisodeNumberDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/EpisodeNumberDialog/EpisodeNumberDialog";
import { EpisodeOrderPicker } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/EpisodeOrderPicker/EpisodeOrderPicker";
import { SeasonSourceDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/SeasonSourceDialog/SeasonSourceDialog";
import { nameOfCatalogueShow } from "@ValenceScreens/admin/nameOfCatalogueShow";
import { TitleVersions } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleVersions/TitleVersions";
import { useMemo, useState } from "react";
import { motion, useReducedMotionConfig } from "motion/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { TomatoMark } from "@ValenceScreens/components/TomatoMark/TomatoMark";
import { FormattedNumber } from "@ValenceLabs/core/components/FormattedNumber/FormattedNumber";
import { MediaFacts } from "@ValenceScreens/components/MediaFacts/MediaFacts";
import { TitleBadges } from "@ValenceScreens/components/TitleBadges/TitleBadges";
import { HOME, writeLocation } from "@ValenceClient/navigation/readLocation";
import { showIdOf } from "@ValenceClient/library/showIdOf";
import { MediaDetailDialog } from "@ValenceScreens/components/MediaDetailDialog/MediaDetailDialog";
import { ShowDialog } from "@ValenceScreens/components/ShowDialog/ShowDialog";
import { artworkRevisions } from "@ValenceClient/library/artworkRevisions";
import {
  ChevronLeft as ChevronLeftIcon,
  MoveLeft as MoveLeftIcon,
  MoveRight as MoveRightIcon,
} from "@keyline-icons/react";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { requestsQueries } from "@ValenceClient/query/requestsQueries";
import { describeReencodeState } from "@ValenceClient/admin/describeReencodeState";
import { describeRange } from "@ValenceClient/library/describeRange";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { sharpestStepOf } from "@ValenceCore/functions/sharpestStepOf";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { TabPanel } from "@ValenceLabs/core/components/TabPanel/TabPanel";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { revealTransition } from "@ValenceLabs/core/animations/revealTransition";
import { revealVariants } from "@ValenceLabs/core/animations/revealVariants";
import { TitleDetails } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/TitleDetails";
import { TitleHistory } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleHistory/TitleHistory";
import { TitlePartPage } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitlePartPage/TitlePartPage";
import { TitleCollections } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleCollections/TitleCollections";
import { EpisodeTable } from "@ValenceScreens/components/AdminArea/components/EpisodeTable/EpisodeTable";
import { folderOf } from "@ValenceCore/functions/folderOf";
import { RefreshTitleDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/RefreshTitleDialog/RefreshTitleDialog";
import { useTitleChange } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/useTitleChange";
import { unmatchTitle } from "@ValenceClient/admin/unmatchTitle";
import { watchJob } from "@ValenceScreens/components/AdminArea/scanCoordinator";
import { SeasonList } from "@ValenceScreens/components/AdminArea/components/SeasonList/SeasonList";
import { seasonsOfShow } from "@ValenceScreens/components/AdminArea/components/MediaPanel/seasonsOfShow";
import { nameSeason } from "@ValenceClient/library/nameSeason";
import { localDayOf } from "@ValenceCore/functions/localDayOf";
import { FIELDS_OF_KIND } from "@ValenceContracts/schemas/TitleEdit";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";
import { describeAudio } from "@ValenceScreens/components/AdminArea/components/MediaPanel/describeAudio";
import { describeNumber } from "@ValenceScreens/components/AdminArea/components/MediaPanel/describeNumber";
import { describeTitle } from "@ValenceScreens/components/AdminArea/components/MediaPanel/describeTitle";
import { t } from "@ValenceI18n/t";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { MediaTitle } from "@ValenceScreens/components/AdminArea/components/MediaPanel/MediaTitle.types";
import type { MediaTitlePageProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/MediaTitlePage.types";
import type { ReactNode } from "react";
import {
  AppWindow as AppWindowFilledIcon,
  ArrowUpRight as ArrowUpRightFilledIcon,
  Hash as HashFilledIcon,
  Lock as LockFilledIcon,
  Unlock as UnlockFilledIcon,
  RefreshCw as RefreshCwFilledIcon,
  Unlink as UnlinkFilledIcon,
  Wrench as WrenchFilledIcon,
} from "@keyline-icons/react/fill";
import type { FolderColumn } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/FolderView.types";
import type { MenuChoice } from "@ValenceScreens/components/GroupedMenu/GroupedMenu.types";
import type { Library, MediaSummary } from "@ValenceContracts/schemas/Library";
import type { LibraryEntry } from "@ValenceContracts/schemas/LibraryFiles";
import { MediaTitleHero } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/MediaTitleHero/MediaTitleHero";
import { FolderView } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/FolderView";
import type {
  TitlePlace,
  TitleTab,
} from "@ValenceScreens/components/AdminArea/components/MediaPanel/TitlePlace.types";
import { ArtworkChooser } from "@ValenceScreens/components/AdminArea/components/ArtworkChooser/ArtworkChooser";
import { TitlePeople } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitlePeople/TitlePeople";
import { TITLE_TABS } from "@ValenceScreens/components/AdminArea/components/MediaPanel/TITLE_TABS";
import { useShortcut } from "@ValenceLabs/core/functions/useShortcut";
import type { TitleEpisode, TitleSeason } from "@ValenceClient/requests/seasonsOfTitle";

const NOWHERE: TitlePlace = { tab: "details", season: null, episode: null, isSeasonPage: false };

const NO_LIBRARIES: readonly Library[] = [];

const FILE_ONLY: readonly string[] = [
  "rebuild",
  "find-subtitles",
  "preview-moment",
  "reencode",
  "kept-copies",
];

const ALREADY_A_FILE_ACTION: readonly string[] = ["leave-out", "show-in-files", "delete"];

const EPISODE_BUTTONS: readonly string[] = ["find-subtitles", "reencode"];

/**
 * Every file a title is made of, down to the versions of each.
 *
 * @param title - The title.
 * @returns Its files, each as a row of its own.
 */
const leavesOf = (title: MediaTitle): MediaTitle[] =>
  title.parts.length === 0 ? [title] : title.parts.flatMap(leavesOf);

/**
 * Says what a title is matched to in the catalogue: a TMDB number, another catalogue's id, or only
 * that it is matched.
 *
 * @param title - The title.
 * @returns What to say, or nothing when it is not matched.
 */
const describeMatch = (title: MediaTitle): string | null => {
  const id = title.lead.externalId;

  if (!title.isMatched) {
    return null;
  }

  if (id === null || id === undefined) {
    return t("screens.importWizard.importReportView.matched");
  }

  return /^\d+$/u.test(id) ? [t("screens.adminArea.sourcedField.tmdb"), id].join(" ") : id;
};

const NO_EXCLUDED: ReadonlySet<string> = new Set();

/**
 * One title opened from Media: its poster, the facts of it and its match, what can be done to it,
 * its files with their quality and sound, and any re-encodes asked of them.
 *
 * @param title - The title.
 * @param library - The library it is in.
 * @param actionsFor - What can be done to the title and to each of its files.
 * @param place - Where it is on the disk, where known.
 * @param paths - Where each file is, by its item.
 * @param onCorrect - Opens Fix match for one file of the title, such as a version to split off.
 * @param onOpenFolder - Called with a folder to open in Files, where the file manager is offered.
 * @param onOpenInCatalogue - Called with where the title is in the Catalogue, where it can be opened.
 * @param onBack - Called to go back to every title.
 * @param onPrevious - Opens the title before this one in the list, where there is one.
 * @param onNext - Opens the title after this one in the list, where there is one.
 * @param titlePlace - Which tab, season and episode to show, where the address keeps them.
 * @param onTitlePlace - Told where the page has moved to, where the address keeps it.
 * @param libraries - Every library, for the file manager on the Files tab.
 * @param mayManageFiles - Whether whoever is looking may delete and move the title's files.
 * @param onFilesChanged - Told that something on the disk changed on the Files tab.
 * @param onScan - Asked to scan a library once something is uploaded into the title's folder.
 */
const MediaTitlePage = ({
  title,
  library,
  actionsFor,
  excludedIds = NO_EXCLUDED,
  place,
  paths,
  onOpenFolder,
  onCorrect,
  onOpenInCatalogue,
  onBack,
  onPrevious,
  onNext,
  titlePlace,
  onTitlePlace,
  libraries = NO_LIBRARIES,
  mayManageFiles = false,
  onFilesChanged,
  onScan,
}: MediaTitlePageProps) => {
  const [localPlace, setLocalPlace] = useState<TitlePlace>(NOWHERE);
  const at = titlePlace ?? localPlace;
  const moveTo = onTitlePlace ?? setLocalPlace;
  const [isRefreshOpen, setIsRefreshOpen] = useState(false);
  const [isUnmatching, setIsUnmatching] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isNumbering, setIsNumbering] = useState(false);
  const [isSourcing, setIsSourcing] = useState(false);
  const [markingExtra, setMarkingExtra] = useState<{
    mediaId: string;
    name: string;
    isExtra: boolean;
  } | null>(null);
  const cache = useQueryClient();
  const metadata = useQuery(adminQueries.titleMetadata(title.lead.id, "title"));
  const router = useRouter({ warn: false });
  const fields = metadata.data?.fields;
  const wordsOf = (field: "genres" | "tags"): string[] => {
    const value = fields?.[field]?.value;

    return Array.isArray(value)
      ? value.filter((word): word is string => typeof word === "string")
      : [];
  };
  const words = [...wordsOf("genres"), ...wordsOf("tags")];
  const detail = useQuery(libraryQueries.detail(title.lead.id));
  const tomato = detail.data?.metadata.rottenTomatoes ?? null;
  const showId = title.kind === "series" ? showIdOf(title.lead) : null;
  const [isInTheApp, setIsInTheApp] = useState(false);
  const shows = useQuery({
    ...libraryQueries.shows(title.libraryId),
    enabled: isInTheApp && title.kind === "series",
  });
  const shownShow = shows.data?.find((one) => one.id === showId) ?? null;
  const play = (media: MediaSummary) => {
    void router.navigate({ href: writeLocation({ ...HOME, playing: media.id }) });
  };
  const { change } = useTitleChange(title.lead.id, "title");
  const tabs = TITLE_TABS.filter(
    (one) =>
      (one !== "seasons" || title.kind === "series") && (one !== "artwork" || title.isMatched),
  );
  const tab = tabs.includes(at.tab) ? at.tab : "details";

  const prefersReducedMotion = useReducedMotionConfig();
  const show = useQuery({
    ...libraryQueries.show(
      title.libraryId,
      title.kind === "series" ? (title.lead.seriesId ?? null) : null,
    ),
    enabled: title.kind === "series" && title.lead.seriesId !== null,
  });
  const reencodes = useQuery(adminQueries.reencodes());
  const requesting = useQuery(requestsQueries.availability());
  const catalogue = useQuery({
    ...requestsQueries.titleCatalogue(),
    enabled: requesting.data?.isEnabled === true,
  });

  const requests = useQuery({
    ...requestsQueries.mediaRequests(),
    enabled: title.kind === "series" && requesting.data?.isEnabled === true,
  });
  const showTmdbId = show.data?.tmdbId ?? null;
  const asked =
    requests.data?.filter((one) => one.kind === "series" && one.tmdbId === showTmdbId) ?? null;
  const showRequest = asked?.find((one) => one.libraryId === title.libraryId) ?? null;
  const areRequestsRead = requesting.data?.isEnabled === true && asked !== null;
  const seasons = useMemo(
    () =>
      show.data === undefined || show.data === null
        ? []
        : seasonsOfShow(
            show.data,
            paths,
            localDayOf(),
            areRequestsRead ? { request: showRequest } : null,
          ),
    [show.data, paths, areRequestsRead, showRequest],
  );

  /**
   * Opens an episode's page.
   *
   * @param season - The season it is in.
   * @param episode - The episode.
   * @param tab - The tab to open it on, where stepping from one episode to the next keeps it.
   */
  const openEpisode = (season: TitleSeason, episode: TitleEpisode, tab: TitleTab = NOWHERE.tab) => {
    if (episode.mediaId === null || episode.mediaId === undefined) {
      return;
    }

    moveTo({ ...NOWHERE, tab, season: season.season, episode: episode.mediaId });
  };

  /**
   * The first file of a season, which its details are read and kept through.
   *
   * @param season - The season.
   * @returns The file, or nothing where none of it is here.
   */
  const fileOfSeason = (season: TitleSeason): string | null =>
    season.episodes.find((episode) => episode.mediaId !== null && episode.mediaId !== undefined)
      ?.mediaId ?? null;

  /**
   * Opens a season's page.
   *
   * @param season - The season.
   * @param tab - The tab to open it on, where stepping from one season to the next keeps it.
   */
  const openSeasonPage = (season: number, tab: TitleTab = NOWHERE.tab) => {
    moveTo({ ...NOWHERE, tab, season, isSeasonPage: true });
  };

  const episodeSeason = seasons.find((one) =>
    one.episodes.some((episode) => at.episode !== null && episode.mediaId === at.episode),
  );
  const editable = (episodeSeason?.episodes ?? []).filter(
    (episode) => episode.mediaId !== null && episode.mediaId !== undefined,
  );
  const openAt = editable.findIndex((episode) => episode.mediaId === at.episode);
  const openEpisodeOf = openAt < 0 ? undefined : editable[openAt];
  const before = openAt > 0 ? editable[openAt - 1] : undefined;
  const after = openAt >= 0 ? editable[openAt + 1] : undefined;
  const pagedSeasons = seasons.filter((one) => fileOfSeason(one) !== null);
  const seasonPageAt =
    openEpisodeOf !== undefined || !at.isSeasonPage
      ? -1
      : pagedSeasons.findIndex((one) => one.season === at.season);
  const seasonPage = seasonPageAt < 0 ? undefined : pagedSeasons[seasonPageAt];
  const sourced = useQuery(
    adminQueries.seasonSource(
      seasonPage === undefined || !title.isMatched ? null : fileOfSeason(seasonPage),
    ),
  );
  const seasonFrom = seasonPage === undefined ? null : (sourced.data?.source ?? null);
  const isPartPage = openEpisodeOf !== undefined || seasonPage !== undefined;

  useShortcut("K", isPartPage ? undefined : onPrevious);
  useShortcut("J", isPartPage ? undefined : onNext);

  const leaves = leavesOf(title);
  const leafIds = new Set(leaves.map((leaf) => leaf.lead.id));
  const catalogueEntry =
    catalogue.data?.find(
      (entry) =>
        (entry.mediaId !== null && leafIds.has(entry.mediaId)) ||
        (title.lead.externalId !== null &&
          title.lead.externalId !== undefined &&
          entry.catalogueId === title.lead.externalId &&
          (entry.kind === "film") === (title.kind === "film")),
    ) ?? null;
  const pastReencodes = (reencodes.data ?? []).filter((one) => leafIds.has(one.mediaId));
  const titleActions = actionsFor(title);
  const everyAction = titleActions.flat();
  const fix = everyAction.find((one) => one.id === "wrong-match");

  /**
   * Follows a job reading the title again, showing that it is being refreshed until it is done.
   *
   * @param jobId - The job, or nothing where the work is already done.
   */
  const follow = (jobId: string | null) => {
    if (jobId === null) {
      return;
    }

    setIsRefreshing(true);
    void watchJob(title.libraryId, "library.readAgain", jobId).finally(() => {
      setIsRefreshing(false);
      artworkRevisions.bump([...leafIds]);
      void cache.invalidateQueries({ queryKey: libraryQueries.key });
      void cache.invalidateQueries({ queryKey: adminQueries.key });
    });
  };

  const unlocked =
    metadata.data === undefined
      ? []
      : FIELDS_OF_KIND[metadata.data.subject.kind].filter((field) => {
          const state = metadata.data.fields[field];

          return (
            field !== "note" &&
            state !== undefined &&
            state.source !== "edited" &&
            state.source !== "locked"
          );
        });
  const locked =
    metadata.data === undefined
      ? []
      : FIELDS_OF_KIND[metadata.data.subject.kind].filter(
          (field) => metadata.data.fields[field]?.source === "locked",
        );
  const moreActions = [
    [
      ...(unlocked.length === 0
        ? []
        : [
            {
              id: "lock",
              label: t("screens.adminArea.mediaTitlePage.lockAllFields"),
              icon: LockFilledIcon,
              onChoose: () => {
                void change(
                  { lock: unlocked },
                  t("screens.adminArea.mediaTitlePage.lockedEveryField"),
                ).then((outcome) => {
                  if (!outcome.isSaved) {
                    failed(outcome.reason);
                  }
                });
              },
            },
          ]),
      ...(locked.length === 0
        ? []
        : [
            {
              id: "unlock",
              label: t("screens.adminArea.mediaPanel.unlockAllFields"),
              icon: UnlockFilledIcon,
              onChoose: () => {
                void change(
                  { reset: locked },
                  t("screens.adminArea.mediaTitlePage.unlockedEveryField"),
                ).then((outcome) => {
                  if (!outcome.isSaved) {
                    failed(outcome.reason);
                  }
                });
              },
            },
          ]),
      ...(title.isMatched
        ? [
            {
              id: "unmatch",
              label: t("screens.adminArea.mediaTitlePage.unmatch"),
              icon: UnlinkFilledIcon,
              onChoose: () => {
                setIsUnmatching(true);
              },
            },
          ]
        : []),
    ],
    ...titleActions.map((group) =>
      group.filter(
        (one) =>
          one.id !== "wrong-match" &&
          one.id !== "refresh" &&
          !(title.kind === "film" && FILE_ONLY.includes(one.id)),
      ),
    ),
  ].filter((group) => group.length > 0);
  const match = describeMatch(title);
  const totalBytes = leaves.reduce((sum, leaf) => sum + (leaf.lead.sizeBytes ?? 0), 0);
  const filesWord = t("common.files");
  const nameOfLeaf = (leaf: MediaTitle) =>
    leaf.kind === "episode"
      ? `S${(leaf.lead.seasonNumber ?? 0).toString()} ${describeNumber(leaf.lead)} · ${leaf.name}`
      : leaf.kind === "version"
        ? leaf.name
        : (paths[leaf.lead.id]?.split("/").pop() ?? leaf.name);

  const leafById = new Map(leaves.map((leaf) => [leaf.lead.id, leaf]));
  const leafNames = new Set(
    leaves.flatMap((leaf) => {
      const file = paths[leaf.lead.id];

      return file === undefined ? [] : [file.split("/").at(-1) ?? file];
    }),
  );
  const isLooseInLibrary = place !== null && place.folder === library?.path;

  /**
   * Whether an entry of the title's folder belongs on its Files tab: none of another title's, and
   * in a library's own folder, only this title's files and what belongs with them.
   *
   * @param entry - The entry.
   * @returns Whether to show it.
   */
  const keepsHere = (entry: LibraryEntry): boolean => {
    const isOurs =
      entry.titleId === title.id ||
      (entry.belongsTo !== null && entry.belongsTo !== undefined && leafNames.has(entry.belongsTo));

    if (isLooseInLibrary) {
      return isOurs;
    }

    return (
      isOurs ||
      ((entry.titleId === null || entry.titleId === undefined) &&
        (entry.belongsTo === null || entry.belongsTo === undefined))
    );
  };

  /**
   * What can be done to the file an entry is, as Media offers it, less what the file manager
   * already does to any file.
   *
   * @param entry - The entry.
   * @returns The groups of actions.
   */
  const mediaActionsOf = (entry: LibraryEntry): MenuChoice[][] => {
    const leaf = entry.mediaId === null ? undefined : leafById.get(entry.mediaId);
    const { mediaId } = entry;
    const extraItems: MenuChoice[][] =
      title.kind !== "film" || mediaId === null || mediaId === title.lead.id || entry.isFolder
        ? []
        : [
            [
              {
                id: "extra",
                label: t("screens.adminArea.extraChoice.markAsAnExtra"),
                onChoose: () => {
                  setMarkingExtra({ mediaId, name: entry.name, isExtra: entry.status === "extra" });
                },
              },
            ],
          ];

    return [
      ...(leaf === undefined
        ? []
        : actionsFor(leaf)
            .map((group) => group.filter((one) => !ALREADY_A_FILE_ACTION.includes(one.id)))
            .filter((group) => group.length > 0)),
      ...extraItems,
    ];
  };

  /**
   * Draws something of the video an entry is, or a dash for anything else.
   *
   * @param entry - The entry.
   * @param draw - What to draw of the video.
   * @returns What to show.
   */
  const ofVideo = (entry: LibraryEntry, draw: (leaf: MediaTitle) => ReactNode): ReactNode => {
    const leaf = entry.mediaId === null ? undefined : leafById.get(entry.mediaId);

    return leaf === undefined ? <span className="text-muted">—</span> : draw(leaf);
  };

  const mediaColumns: FolderColumn[] = [
    {
      id: "quality",
      header: t("common.quality"),
      cell: (entry) =>
        ofVideo(entry, (leaf) => {
          const range = describeRange(leaf.lead.videoRange);

          return (
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-text">{sharpestStepOf(leaf.lead)?.label ?? "—"}</span>
              {range === null ? null : <Badge size="sm">{range}</Badge>}
            </span>
          );
        }),
    },
    {
      id: "video",
      header: t("common.video"),
      cell: (entry) =>
        ofVideo(entry, (leaf) => (
          <span className="text-muted">{leaf.lead.videoCodec.toUpperCase()}</span>
        )),
    },
    {
      id: "audio",
      header: t("common.audio"),
      cell: (entry) =>
        ofVideo(entry, (leaf) => (
          <span className="whitespace-nowrap text-muted">{describeAudio(leaf.lead)}</span>
        )),
    },
    {
      id: "length",
      header: t("screens.adminArea.titlePage.trackTable.length"),
      cell: (entry) =>
        ofVideo(entry, (leaf) => (
          <span className="tabular-nums text-muted">
            {formatDuration(leaf.lead.durationSeconds)}
          </span>
        )),
    },
  ];

  const fileColumns: DataTableColumn<MediaTitle>[] = [
    {
      id: "name",
      header:
        title.kind === "series" ? t("common.episode") : t("desktop.main.theApplicationMenu.file"),
      accessorFn: (leaf) => leaf.order,
      cell: ({ row }) => <span className="truncate text-text">{nameOfLeaf(row.original)}</span>,
    },
    {
      id: "quality",
      header: t("common.quality"),
      meta: { hidesOnPhones: true },
      cell: ({ row }) => {
        const range = describeRange(row.original.lead.videoRange);

        return (
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="text-text">{sharpestStepOf(row.original.lead)?.label ?? "—"}</span>
            {range === null ? null : <Badge size="sm">{range}</Badge>}
          </span>
        );
      },
    },
    {
      id: "video",
      header: t("common.video"),
      meta: { hidesOnPhones: true },
      cell: ({ row }) => (
        <span className="text-muted">{row.original.lead.videoCodec.toUpperCase()}</span>
      ),
    },
    {
      id: "audio",
      header: t("common.audio"),
      meta: { hidesOnPhones: true },
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-muted">{describeAudio(row.original.lead)}</span>
      ),
    },
    {
      id: "length",
      header: t("screens.adminArea.titlePage.trackTable.length"),
      meta: { hidesOnPhones: true },
      cell: ({ row }) => (
        <span className="tabular-nums text-muted">
          {formatDuration(row.original.lead.durationSeconds)}
        </span>
      ),
    },
    {
      id: "size",
      header: t("common.size"),
      cell: ({ row }) => (
        <span className="tabular-nums text-muted">
          {row.original.lead.sizeBytes === null || row.original.lead.sizeBytes === undefined
            ? "—"
            : formatBytes(row.original.lead.sizeBytes)}
        </span>
      ),
    },
    {
      id: "act",
      header: "",
      enableSorting: false,
      meta: { end: true },
      cell: ({ row }) => {
        const groups = actionsFor(row.original);

        return groups.length === 0 ? null : (
          <GroupedMenu
            label={t("common.actionsForName", { name: row.original.name })}
            groups={groups.map((items) => ({ items }))}
          />
        );
      },
    },
  ];

  if ((at.episode !== null || at.isSeasonPage) && title.kind === "series" && show.isPending) {
    return <Spinner center="area" size="sm" label={t("common.loading")} />;
  }

  const mediaCrumb = { value: "media", label: t("common.media") };
  const showCrumb = { value: "show", label: title.name };

  /**
   * Follows a step of a season's or an episode's trail back up.
   *
   * @param id - The step pressed.
   * @param season - The season the page is in.
   */
  const followTrail = (id: string, season: number) => {
    if (id === "media") {
      onBack();
    } else if (id === "show") {
      moveTo({ ...NOWHERE, tab: "seasons", season });
    } else if (id === "season") {
      openSeasonPage(season);
    }
  };

  const day = (date: string | null) =>
    date === null
      ? null
      : new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { dateStyle: "medium" });

  if (episodeSeason !== undefined && openEpisodeOf !== undefined && at.episode !== null) {
    const episodeId = at.episode;
    const leaf = leafById.get(episodeId);
    const seasonName = episodeSeason.name ?? nameSeason(episodeSeason.season);
    const code = t("common.searchWhatEpisode", {
      season: episodeSeason.season.toString().padStart(2, "0"),
      episode: openEpisodeOf.episode.toString().padStart(2, "0"),
    });
    const name = openEpisodeOf.title === "" ? code : openEpisodeOf.title;
    const file = openEpisodeOf.path;
    const fileName = file === null ? null : (file.split(/[\\/]/u).at(-1) ?? file);
    const quality = leaf === undefined ? null : (sharpestStepOf(leaf.lead)?.label ?? null);
    const leafRange = leaf === undefined ? null : describeRange(leaf.lead.videoRange);
    const every = leaf === undefined ? [] : actionsFor(leaf);
    const buttons = every.flat().filter((one) => EPISODE_BUTTONS.includes(one.id));
    const groups = every
      .map((group) =>
        group.filter((one) => one.id !== "wrong-match" && !EPISODE_BUTTONS.includes(one.id)),
      )
      .filter((group) => group.length > 0);
    const aired = day(openEpisodeOf.airDate);

    return (
      <TitlePartPage
        key={episodeId}
        scope="episode"
        mediaId={episodeId}
        {...(title.isMatched
          ? { artworkPart: { season: episodeSeason.season, episode: openEpisodeOf.episode } }
          : {})}
        name={name}
        aside={code}
        imageUrl={artworkUrl(episodeId, "backdrop", { size: "medium" })}
        trail={[
          mediaCrumb,
          showCrumb,
          { value: "season", label: seasonName },
          { value: "here", label: name },
        ]}
        onTrail={(id) => {
          followTrail(id, episodeSeason.season);
        }}
        badges={
          <>
            {quality === null ? null : <Badge size="sm">{quality}</Badge>}
            {leafRange === null ? null : <Badge size="sm">{leafRange}</Badge>}
          </>
        }
        facts={[
          { label: t("common.show"), value: title.name },
          ...(aired === null
            ? []
            : [{ label: t("screens.adminArea.titleDetails.airDate"), value: aired }]),
          ...(leaf === undefined
            ? []
            : [
                {
                  label: t("screens.adminArea.titlePage.trackTable.length"),
                  value: formatDuration(leaf.lead.durationSeconds),
                },
                {
                  label: t("common.size"),
                  value: formatBytes(leaf.lead.sizeBytes ?? 0),
                },
                {
                  label: t("common.added"),
                  value: new Date(leaf.addedAt).toLocaleDateString(undefined, {
                    dateStyle: "medium",
                  }),
                },
              ]),
        ]}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setIsNumbering(true);
              }}
            >
              {t("screens.adminArea.episodeNumberDialog.changeTheEpisode")}
              <Icon of={HashFilledIcon} size={14} />
            </Button>
            <EpisodeNumberDialog
              key={`${episodeId}-${isNumbering.toString()}`}
              mediaId={episodeId}
              season={episodeSeason.season}
              episode={openEpisodeOf.episode}
              isOpen={isNumbering}
              onClose={() => {
                setIsNumbering(false);
              }}
              onChanged={follow}
            />
            {buttons.map((one) => (
              <Button
                key={one.id}
                variant="secondary"
                size="sm"
                disabled={one.isDisabled === true}
                onClick={one.onChoose}
                icon={one.icon}
              >
                {one.label}
              </Button>
            ))}
            {groups.length === 0 ? null : (
              <GroupedMenu
                label={t("common.actionsForName", { name })}
                size="sm"
                groups={groups.map((items) => ({ items }))}
              />
            )}
          </>
        }
        tab={at.tab}
        onTab={(tab) => {
          moveTo({ ...at, tab });
        }}
        filesLabel={t("desktop.main.theApplicationMenu.file")}
        files={
          <div className="flex flex-col gap-4">
            <TitleChapters mediaId={episodeId} name={name} />
            <SkipMarkers mediaId={episodeId} isEpisode />
            <Card title={t("desktop.main.theApplicationMenu.file")} padding="none">
              {place === null || file === null ? (
                <DataTable
                  label={t("desktop.main.theApplicationMenu.file")}
                  columns={fileColumns}
                  rows={leaf === undefined ? [] : [leaf]}
                  getRowId={(row) => row.id}
                />
              ) : (
                <FolderView
                  key={file}
                  libraries={libraries}
                  mayDelete={mayManageFiles}
                  root={folderOf(file)}
                  onChanged={() => {
                    onFilesChanged?.();
                  }}
                  onScan={(scanned) => {
                    onScan?.(scanned);
                  }}
                  hidesTitles
                  keeps={(entry) =>
                    entry.mediaId === episodeId ||
                    (fileName !== null && entry.belongsTo === fileName)
                  }
                  columns={mediaColumns}
                  actionsOf={mediaActionsOf}
                />
              )}
            </Card>
          </div>
        }
        onPrevious={
          before === undefined
            ? undefined
            : () => {
                openEpisode(episodeSeason, before, at.tab);
              }
        }
        onNext={
          after === undefined
            ? undefined
            : () => {
                openEpisode(episodeSeason, after, at.tab);
              }
        }
      />
    );
  }

  if (seasonPage !== undefined) {
    const seasonFile = fileOfSeason(seasonPage);
    const seasonName = seasonPage.name ?? nameSeason(seasonPage.season);
    const held = seasonPage.episodes.filter((episode) => episode.part === "library").length;
    const seasonLeaves = leaves.filter((leaf) => leaf.lead.seasonNumber === seasonPage.season);
    const firstAired = seasonPage.episodes.find((episode) => episode.airDate !== null)?.airDate;
    const aired = day(firstAired ?? null);
    const previousSeason = pagedSeasons[seasonPageAt - 1];
    const nextSeason = pagedSeasons[seasonPageAt + 1];

    return seasonFile === null ? null : (
      <TitlePartPage
        key={`season:${seasonPage.season.toString()}`}
        scope="season"
        mediaId={seasonFile}
        {...(title.isMatched ? { artworkPart: { season: seasonPage.season, episode: null } } : {})}
        name={seasonName}
        aside={aired === null ? null : (firstAired?.slice(0, 4) ?? null)}
        imageUrl={
          title.posterFrom === null
            ? null
            : artworkUrl(title.posterFrom, "poster", { size: "medium" })
        }
        trail={[mediaCrumb, showCrumb, { value: "here", label: seasonName }]}
        onTrail={(id) => {
          followTrail(id, seasonPage.season);
        }}
        badges={null}
        facts={[
          { label: t("common.show"), value: title.name },
          {
            label: t("common.episodes"),
            value: t("screens.adminArea.titlePage.seasonList.heldOfTotal", {
              held: held.toString(),
              total: seasonPage.episodes.length.toString(),
            }),
          },
          ...(aired === null
            ? []
            : [{ label: t("screens.adminArea.titleDetails.airDate"), value: aired }]),
          {
            label: t("common.size"),
            value: formatBytes(
              seasonLeaves.reduce((sum, leaf) => sum + (leaf.lead.sizeBytes ?? 0), 0),
            ),
          },
          ...(seasonFrom === null
            ? []
            : [
                {
                  label: t("screens.adminArea.seasonSourceDialog.episodesFrom"),
                  value: t("screens.adminArea.seasonSourceDialog.showSeason", {
                    show: nameOfCatalogueShow(seasonFrom),
                    season: seasonFrom.externalSeason.toString(),
                  }),
                },
              ]),
        ]}
        actions={
          sourced.data?.canChoose === true ? (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setIsSourcing(true);
                }}
              >
                {t("screens.adminArea.seasonSourceDialog.fixSeasonMatch")}
                <Icon of={WrenchFilledIcon} size={14} />
              </Button>
              <SeasonSourceDialog
                key={`${seasonFile}-${isSourcing.toString()}`}
                mediaId={seasonFile}
                showName={title.name}
                ownExternalId={title.lead.externalId ?? null}
                current={seasonFrom}
                isOpen={isSourcing}
                onClose={() => {
                  setIsSourcing(false);
                }}
                onChanged={follow}
              />
            </>
          ) : null
        }
        tab={at.tab}
        onTab={(tab) => {
          moveTo({ ...at, tab });
        }}
        filesLabel={t("common.episodes")}
        files={
          <Card title={t("common.episodes")} padding="none">
            <EpisodeTable
              label={seasonName}
              season={seasonPage.season}
              episodes={seasonPage.episodes}
              {...(onOpenFolder === undefined ? {} : { onOpenFolder })}
              onOpenEpisode={(episode) => {
                openEpisode(seasonPage, episode);
              }}
            />
          </Card>
        }
        onPrevious={
          previousSeason === undefined
            ? undefined
            : () => {
                openSeasonPage(previousSeason.season, at.tab);
              }
        }
        onNext={
          nextSeason === undefined
            ? undefined
            : () => {
                openSeasonPage(nextSeason.season, at.tab);
              }
        }
      />
    );
  }

  return (
    <Tabs
      value={tab}
      onValueChange={(next) => {
        const chosen = tabs.find((one) => one === next);

        if (chosen !== undefined) {
          moveTo({ ...NOWHERE, tab: chosen });
        }
      }}
    >
      <motion.div
        className="flex flex-col gap-4"
        initial="hidden"
        animate="shown"
        variants={revealVariants(prefersReducedMotion)}
        transition={revealTransition(prefersReducedMotion, "heavy")}
      >
        <div className="flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={onBack} icon={ChevronLeftIcon}>
            {t("common.media")}
          </Button>

          {onPrevious === undefined && onNext === undefined ? null : (
            <span className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                label={t("common.previous")}
                shortcut={["K"]}
                disabled={onPrevious === undefined}
                {...(onPrevious === undefined ? {} : { onClick: onPrevious })}
                icon={MoveLeftIcon}
              ></Button>
              <Button
                variant="secondary"
                size="sm"
                label={t("common.next")}
                shortcut={["J"]}
                disabled={onNext === undefined}
                {...(onNext === undefined ? {} : { onClick: onNext })}
                icon={MoveRightIcon}
              ></Button>
            </span>
          )}
        </div>

        <MediaTitleHero
          name={title.name}
          aside={null}
          posterUrl={
            title.posterFrom === null
              ? null
              : artworkUrl(title.posterFrom, "poster", { size: "medium" })
          }
          backdropUrl={
            title.posterFrom === null
              ? null
              : artworkUrl(title.posterFrom, "backdrop", { isOfTitle: title.kind === "series" })
          }
          badges={
            <span className="flex w-full flex-col gap-2.5">
              <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <MediaFacts
                  media={{ ...title.lead, sizeBytes: totalBytes }}
                  hasRuntime={title.kind !== "series"}
                  hasSize
                  size="base"
                  tone="muted"
                />
                {tomato === null ? null : (
                  <span className="flex items-center gap-1.5 text-base tabular-nums text-muted">
                    <TomatoMark score={tomato} />
                    <FormattedNumber value={tomato} suffix="%" />
                  </span>
                )}
              </span>

              <span className="flex flex-wrap items-center gap-2">
                {title.isMatched ? null : (
                  <Badge size="sm" tone="warning">
                    {t("screens.adminArea.mediaPanel.unmatched")}
                  </Badge>
                )}
                {exclusionOf(title, excludedIds).excluded === 0 ? null : (
                  <Badge tone="warning">
                    {exclusionOf(title, excludedIds).excluded ===
                    exclusionOf(title, excludedIds).files
                      ? t("screens.adminArea.folderView.excluded")
                      : t("screens.adminArea.mediaPanel.count.partlyExcluded", {
                          count: exclusionOf(title, excludedIds).excluded,
                        })}
                  </Badge>
                )}
                {isRefreshing ? (
                  <Badge size="sm" tone="working">
                    {t("screens.adminArea.mediaTitlePage.refreshing")}
                  </Badge>
                ) : null}
                <TitleBadges detail={detail.data ?? null} isBrief />
              </span>

              {words.length === 0 ? null : (
                <span className="text-sm text-muted">{words.join(" · ")}</span>
              )}
            </span>
          }
          facts={[
            ...(library === null ? [] : [{ label: t("common.library"), value: library.name }]),
            ...(title.kind === "series"
              ? [{ label: t("common.episodes"), value: describeTitle(title) }]
              : []),
            ...(match === null ? [] : [{ label: t("common.catalogue"), value: match }]),
            {
              label: t("common.added"),
              value: new Date(title.addedAt).toLocaleDateString(undefined, { dateStyle: "medium" }),
            },
            { label: t("common.files"), value: leaves.length.toLocaleString() },
            { label: t("common.size"), value: formatBytes(totalBytes) },
          ]}
          actions={
            <>
              {fix === undefined ? null : (
                <Button variant="secondary" size="sm" onClick={fix.onChoose}>
                  {t("screens.adminArea.mediaTitlePage.fixMatch")}
                  <Icon of={WrenchFilledIcon} size={14} />
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setIsRefreshOpen(true);
                }}
              >
                {t("screens.adminArea.refreshTitleDialog.refresh")}
                <Icon of={RefreshCwFilledIcon} size={14} />
              </Button>
              {title.kind === "series" && showId === null ? null : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setIsInTheApp(true);
                  }}
                >
                  {t("screens.adminArea.mediaTitlePage.showInTheApp")}
                  <Icon of={AppWindowFilledIcon} size={14} />
                </Button>
              )}
              {catalogueEntry === null || onOpenInCatalogue === undefined ? null : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    onOpenInCatalogue({ tab: catalogueEntry.tab, title: catalogueEntry.key });
                  }}
                >
                  {t("screens.adminArea.mediaTitlePage.openInCatalogue")}
                  <Icon of={ArrowUpRightFilledIcon} size={14} />
                </Button>
              )}
              {moreActions.length === 0 ? null : (
                <GroupedMenu
                  label={t("common.moreForName", { name: title.name })}
                  size="sm"
                  groups={moreActions.map((items) => ({ items }))}
                />
              )}
            </>
          }
          tabs={
            <TabList
              label={t("screens.adminArea.mediaTitlePage.whatToShowOfTheTitle")}
              look="underline"
              size="sm"
            >
              <Tab value="details">{t("common.details")}</Tab>
              {title.kind === "series" ? (
                <Tab value="seasons">{t("screens.seasonChooser.seasons")}</Tab>
              ) : null}
              <Tab value="people">{t("common.people")}</Tab>
              {title.isMatched ? <Tab value="artwork">{t("common.artwork")}</Tab> : null}
              <Tab value="files">{filesWord}</Tab>
              <Tab value="history">{t("common.history")}</Tab>
            </TabList>
          }
        >
          <TabPanel value="details">
            <TitleDetails
              mediaId={title.lead.id}
              scope="title"
              {...(fix === undefined ? {} : { onFixMatch: fix.onChoose })}
              onShowHistory={() => {
                moveTo({ ...NOWHERE, tab: "history" });
              }}
              {...(title.kind === "series" && title.lead.seriesId === null
                ? {}
                : {
                    after: {
                      label: t("common.collections"),
                      content: (
                        <TitleCollections
                          subject={
                            title.kind === "series" && title.lead.seriesId !== null
                              ? { seriesId: title.lead.seriesId }
                              : { mediaItemId: title.lead.id }
                          }
                          name={title.name}
                        />
                      ),
                    },
                  })}
            />
          </TabPanel>

          {title.kind === "series" ? (
            <TabPanel value="seasons">
              <div className="flex flex-col gap-4">
                <EpisodeOrderPicker mediaId={title.lead.id} onChanged={follow} />
                <SeasonList
                  seasons={seasons}
                  {...(onOpenFolder === undefined ? {} : { onOpenFolder })}
                  actionsOf={(season) =>
                    fileOfSeason(season) === null
                      ? []
                      : [
                          {
                            id: "edit",
                            label: t("screens.adminArea.mediaTitlePage.openTheSeasonsPage"),
                            onChoose: () => {
                              openSeasonPage(season.season);
                            },
                          },
                        ]
                  }
                  onOpenEpisode={openEpisode}
                  openSeason={at.season}
                  onOpenSeason={(season) => {
                    moveTo({ ...NOWHERE, tab: "seasons", season });
                  }}
                />
              </div>
            </TabPanel>
          ) : null}

          <TabPanel value="people">
            <TitlePeople
              mediaId={title.lead.id}
              onShowHistory={() => {
                moveTo({ ...NOWHERE, tab: "history" });
              }}
            />
          </TabPanel>

          {title.isMatched ? (
            <TabPanel value="artwork">
              <Card title={t("screens.adminArea.artworkChooser.picturesOfTheTitle")}>
                <ArtworkChooser
                  subject={{
                    mediaId: title.lead.id,
                    name: title.name,
                    isSeries: title.kind === "series",
                    mediaIds: [...leafIds],
                  }}
                  onChanged={follow}
                />
              </Card>
            </TabPanel>
          ) : null}

          <TabPanel value="files">
            <div className="flex flex-col gap-4">
              {title.kind === "film" && title.parts.length > 1 ? (
                <TitleVersions
                  versions={title.parts}
                  paths={paths}
                  {...(onCorrect === undefined
                    ? {}
                    : {
                        onSplit: (version: MediaTitle) => {
                          onCorrect(version.lead);
                        },
                      })}
                />
              ) : null}
              {title.kind === "film" ? (
                <>
                  <TitleChapters mediaId={title.lead.id} name={title.name} />
                  <SkipMarkers mediaId={title.lead.id} />
                </>
              ) : null}
              <ExtraChoiceDialog
                key={markingExtra?.mediaId ?? "none"}
                file={markingExtra}
                title={{ mediaId: title.lead.id, name: title.name }}
                onClose={() => {
                  setMarkingExtra(null);
                }}
                onChanged={(jobId) => {
                  follow(jobId);
                  onFilesChanged?.();
                }}
              />
              <Card title={filesWord} padding="none">
                {place === null ? (
                  <DataTable
                    label={filesWord}
                    columns={fileColumns}
                    rows={leaves}
                    getRowId={(leaf) => leaf.id}
                    pageSize={25}
                  />
                ) : (
                  <FolderView
                    key={place.folder}
                    libraries={libraries}
                    mayDelete={mayManageFiles}
                    root={place.folder}
                    onChanged={() => {
                      onFilesChanged?.();
                    }}
                    onScan={(scanned) => {
                      onScan?.(scanned);
                    }}
                    hidesTitles
                    keeps={keepsHere}
                    columns={mediaColumns}
                    actionsOf={mediaActionsOf}
                  />
                )}
              </Card>

              {pastReencodes.length === 0 ? null : (
                <Card title={t("screens.adminArea.mediaTitlePage.reEncodes")} padding="none">
                  <ul className="flex flex-col divide-y divide-[color-mix(in_oklab,var(--color-text)_6%,transparent)] px-5">
                    {pastReencodes.map((one) => (
                      <li
                        key={one.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                      >
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-text">
                            {one.seriesTitle === null
                              ? one.title
                              : `${one.seriesTitle} · ${one.title}`}
                          </span>
                          <span className="text-xs text-muted">
                            {t("screens.adminArea.mediaTitlePage.askedWhen", {
                              when: describeSince(one.askedAt, Date.now()),
                            })}
                          </span>
                        </span>
                        <span className="flex items-center gap-4 text-muted">
                          <span className="tabular-nums">
                            {formatBytes(one.originalSizeBytes)} →{" "}
                            {one.producedBytes === null ? "…" : formatBytes(one.producedBytes)}
                          </span>
                          <Badge size="sm">{describeReencodeState(one.state)}</Badge>
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          </TabPanel>

          <TabPanel value="history">
            <TitleHistory
              mediaId={title.lead.id}
              scope="title"
              kind={title.kind === "series" ? "show" : "film"}
            />
          </TabPanel>
        </MediaTitleHero>
      </motion.div>

      <AlertDialog
        open={isUnmatching}
        title={t("screens.adminArea.mediaTitlePage.unmatchName", { name: title.name })}
        detail={t("screens.adminArea.mediaTitlePage.itGoesBackToItsFileName")}
        confirmLabel={t("screens.adminArea.mediaTitlePage.unmatch")}
        onOpenChange={(open) => {
          if (!open) {
            setIsUnmatching(false);
          }
        }}
        onConfirm={() => {
          setIsUnmatching(false);
          void unmatchTitle(title.lead.id).then((answer) => {
            if (answer.kind === "refused") {
              failed(answer.reason);

              return;
            }

            worked(t("screens.adminArea.correctionPicker.itWillSayWhatItsFiles"));
            follow(answer.jobId);
          });
        }}
      />

      <RefreshTitleDialog
        mediaId={title.lead.id}
        name={title.name}
        kind={title.kind === "series" ? "show" : "film"}
        isMatched={title.isMatched}
        isOpen={isRefreshOpen}
        onClose={() => {
          setIsRefreshOpen(false);
        }}
        onStarted={follow}
      />

      {title.kind === "series" ? (
        <ShowDialog
          show={isInTheApp ? shownShow : null}
          onClose={() => {
            setIsInTheApp(false);
          }}
          onPlay={play}
        />
      ) : (
        <MediaDetailDialog
          media={isInTheApp ? title.lead : null}
          onClose={() => {
            setIsInTheApp(false);
          }}
          onPlay={play}
        />
      )}
    </Tabs>
  );
};

MediaTitlePage.displayName = "MediaTitlePage";

export { MediaTitlePage };
