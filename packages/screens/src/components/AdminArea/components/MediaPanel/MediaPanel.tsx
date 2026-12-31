import { holdsSearch } from "@ValenceCore/functions/holdsSearch";
import { isBookKind } from "@ValenceContracts/functions/isBookKind";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { say as toast } from "@ValenceLabs/core/components/Toast/say";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { RenameToPatternDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/RenameToPatternDialog/RenameToPatternDialog";
import { MergeTitlesDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MergeTitlesDialog/MergeTitlesDialog";
import type { MergeFilm } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MergeTitlesDialog/MergeTitlesDialog.types";
import { ImportSheetDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/ImportSheetDialog/ImportSheetDialog";
import { QuickMatchDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/QuickMatchDialog/QuickMatchDialog";
import { AudiobookAutoMatchDialog } from "@ValenceScreens/components/AdminArea/components/AudiobookAutoMatchDialog/AudiobookAutoMatchDialog";
import type { QuickMatchTitle } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/QuickMatchDialog/QuickMatchDialog.types";
import { searchOfTitleList } from "@ValenceClient/admin/searchOfTitleList";
import { SaveViewDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/SaveViewDialog/SaveViewDialog";
import { readSavedViews } from "@ValenceScreens/components/AdminArea/components/MediaPanel/readSavedViews";
import { saveSavedViews } from "@ValenceScreens/components/AdminArea/components/MediaPanel/saveSavedViews";
import type { SavedView } from "@ValenceScreens/components/AdminArea/components/MediaPanel/SavedView.types";
import { WordsManagerDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/WordsManagerDialog/WordsManagerDialog";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import {
  Bin as BinFilledIcon,
  Bookmark as BookmarkIcon,
  CircleMinus as CircleMinusFilledIcon,
  Copy as CopyFilledIcon,
  Eye as EyeFilledIcon,
  EyeOff as EyeOffFilledIcon,
  Film as FilmFilledIcon,
  CursorText as CursorTextFilledIcon,
  FolderArrowRight as FolderArrowRightFilledIcon,
  FolderOpen as FolderOpenIcon,
  Image as ImageFilledIcon,
  RefreshCw as RefreshCwFilledIcon,
  Search as SearchFilledIcon,
  Subtitles as SubtitlesFilledIcon,
  Tape as TapeFilledIcon,
  Pen as PenFilledIcon,
  Tag as TagFilledIcon,
  Lock as LockFilledIcon,
  Unlock as UnlockFilledIcon,
  FolderPlus as FolderPlusFilledIcon,
  ChevronDown as ChevronDownFilledIcon,
} from "@keyline-icons/react/fill";
import { useCallback, useMemo, useRef, useState } from "react";
import { useInfiniteQuery, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSettled } from "@ValenceClient/timing/useSettled";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { librariesByPlace } from "@ValenceClient/library/librariesByPlace";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import { LeaveOutDialog } from "@ValenceScreens/components/AdminArea/components/LeaveOutDialog/LeaveOutDialog";
import type { LeaveOutTarget } from "@ValenceScreens/components/AdminArea/components/LeaveOutDialog/LeaveOutDialog.types";
import { FindSubtitlesDialog } from "@ValenceScreens/components/FindSubtitlesDialog/FindSubtitlesDialog";
import { MoveToLibraryDialog } from "@ValenceScreens/components/AdminArea/components/MoveToLibraryDialog/MoveToLibraryDialog";
import type { MoveTarget } from "@ValenceScreens/components/AdminArea/components/MoveToLibraryDialog/MoveToLibraryDialog.types";
import { GroupedMenu } from "@ValenceScreens/components/GroupedMenu/GroupedMenu";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { SelectionBar } from "@ValenceLabs/core/components/DataTable/components/SelectionBar/SelectionBar";
import { failureOfRefusal } from "@ValenceScreens/admin/failureOf";
import { readLibraryFilesAgain } from "@ValenceClient/admin/readLibraryFilesAgain";
import { watchJob } from "@ValenceScreens/components/AdminArea/scanCoordinator";
import { BulkEditDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/BulkEditDialog/BulkEditDialog";
import { OrphanedEditsDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/OrphanedEditsDialog/OrphanedEditsDialog";
import { RefreshTitleDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/RefreshTitleDialog/RefreshTitleDialog";
import { AddTagsDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/AddTagsDialog/AddTagsDialog";
import { AddToCollectionDialog } from "@ValenceScreens/components/AddToCollectionDialog/AddToCollectionDialog";
import { editTitlesInParts } from "@ValenceClient/admin/editTitlesInParts";
import { undoTitlesInParts } from "@ValenceClient/admin/undoTitlesInParts";
import { refreshTitle } from "@ValenceClient/admin/refreshTitle";
import type {
  BulkTarget,
  BulkTitleChange,
  BulkTitleEditOutcome,
} from "@ValenceContracts/schemas/BulkTitleEdit";
import type { CollectionSubject } from "@ValenceContracts/schemas/Collection";
import { FilterMenu } from "@ValenceLabs/core/components/FilterMenu/FilterMenu";
import { AppliedFilters } from "@ValenceLabs/core/components/AppliedFilters/AppliedFilters";
import { ButtonMenu } from "@ValenceLabs/core/components/ButtonMenu/ButtonMenu";
import { DropdownGroup } from "@ValenceLabs/core/components/DropdownGroup/DropdownGroup";
import { DropdownCheckboxItem } from "@ValenceLabs/core/components/DropdownCheckboxItem/DropdownCheckboxItem";
import { Columns3 as Columns3Icon } from "@keyline-icons/react";
import { filterGroupsOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/filterGroupsOf";
import { readHiddenColumns } from "@ValenceScreens/components/AdminArea/components/MediaPanel/readHiddenColumns";
import { saveHiddenColumns } from "@ValenceScreens/components/AdminArea/components/MediaPanel/saveHiddenColumns";
import { sharpestStepOf } from "@ValenceCore/functions/sharpestStepOf";
import { describeRange } from "@ValenceClient/library/describeRange";
import { cn } from "@ValenceLabs/core/functions/cn";
import { RowFoldButton } from "@ValenceScreens/components/AdminArea/components/RowFoldButton/RowFoldButton";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { DataTable } from "@ValenceLabs/core/components/DataTable/DataTable";
import { TabPanel } from "@ValenceLabs/core/components/TabPanel/TabPanel";
import { Tab } from "@ValenceLabs/core/components/Tab/Tab";
import { TabList } from "@ValenceLabs/core/components/TabList/TabList";
import { FolderView } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/FolderView";
import { Tabs } from "@ValenceLabs/core/components/Tabs/Tabs";
import { DropdownItem } from "@ValenceLabs/core/components/DropdownItem/DropdownItem";
import { libraryLookOf } from "@ValenceScreens/components/AdminArea/libraryLookOf";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import { albumArtworkUrl } from "@ValenceClient/music/fetchMusic";
import { bookCoverUrl } from "@ValenceClient/books/fetchBooks";
import { formatDuration } from "@ValenceCore/functions/formatDuration";
import { FreshnessNote } from "@ValenceScreens/components/FreshnessNote/FreshnessNote";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { OriginBadge } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/OriginBadge/OriginBadge";
import { MediaPoster } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaPoster/MediaPoster";
import { MediaTitlePage } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/MediaTitlePage";
import { describeAudio } from "@ValenceScreens/components/AdminArea/components/MediaPanel/describeAudio";
import { exclusionOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/exclusionOf";
import { excludeTitles } from "@ValenceClient/admin/excludeTitles";
import { includeTitles } from "@ValenceClient/admin/includeTitles";
import { describeNumber } from "@ValenceScreens/components/AdminArea/components/MediaPanel/describeNumber";
import { describeTitle } from "@ValenceScreens/components/AdminArea/components/MediaPanel/describeTitle";
import { filesOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/filesOf";
import { lengthOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/lengthOf";
import { sharedOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/sharedOf";
import { ShelfTable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/ShelfTable/ShelfTable";
import { folderOf } from "@ValenceCore/functions/folderOf";
import { gatherTitles } from "@ValenceScreens/components/AdminArea/components/MediaPanel/gatherTitles";
import { pathInLibrary } from "@ValenceScreens/components/AdminArea/pathInLibrary";
import { titleOfUnreadableFile } from "@ValenceScreens/components/AdminArea/components/MediaPanel/titleOfUnreadableFile";
import { folderOfUnreadable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/folderOfUnreadable";
import { shelfItemsOfUnreadable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/shelfItemsOfUnreadable";
import { titleFolderOf } from "@ValenceCore/functions/titleFolderOf";
import { bookFolderOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/bookFolderOf";
import type { MenuChoice } from "@ValenceScreens/components/GroupedMenu/GroupedMenu.types";
import type { DataTableColumn } from "@ValenceLabs/core/components/DataTable/DataTable.types";
import type { Book } from "@ValenceContracts/schemas/Book";
import type { Library, MediaSummary } from "@ValenceContracts/schemas/Library";
import type { MusicAlbum } from "@ValenceContracts/schemas/Music";
import { musicQueries } from "@ValenceClient/query/musicQueries";
import { trackRowsOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/trackRowsOf";
import type {
  ListPlace,
  MediaPanelProps,
  MediaView,
  MediaReading,
} from "@ValenceScreens/components/AdminArea/components/MediaPanel/MediaPanel.types";
import { TITLE_SORTS } from "@ValenceContracts/schemas/TitleList";
import type { TitleFiles, TitleShow, TitleSort } from "@ValenceContracts/schemas/TitleList";
import type { UseQueryResult } from "@tanstack/react-query";
import { titleOfRow } from "@ValenceScreens/components/AdminArea/components/MediaPanel/titleOfRow";
import type { TitlePlace } from "@ValenceScreens/components/AdminArea/components/MediaPanel/TitlePlace.types";
import type { MediaTitle } from "@ValenceScreens/components/AdminArea/components/MediaPanel/MediaTitle.types";
import { describeTitleProblems } from "@ValenceScreens/components/AdminArea/components/MediaPanel/describeTitleProblems";
import type { TitleProblem } from "@ValenceScreens/components/AdminArea/components/MediaPanel/describeTitleProblems";
import type { ShelfItem } from "@ValenceScreens/components/AdminArea/components/MediaPanel/ShelfItem.types";
import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { describeSince } from "@ValenceScreens/components/AdminArea/describeSince";

const MEDIA_VIEWS = ["titles", "folders"] as const;

const NOWHERE: TitlePlace = { tab: "details", season: null, episode: null, isSeasonPage: false };

const NO_PATHS: Readonly<Record<string, string>> = {};

const TAB_ORDER: readonly string[] = ["movies", "shows", "anime", "music", "books"];

const NO_ALBUMS: readonly MusicAlbum[] = [];

const NO_BOOKS: readonly Book[] = [];

const SHOWING: readonly { id: TitleShow; label: (count: number) => string }[] = [
  { id: "all", label: (count) => t("screens.adminArea.mediaPanel.count.allTitles", { count }) },
  { id: "look", label: (count) => t("screens.adminArea.mediaPanel.count.unmatched", { count }) },
  {
    id: "twice",
    label: (count) => t("screens.adminArea.mediaPanel.count.duplicates", { count }),
  },
  {
    id: "unreadable",
    label: (count) => t("screens.adminArea.mediaPanel.count.unreadable", { count }),
  },
  { id: "edited", label: (count) => t("screens.adminArea.mediaPanel.count.edited", { count }) },
  {
    id: "excluded",
    label: (count) => t("screens.adminArea.mediaPanel.count.excluded", { count }),
  },
];

const EVERYWHERE: ListPlace = {
  library: null,
  search: "",
  show: "all",
  sort: "title",
  isDescending: false,
  filters: [],
};

/**
 * The sort a column of the list puts the titles in order by, its id being the sort's name.
 *
 * @param id - The column.
 * @returns The sort, or by title where the column sorts by nothing of its own.
 */
const sortOfColumn = (id: string): TitleSort =>
  TITLE_SORTS.find((sort) => sort === id) ?? TITLE_SORTS[0];

const NO_ROWS: readonly MediaTitle[] = [];

const HIDEABLE: readonly string[] = [
  "quality",
  "codec",
  "audio",
  "length",
  "size",
  "origin",
  "added",
];

const SEARCH_SETTLES_MS = 250;

/**
 * Gathers the files read for the titles opened in the list into each title, with where its files
 * are, by the title's id.
 *
 * @param results - What was read for each title opened.
 * @returns Each title read, by its id.
 */
const fullTitlesOf = (
  results: readonly UseQueryResult<TitleFiles>[],
): ReadonlyMap<
  string,
  { title: MediaTitle; paths: Readonly<Record<string, string>>; excludedIds: readonly string[] }
> =>
  new Map(
    results.flatMap((result) => {
      const title = result.data === undefined ? undefined : gatherTitles(result.data.files)[0];

      return title === undefined || result.data === undefined
        ? []
        : [
            [
              title.id,
              { title, paths: result.data.paths, excludedIds: result.data.excludedIds },
            ] as const,
          ];
    }),
  );

const NO_IDS: ReadonlySet<string> = new Set();

const NOTHING_TO_READ: MediaReading = {
  libraries: false,
  files: false,
  albums: false,
  books: false,
};

const PROBLEM_NAMES: Readonly<Record<TitleProblem, string>> = {
  unmatched: t("screens.adminArea.mediaPanel.unmatched"),
  noPoster: t("screens.adminArea.mediaPanel.noPoster"),
  twice: t("screens.adminArea.mediaPanel.thereTwice"),
  unreadable: t("screens.adminArea.mediaPanel.couldNotBeRead"),
};

const INDENTS: readonly string[] = ["", "ps-9", "ps-[4.5rem]"];

/**
 * Everything the libraries hold, one library at a time, each title with its poster: every film on
 * its own, and every series once, opening to show every episode on the disk season by season.
 * What can be done to a file is done to that file — rebuilding its previews, choosing its preview
 * moment, re-encoding it, deleting it — while a series' own row corrects its match, re-encodes every
 * episode or deletes the lot. A music library lists its albums and a book library its books, each
 * with its cover and a way to correct its match. What has no catalogue match or no artwork can be
 * narrowed to, since that is what an administrator comes here to fix.
 *
 * @param isUnreachable - Whether the service is not answering.
 * @param freshness - Whether what is shown, kept from last time, is being checked against the server.
 * @param stillReading - Which of what it lists has not been read for the first time yet, so a
 *   library still being read is not said to be empty.
 * @param libraries - The libraries, each of which gets a tab.
 * @param albums - Every album in the music libraries.
 * @param books - Every book in the book libraries.
 * @param onCorrect - Called with the item whose match is to be corrected.
 * @param onChooseArtwork - Called with what to choose artwork for, where offered.
 * @param onCorrectAlbum - Called with the album whose match is to be corrected, where offered.
 * @param onEditChapters - Called with the audiobook whose chapter titles are to be edited, where
 *   offered.
 * @param onCorrectBook - Called with the book whose match is to be corrected, where offered.
 * @param onChooseMoment - Called with the item whose preview moment is to be chosen.
 * @param onRebuildArtefacts - Called with the item whose previews and thumbnails are to be remade,
 *   answering whether the request was accepted.
 * @param openedTitle - The title open on a page of its own, where one is.
 * @param onOpenTitle - Called with the title to open, or null to go back; where it is not given, the
 *   page keeps which title is open itself.
 * @param view - Whether titles or folders are shown, where the address keeps it.
 * @param onView - Told which is to be shown, where the address keeps it.
 * @param folder - The folder open in the folder view, where the address keeps it.
 * @param onFolder - Told which folder the folder view has open.
 * @param mayManageFiles - Whether whoever is looking may delete and move files in the folder view.
 * @param onFilesChanged - Told that something on the disk changed in the folder view.
 * @param onScan - Asked to scan a library once something is uploaded into it.
 * @param titlePlace - Which tab, season and episode of the open title to show, where the address
 *   keeps them.
 * @param onTitlePlace - Called with where the open title has moved to.
 * @param onReencode - Called with the files to be re-encoded, where re-encoding is offered at all.
 * @param onShowCopies - Called with the file whose kept copies are to be shown, where offered.
 * @param onDelete - Called with the file to delete, and whether its whole series goes with it, where
 *   deleting is offered at all, answering whether it went.
 * @param paths - Where each item's file is, by the item, where they have been read.
 * @param onOpenFolder - Called with a folder to open in Files, where the file manager is offered.
 * @param onMoved - Told the library media went to and the job reading it there, once moved; where
 *   it is not given, nothing offers to move.
 * @param onOpenInCatalogue - Called with where a title is in the Catalogue, to open it there.
 */
const MediaPanel = ({
  isUnreachable = false,
  freshness,
  stillReading = NOTHING_TO_READ,
  libraries,
  albums = NO_ALBUMS,
  books = NO_BOOKS,
  onCorrect,
  onChooseArtwork,
  onCorrectAlbum,
  onCorrectBook,
  onEditChapters,
  onChooseMoment,
  onRebuildArtefacts,
  openedTitle = null,
  onOpenTitle,
  titlePlace,
  onTitlePlace,
  view: givenView,
  listPlace,
  onListPlace,
  onView,
  folder = null,
  onFolder,
  mayManageFiles = false,
  onFilesChanged,
  onScan,
  onReencode,
  onShowCopies,
  onDelete,
  paths: givenPaths = NO_PATHS,
  onOpenFolder,
  onMoved,
  onOpenInCatalogue,
}: MediaPanelProps) => {
  const tabs = useMemo(
    () =>
      [...libraries].sort(
        (left, right) =>
          TAB_ORDER.indexOf(left.kind) - TAB_ORDER.indexOf(right.kind) ||
          left.name.localeCompare(right.name),
      ),
    [libraries],
  );
  const faces = useQuery(linkingQueries.faces());
  const cache = useQueryClient();
  const withFiles = useCallback(
    async (title: MediaTitle): Promise<MediaTitle> => {
      if (title.row === undefined) {
        return title;
      }

      const files = await cache.fetchQuery(adminQueries.titleFiles(title.id));

      return gatherTitles(files.files)[0] ?? title;
    },
    [cache],
  );
  const [localList, setLocalList] = useState<ListPlace>(EVERYWHERE);
  const list = listPlace ?? localList;
  const setList = onListPlace ?? setLocalList;
  const chosenLibrary = list.library;

  /**
   * Chooses the library listed.
   *
   * @param library - The library.
   */
  const setChosenLibrary = (library: string) => {
    setList({ ...list, library, show: "all", filters: [] });
  };
  const holdingFolder =
    folder === null
      ? undefined
      : tabs
          .filter((one) => folder === one.path || folder.startsWith(`${one.path}/`))
          .sort((one, other) => other.path.length - one.path.length)[0];
  const libraryId =
    holdingFolder?.id ??
    (tabs.some((library) => library.id === chosenLibrary)
      ? (chosenLibrary ?? "")
      : (tabs[0]?.id ?? ""));
  const { search, show: showing } = list;

  /**
   * Changes what the list is searched for.
   *
   * @param next - The words.
   */
  const setSearch = (next: string) => {
    setList({ ...list, search: next });
  };

  /**
   * Changes which titles the quick filter shows.
   *
   * @param next - The quick filter.
   */
  const setShowing = (next: TitleShow) => {
    setList({ ...list, show: next });
  };

  const settledSearch = useSettled(search, SEARCH_SETTLES_MS);
  const narrowing = `${libraryId}\n${search}\n${showing}\n${list.filters.join("\n")}`;
  const [picking, setPicking] = useState<{ narrowing: string; ids: ReadonlySet<string> }>({
    narrowing,
    ids: NO_IDS,
  });
  const picked = picking.narrowing === narrowing ? picking.ids : NO_IDS;
  const setPicked = useCallback(
    (ids: ReadonlySet<string>) => {
      setPicking({ narrowing, ids });
    },
    [narrowing],
  );
  const [localView, setLocalView] = useState<MediaView>("titles");
  const view = givenView ?? localView;
  const [localOpenedId, setLocalOpenedId] = useState<string | null>(null);
  const [localPlace, setLocalPlace] = useState<TitlePlace>(NOWHERE);
  const openedId = onOpenTitle === undefined ? localOpenedId : openedTitle;
  const place = titlePlace ?? localPlace;
  const moveTo = onTitlePlace ?? setLocalPlace;
  const setOpenedId = useCallback(
    (id: string | null, at: TitlePlace = NOWHERE) => {
      if (onOpenTitle === undefined) {
        setLocalOpenedId(id);
        setLocalPlace(at);
      } else {
        onOpenTitle(id, at);
      }
    },
    [onOpenTitle],
  );
  const [rebuilding, setRebuilding] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<MediaSummary | null>(null);
  const [rebuildingSeries, setRebuildingSeries] = useState<MediaTitle | null>(null);
  const [rebuilt, setRebuilt] = useState<ReadonlySet<string>>(new Set());
  const [condemned, setCondemned] = useState<{
    item: MediaSummary;
    name: string;
    isWholeSeries: boolean;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [leaving, setLeaving] = useState<LeaveOutTarget | null>(null);
  const [moving, setMoving] = useState<MoveTarget | null>(null);
  const [subtitling, setSubtitling] = useState<{ id: string; name: string } | null>(null);
  const [refreshingTitle, setRefreshingTitle] = useState<MediaTitle | null>(null);
  const [isSeeingOrphans, setIsSeeingOrphans] = useState(false);
  const [isManagingWords, setIsManagingWords] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [merging, setMerging] = useState<readonly MergeFilm[] | null>(null);
  const [quickMatching, setQuickMatching] = useState<readonly QuickMatchTitle[] | null>(null);
  const [renaming, setRenaming] = useState<readonly string[] | null>(null);
  const [askingOfPicked, setAskingOfPicked] = useState<"refresh" | "rebuild" | null>(null);

  const renameAction = useCallback(
    (title: MediaTitle): MenuChoice => ({
      id: "rename-to-pattern",
      label: t("screens.adminArea.renameToPattern.renameToTheNamingPatternEllipsis"),
      icon: CursorTextFilledIcon,
      onChoose: () => {
        void withFiles(title).then((full) => {
          setRenaming(filesOf(full).map((file) => file.id));
        });
      },
    }),
    [withFiles],
  );

  const moveAll = useCallback(
    (title: MediaTitle): MenuChoice[] =>
      onMoved === undefined
        ? []
        : [
            {
              id: "move",
              label: t("screens.adminArea.mediaPanel.moveToAnotherLibrary"),
              icon: FolderArrowRightFilledIcon,
              onChoose: () => {
                void withFiles(title).then((full) => {
                  setMoving({
                    items: full.episodes,
                    name: title.name,
                    libraryId: title.libraryId,
                  });
                });
              },
            },
          ],
    [onMoved, withFiles],
  );

  const moveItem = useCallback(
    (items: readonly MediaSummary[], name: string): MenuChoice[] =>
      onMoved === undefined || items.length === 0
        ? []
        : [
            {
              id: "move",
              label: t("screens.adminArea.mediaPanel.moveToAnotherLibrary"),
              icon: FolderArrowRightFilledIcon,
              onChoose: () => {
                setMoving({ items, name, libraryId: items[0]?.libraryId ?? "" });
              },
            },
          ],
    [onMoved],
  );

  const chosen = tabs.find((library) => library.id === libraryId) ?? null;
  const libraryPath = chosen?.path ?? null;
  const isShelf = chosen?.kind === "music" || isBookKind(chosen?.kind);
  const asked = {
    libraryId: chosen === null || isShelf ? "" : libraryId,
    sort: list.sort,
    isDescending: list.isDescending,
    search: settledSearch,
    show: showing,
    filters: list.filters,
  };
  const pages = useInfiniteQuery(adminQueries.titlePages(asked));
  const counts = pages.data?.pages[0]?.counts;
  const total = pages.data?.pages.at(-1)?.total ?? 0;
  const listedRows = useMemo(
    () => pages.data?.pages.flatMap((page) => page.titles) ?? [],
    [pages.data],
  );
  const leadPaths = useMemo(
    () =>
      listedRows.flatMap((row) =>
        row.leadPath === null || row.episodes > 0 ? [] : [row.leadPath],
      ),
    [listedRows],
  );
  const origins = useQuery(adminQueries.mediaOrigins(leadPaths)).data;
  const [opening, setOpening] = useState<ReadonlySet<string>>(NO_IDS);
  const openingIds = [...opening];
  const fullOf = useQueries({
    queries: openingIds.map((id) => adminQueries.titleFiles(id)),
    combine: fullTitlesOf,
  });
  const shown = useMemo(
    (): readonly MediaTitle[] =>
      listedRows.map((row) => {
        const full = fullOf.get(row.id);

        return full === undefined ? titleOfRow(row) : { ...full.title, row };
      }),
    [listedRows, fullOf],
  );
  const openTitle = useQuery(adminQueries.titleFiles(openedId));
  const openedPaths = openTitle.data?.paths;
  const openedExcluded = openTitle.data?.excludedIds;
  const excludedIds = useMemo(
    (): ReadonlySet<string> =>
      new Set([
        ...[...fullOf.values()].flatMap((full) => full.excludedIds),
        ...(openedExcluded ?? []),
      ]),
    [fullOf, openedExcluded],
  );
  const paths = useMemo(
    () => ({
      ...givenPaths,
      ...Object.fromEntries(
        listedRows.flatMap((row) => (row.leadPath === null ? [] : [[row.lead.id, row.leadPath]])),
      ),
      ...Object.fromEntries([...fullOf.values()].flatMap((full) => Object.entries(full.paths))),
      ...openedPaths,
    }),
    [givenPaths, listedRows, fullOf, openedPaths],
  );
  const topOf = new Map<string, MediaTitle>();

  /**
   * Notes the title every row beneath a title belongs to.
   *
   * @param top - The title.
   * @param below - The rows beneath it.
   */
  const noteTops = (top: MediaTitle, below: readonly MediaTitle[]) => {
    for (const part of below) {
      topOf.set(part.id, top);
      noteTops(top, part.parts);
    }
  };

  for (const title of shown) {
    noteTops(title, title.parts);
  }

  /**
   * Which files of a title's own are there twice or could not be read, as the server listed it.
   *
   * @param title - A title, or any row beneath one.
   * @returns Its problem files, or nothing where they are not known.
   */
  const problemsOf = (title: MediaTitle) => {
    const row = (topOf.get(title.id) ?? title).row;

    return row === undefined
      ? null
      : {
          duplicate: { items: row.problemFiles.duplicate },
          unreadable: { items: row.problemFiles.unreadable },
        };
  };

  const problemCounts = useQuery(adminQueries.libraryProblems());
  const health = useQuery(adminQueries.libraryHealth());
  const healthFiles = health.data?.unreadableFiles?.items;
  const soughtFile = settledSearch.trim().toLowerCase();
  const unreadableRows = useMemo(
    () =>
      (showing === "all" || showing === "unreadable") && list.filters.length === 0
        ? (healthFiles ?? [])
            .filter(
              (file) =>
                file.libraryId === libraryId &&
                (soughtFile === "" || file.path.toLowerCase().includes(soughtFile)),
            )
            .map((file) => titleOfUnreadableFile(file, libraryPath))
        : [],
    [healthFiles, libraryId, libraryPath, list.filters.length, showing, soughtFile],
  );
  const unreadableHere = (healthFiles ?? []).filter((file) => file.libraryId === libraryId);

  /**
   * Asks for files a scan could not read to be read again, and the folders they are in, saying so
   * and refreshing the list once the reading is done, so those that can now be read leave it.
   *
   * @param paths - The files.
   */
  const readFilesAgain = (paths: readonly string[]) => {
    void readLibraryFilesAgain(libraryId, paths).then((answer) => {
      if (answer.kind === "refused") {
        failed(
          failureOfRefusal(answer.refusal) ?? t("client.admin.readRefusal.thatCouldNotBeDoneTry"),
        );

        return;
      }

      const { jobId } = answer.value;

      if (jobId === null) {
        toast(t("screens.adminArea.mediaPanel.noneOfThoseFilesAreInThisLibrary"));

        return;
      }

      toast(t("screens.adminArea.mediaPanel.readingThemAgain"));
      void watchJob(libraryId, "library.readAgain", jobId).finally(() => {
        void cache.invalidateQueries({ queryKey: adminQueries.key });
      });
    });
  };
  const orphans = useQuery(
    adminQueries.orphanedEdits(asked.libraryId === "" ? null : asked.libraryId),
  );
  const orphanCount = orphans.data?.orphans.length ?? 0;
  const choices = useQuery(
    adminQueries.titleChoices(asked.libraryId === "" ? null : asked.libraryId),
  );
  const [hiddenColumns, setHiddenColumns] = useState<readonly string[]>(readHiddenColumns);
  const [savedViews, setSavedViews] = useState<readonly SavedView[]>(readSavedViews);
  const [isSavingView, setIsSavingView] = useState(false);
  const columnNames: Readonly<Record<string, string>> = {
    quality: t("common.quality"),
    codec: t("common.video"),
    audio: t("common.audio"),
    length: t("screens.adminArea.titlePage.trackTable.length"),
    size: t("common.size"),
    origin: t("screens.adminArea.folderView.from"),
    added: t("common.added"),
  };
  const titlesToFix = new Map(
    (problemCounts.data?.libraries ?? []).map((one) => [one.libraryId, one.titles]),
  );
  const filesToFix = healthFiles ?? [];
  const toFixFiles = new Map(
    [...new Set(filesToFix.map((file) => file.libraryId))].map((id) => [
      id,
      filesToFix.filter((file) => file.libraryId === id).length,
    ]),
  );
  const toFix = new Map(
    [...new Set([...titlesToFix.keys(), ...toFixFiles.keys()])].map((id) => [
      id,
      (titlesToFix.get(id) ?? 0) + (toFixFiles.get(id) ?? 0),
    ]),
  );

  /**
   * Opens a title's rows beneath it, reading its files first where they have not been read.
   *
   * @param title - The title.
   */
  const readBeneath = (title: MediaTitle) => {
    if (!opening.has(title.id)) {
      setOpening(new Set([...opening, title.id]));
    }
  };

  const [openAlbums, setOpenAlbums] = useState<ReadonlySet<string>>(() => new Set());
  const [matchShown, setMatchShown] = useState<"all" | "matched" | "review" | "unmatched">("all");
  const [autoMatching, setAutoMatching] = useState<readonly Book[] | null>(null);
  const tracksOf = useQueries({
    queries: [...openAlbums].map((albumId) => musicQueries.album(albumId)),
    combine: (asked) =>
      new Map(
        asked.flatMap((one) =>
          one.data === undefined ? [] : [[one.data.album.id, one.data.tracks] as const],
        ),
      ),
  });

  const shelved = useMemo((): ShelfItem[] => {
    if (chosen?.kind === "music") {
      return albums
        .filter((album) => album.libraryId === chosen.id)
        .map((album) => {
          const folder = titleFolderOf([paths[album.id]].filter((file) => file !== undefined));

          return {
            id: album.id,
            name: album.title,
            year: album.year,
            detail: [
              album.artist.name,
              t("common.count.tracks", { count: album.trackCount }),
              formatDuration(album.durationSeconds),
            ].join(" · "),
            cover: album.hasArtwork ? albumArtworkUrl(album.id) : null,
            isSquare: true,
            sizeBytes: album.sizeBytes > 0 ? album.sizeBytes : null,
            addedAt: album.addedAt,
            onCorrect:
              onCorrectAlbum === undefined
                ? null
                : () => {
                    onCorrectAlbum(album);
                  },
            place: folder === null ? null : { shown: pathInLibrary(folder, libraryPath), folder },
            ...(album.trackCount === 0
              ? {}
              : {
                  childrenAre: "tracks" as const,
                  children: trackRowsOf(album, tracksOf.get(album.id) ?? null),
                }),
          };
        });
    }

    if (chosen !== null && isBookKind(chosen.kind)) {
      return books
        .filter((book) => book.libraryId === chosen.id)
        .map((book) => ({
          id: book.id,
          name: book.title,
          year: book.year,
          detail: [
            ...(book.authors === null || book.authors.length === 0
              ? []
              : [book.authors.join(", ")]),
            t("common.count.chapters", { count: book.chapterCount }),
          ].join(" · "),
          cover: book.hasCover ? bookCoverUrl(book.id) : null,
          isSquare: false,
          ...(book.layout === "audio"
            ? {
                match:
                  book.match?.state === "matched"
                    ? ("matched" as const)
                    : book.match?.state === "review"
                      ? ("review" as const)
                      : ("unmatched" as const),
              }
            : {}),
          sizeBytes: book.sizeBytes === undefined || book.sizeBytes === 0 ? null : book.sizeBytes,
          addedAt: book.addedAt,
          onCorrect:
            onCorrectBook === undefined
              ? null
              : () => {
                  onCorrectBook(book);
                },
          ...(onEditChapters !== undefined && (book.layout === "audio" || book.hasAudio === true)
            ? {
                onEditChapters: () => {
                  onEditChapters(book);
                },
              }
            : {}),
          place:
            paths[book.id] === undefined
              ? null
              : {
                  shown: pathInLibrary(paths[book.id] ?? "", libraryPath),
                  folder: bookFolderOf(paths[book.id] ?? ""),
                },
        }));
    }

    return [];
  }, [
    albums,
    books,
    chosen,
    libraryPath,
    onCorrectAlbum,
    onCorrectBook,
    onEditChapters,
    paths,
    tracksOf,
  ]);

  const isMusicShelf = chosen?.kind === "music";
  const matchCounts = useMemo(() => {
    const kinds = shelved.map((item) => item.match);

    return {
      matched: kinds.filter((kind) => kind === "matched").length,
      review: kinds.filter((kind) => kind === "review").length,
      unmatched: kinds.filter((kind) => kind === "unmatched").length,
    };
  }, [shelved]);
  const shelfAudiobooks = useMemo(
    () =>
      chosen !== null && isBookKind(chosen.kind)
        ? books.filter((book) => book.libraryId === chosen.id && book.layout === "audio")
        : [],
    [books, chosen],
  );
  const shelfUnreadable = useMemo(
    () =>
      isShelf
        ? shelfItemsOfUnreadable(
            (healthFiles ?? []).filter((file) => file.libraryId === libraryId),
            libraryPath,
            isMusicShelf,
          )
        : [],
    [isShelf, healthFiles, libraryId, libraryPath, isMusicShelf],
  );

  const matchShownHere = shelfAudiobooks.length === 0 ? "all" : matchShown;
  const shelfShown = useMemo(() => {
    const isSought = (item: ShelfItem) =>
      holdsSearch(item.name, search) ||
      (item.place?.shown.toLowerCase().includes(search.trim().toLowerCase()) ?? false);

    return showing === "unreadable"
      ? shelfUnreadable.filter(isSought)
      : [
          ...(showing === "all" && matchShownHere === "all"
            ? shelfUnreadable.filter(isSought)
            : []),
          ...shelved.filter(
            (item) =>
              (showing === "all" || item.cover === null) &&
              (matchShownHere === "all" || item.match === matchShownHere) &&
              isSought(item),
          ),
        ];
  }, [shelved, shelfUnreadable, search, showing, matchShownHere]);

  const placeOf = useCallback(
    (title: MediaTitle): { shown: string; folder: string } | null => {
      if (title.row !== undefined && title.parts.length === 0) {
        const shown =
          title.kind === "film" && title.row.leadPath !== null
            ? title.row.leadPath
            : title.row.folder;

        return title.row.folder === null || shown === null
          ? null
          : { shown: pathInLibrary(shown, libraryPath), folder: title.row.folder };
      }

      if (title.kind === "film") {
        const file = paths[title.lead.id];

        return file === undefined
          ? null
          : { shown: pathInLibrary(file, libraryPath), folder: folderOf(file) };
      }

      const folder = titleFolderOf(
        title.episodes.map((episode) => paths[episode.id]).filter((file) => file !== undefined),
      );

      return folder === null ? null : { shown: pathInLibrary(folder, libraryPath), folder };
    },
    [libraryPath, paths],
  );

  const rebuild = useCallback(
    async (item: MediaSummary) => {
      setRebuilding(item.id);

      const thrownAway = await onRebuildArtefacts(item);

      setRebuilding(null);

      if (thrownAway) {
        setRebuilt((known) => new Set(known).add(item.id));
      }
    },
    [onRebuildArtefacts],
  );

  const leaveOutItems = useCallback(
    (path: string | undefined, name: string, isFolder: boolean): MenuChoice[] =>
      path === undefined || libraryPath === null
        ? []
        : [
            {
              id: "leave-out",
              label: t("common.leaveOutOfTheLibrary"),
              icon: EyeOffFilledIcon,
              onChoose: () => {
                setLeaving({ libraryId, libraryPath, path, name, isFolder });
              },
            },
          ],
    [libraryId, libraryPath],
  );

  const fileActions = useCallback(
    (item: MediaSummary, name: string): MenuChoice[][] =>
      [
        [
          ...(paths[item.id] === undefined || onOpenFolder === undefined
            ? []
            : [
                {
                  id: "show-in-files",
                  label: t("screens.adminArea.mediaPanel.showInFiles"),
                  icon: FolderOpenIcon,
                  onChoose: () => {
                    onOpenFolder(folderOf(paths[item.id] ?? ""));
                  },
                },
              ]),
          {
            id: "rebuild",
            label:
              rebuilding === item.id
                ? t("screens.adminArea.mediaPanel.rebuilding")
                : rebuilt.has(item.id)
                  ? t("screens.adminArea.mediaPanel.willRebuild")
                  : t("screens.adminArea.mediaPanel.rebuildPreviews"),
            icon: RefreshCwFilledIcon,
            isDisabled: rebuilding === item.id,
            onChoose: () => {
              setConfirming(item);
            },
          },
          {
            id: "find-subtitles",
            label: t("screens.videoPlayer.playerControls.findSubtitles"),
            icon: SubtitlesFilledIcon,
            onChoose: () => {
              setSubtitling({ id: item.id, name });
            },
          },
          {
            id: "preview-moment",
            label: t("common.chooseThePreviewMoment"),
            icon: FilmFilledIcon,
            onChoose: () => {
              onChooseMoment(item);
            },
          },
          ...(onReencode === undefined
            ? []
            : [
                {
                  id: "reencode",
                  label: t("screens.adminArea.mediaPanel.reEncode"),
                  icon: TapeFilledIcon,
                  onChoose: () => {
                    onReencode([item]);
                  },
                },
              ]),
          ...(onShowCopies === undefined
            ? []
            : [
                {
                  id: "kept-copies",
                  label: t("screens.adminArea.keptCopiesDialog.keptCopies"),
                  icon: CopyFilledIcon,
                  onChoose: () => {
                    onShowCopies(item, name);
                  },
                },
              ]),
        ],
        [
          ...moveItem([item], name),
          ...leaveOutItems(paths[item.id], name, false),
          ...(onDelete === undefined
            ? []
            : [
                {
                  id: "delete",
                  label: t("screens.adminArea.mediaPanel.deleteFile2"),
                  icon: BinFilledIcon,
                  isDestructive: true,
                  onChoose: () => {
                    setCondemned({ item, name, isWholeSeries: false });
                  },
                },
              ]),
        ],
      ].filter((group) => group.length > 0),
    [
      leaveOutItems,
      moveItem,
      onChooseMoment,
      onDelete,
      onOpenFolder,
      onReencode,
      onShowCopies,
      paths,
      rebuilding,
      rebuilt,
    ],
  );

  const refreshAction = useCallback(
    (title: MediaTitle): MenuChoice[] => [
      {
        id: "refresh",
        label: t("screens.adminArea.mediaPanel.refreshEllipsis"),
        icon: RefreshCwFilledIcon,
        onChoose: () => {
          setRefreshingTitle(title);
        },
      },
    ],
    [],
  );

  const artworkAction = useCallback(
    (title: MediaTitle): MenuChoice[] =>
      onChooseArtwork === undefined || !title.isMatched
        ? []
        : [
            {
              id: "artwork",
              label: t("screens.adminArea.mediaPanel.chooseArtwork"),
              icon: ImageFilledIcon,
              onChoose: () => {
                void withFiles(title).then((full) => {
                  onChooseArtwork({
                    mediaId: title.lead.id,
                    name: title.name,
                    isSeries: title.kind === "series",
                    mediaIds: full.episodes.map((episode) => episode.id),
                  });
                });
              },
            },
          ],
    [onChooseArtwork, withFiles],
  );

  const seriesActions = useCallback(
    (title: MediaTitle): MenuChoice[][] =>
      [
        [
          {
            id: "wrong-match",
            label: t("common.wrongMatch"),
            icon: SearchFilledIcon,
            onChoose: () => {
              onCorrect(title.lead);
            },
          },
          ...refreshAction(title),
          ...artworkAction(title),
          ...(onReencode === undefined
            ? []
            : [
                {
                  id: "reencode",
                  label: t("screens.adminArea.mediaPanel.reEncodeEveryEpisode"),
                  icon: TapeFilledIcon,
                  onChoose: () => {
                    void withFiles(title).then((full) => {
                      onReencode(full.episodes);
                    });
                  },
                },
              ]),
          {
            id: "rebuild-every",
            label: t("screens.adminArea.mediaPanel.rebuildEveryEpisodesPreviews"),
            icon: RefreshCwFilledIcon,
            onChoose: () => {
              setRebuildingSeries(title);
            },
          },
        ],
        [
          renameAction(title),
          ...moveAll(title),
          ...leaveOutItems(placeOf(title)?.folder, title.name, true),
          ...(onDelete === undefined || title.lead.seriesId === null
            ? []
            : [
                {
                  id: "delete",
                  label: t("screens.adminArea.mediaPanel.deleteSeries2"),
                  icon: BinFilledIcon,
                  isDestructive: true,
                  onChoose: () => {
                    setCondemned({ item: title.lead, name: title.name, isWholeSeries: true });
                  },
                },
              ]),
        ],
      ].filter((group) => group.length > 0),
    [
      artworkAction,
      leaveOutItems,
      moveAll,
      onCorrect,
      onDelete,
      onReencode,
      placeOf,
      refreshAction,
      renameAction,
      withFiles,
    ],
  );

  const setExcluded = useCallback(
    (files: Promise<MediaSummary[]>, isExcluded: boolean) => {
      void files
        .then((chosen) =>
          (isExcluded ? excludeTitles : includeTitles)(chosen.map((file) => file.id)),
        )
        .then(({ changed }) => {
          void cache.invalidateQueries({ queryKey: adminQueries.key });
          worked(
            t(
              isExcluded
                ? "screens.adminArea.mediaPanel.count.excludedFiles"
                : "screens.adminArea.mediaPanel.count.includedFiles",
              { count: changed },
            ),
          );
        })
        .catch((error: Error) => {
          failed(error.message);
        });
    },
    [cache],
  );

  const exclusionActions = useCallback(
    (title: MediaTitle): MenuChoice[] => {
      const { excluded, files } = exclusionOf(title, excludedIds);
      const change = (isExcluded: boolean) => {
        setExcluded(withFiles(title).then(filesOf), isExcluded);
      };

      return [
        ...(excluded === files
          ? []
          : [
              {
                id: "exclude",
                label: t("screens.adminArea.mediaPanel.exclude"),
                icon: CircleMinusFilledIcon,
                onChoose: () => {
                  change(true);
                },
              },
            ]),
        ...(excluded === 0
          ? []
          : [
              {
                id: "include",
                label: t("screens.adminArea.mediaPanel.include"),
                icon: EyeFilledIcon,
                onChoose: () => {
                  change(false);
                },
              },
            ]),
      ];
    },
    [excludedIds, setExcluded, withFiles],
  );

  const kindActions = useCallback(
    (title: MediaTitle): MenuChoice[][] => {
      switch (title.kind) {
        case "series":
          return seriesActions(title);
        case "episode":
          return [[renameAction(title)], ...fileActions(title.lead, title.name)];
        case "version":
          return [
            [renameAction(title)],
            ...fileActions(title.lead, `${title.lead.title}: ${title.name}`),
          ];
        case "season":
          return [
            [renameAction(title)],
            ...(onReencode === undefined
              ? []
              : [
                  [
                    {
                      id: "reencode",
                      label: t("screens.adminArea.mediaPanel.reEncodeThisSeason"),
                      icon: TapeFilledIcon,
                      onChoose: () => {
                        onReencode(title.episodes);
                      },
                    },
                  ],
                ]),
          ];
        case "film":
          return [
            [
              {
                id: "wrong-match",
                label: t("common.wrongMatch"),
                icon: SearchFilledIcon,
                onChoose: () => {
                  onCorrect(title.lead);
                },
              },
              ...refreshAction(title),
              ...artworkAction(title),
              renameAction(title),
              ...(title.episodes.length > 1 || (title.row?.versions ?? 0) > 0
                ? moveAll(title)
                : []),
            ],
            ...fileActions(title.lead, title.name),
          ];
      }
    },
    [
      artworkAction,
      fileActions,
      moveAll,
      onCorrect,
      onReencode,
      refreshAction,
      renameAction,
      seriesActions,
    ],
  );

  const actionsFor = useCallback(
    (title: MediaTitle): MenuChoice[][] => [...kindActions(title), exclusionActions(title)],
    [exclusionActions, kindActions],
  );

  const visible = new Map<string, MediaTitle>();

  /**
   * Notes every row drawn, by its id, beneath the titles too.
   *
   * @param rows - The rows.
   */
  const noteVisible = (rows: readonly MediaTitle[]) => {
    for (const row of rows) {
      visible.set(row.id, row);
      noteVisible(row.parts);
    }
  };

  noteVisible(shown);

  /**
   * Reads every file of the rows ticked, a title's own from the server where they have not been
   * read, each file once however many ticked rows hold it.
   *
   * @returns The files.
   */
  const filesOfPicked = async (): Promise<MediaSummary[]> => {
    const titles = await Promise.all(
      [...picked].map(async (id) => {
        const held = visible.get(id);

        if (held !== undefined && (held.row === undefined || held.parts.length > 0)) {
          return held;
        }

        const files = await cache.fetchQuery(adminQueries.titleFiles(id));

        return gatherTitles(files.files)[0] ?? null;
      }),
    );
    const byId = new Map(
      titles
        .flatMap((title) => (title === null ? [] : filesOf(title)))
        .map((file) => [file.id, file]),
    );

    return [...byId.values()];
  };

  const [lastPicked, setLastPicked] = useState<string | null>(null);
  const shiftHeld = useRef(false);
  const [isPickingAll, setIsPickingAll] = useState(false);
  const [keyed, setKeyed] = useState<
    ReadonlyMap<string, { leadId: string; kind: "film" | "show" }>
  >(new Map());
  const [editing, setEditing] = useState<readonly BulkTarget[] | null>(null);
  const [tagging, setTagging] = useState<readonly BulkTarget[] | null>(null);
  const [collecting, setCollecting] = useState<readonly CollectionSubject[] | null>(null);
  const [pickedToDelete, setPickedToDelete] = useState<readonly MediaSummary[] | null>(null);

  /**
   * Ticks or unticks a row, and with Shift held every top row between it and the last one ticked.
   *
   * @param id - The row.
   * @param isChecked - Whether it is now ticked.
   * @param isRange - Whether Shift was held.
   */
  const pick = (id: string, isChecked: boolean, isRange: boolean) => {
    const next = new Set(picked);
    const from = lastPicked === null ? -1 : shown.findIndex((one) => one.id === lastPicked);
    const to = shown.findIndex((one) => one.id === id);
    const ids =
      isRange && from >= 0 && to >= 0
        ? shown.slice(Math.min(from, to), Math.max(from, to) + 1).map((one) => one.id)
        : [id];

    for (const one of ids) {
      if (isChecked) {
        next.add(one);
      } else {
        next.delete(one);
      }
    }

    setPicked(next);
    setLastPicked(id);
  };

  /**
   * Ticks every title the list asks for, those not read yet as well.
   */
  const pickAll = () => {
    setIsPickingAll(true);

    void cache
      .fetchQuery(adminQueries.titleKeys(asked))
      .then((keys) => {
        setKeyed(
          new Map(keys.titles.map((one) => [one.id, { leadId: one.leadId, kind: one.kind }])),
        );
        setPicked(new Set(keys.titles.map((one) => one.id)));
      })
      .finally(() => {
        setIsPickingAll(false);
      });
  };

  /**
   * The list's columns, drawn from what is ticked and open now.
   *
   * @returns The columns.
   */
  const columnsOf = (): DataTableColumn<MediaTitle>[] => {
    const mixed = t("screens.adminArea.mediaPanel.mixed");

    return [
      {
        id: "choose",
        size: 52,
        enableSorting: false,
        enableResizing: false,
        header: () => (
          <Checkbox
            label={t("screens.adminArea.mediaPanel.selectEveryTitleShown")}
            hideLabel
            checked={shown.length > 0 && shown.every((one) => picked.has(one.id))}
            indeterminate={
              shown.some((one) => picked.has(one.id)) && !shown.every((one) => picked.has(one.id))
            }
            onCheckedChange={(isChecked) => {
              setPicked(new Set(isChecked ? shown.map((one) => one.id) : []));
            }}
          />
        ),
        cell: ({ row }) =>
          row.original.unreadable !== undefined ? null : (
            <span
              onClickCapture={(event) => {
                shiftHeld.current = event.shiftKey;
              }}
              onClick={(event) => {
                event.stopPropagation();
              }}
            >
              <Checkbox
                label={t("screens.adminArea.mediaPanel.selectName", { name: row.original.name })}
                hideLabel
                checked={picked.has(row.original.id)}
                onCheckedChange={(isChecked) => {
                  pick(row.original.id, isChecked, shiftHeld.current && row.depth === 0);
                }}
              />
            </span>
          ),
      },
      {
        id: "title",
        meta: { fills: true },
        header: t("common.title"),
        accessorFn: (title) => title.order,
        cell: ({ row }) => {
          const title = row.original;

          if (title.unreadable !== undefined) {
            return (
              <span
                className="flex min-w-0 items-center gap-3"
                title={pathInLibrary(title.unreadable.path, libraryPath)}
              >
                <MediaPoster className="w-7 opacity-50" src={null} />

                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="truncate font-medium text-muted">{title.name}</span>
                    <Badge size="sm" tone="error">
                      {PROBLEM_NAMES.unreadable}
                    </Badge>
                  </span>

                  <span className="text-xs text-muted [overflow-wrap:anywhere]">
                    {t("screens.adminArea.mediaPanel.notInTheLibraryReason", {
                      reason: translateMessage(title.unreadable.reason),
                    })}
                  </span>
                </span>
              </span>
            );
          }

          const isOpen = row.getIsExpanded();
          const place = title.kind === "film" || title.kind === "series" ? placeOf(title) : null;
          const problems = describeTitleProblems(title, problemsOf(title));

          return (
            <span
              className={cn("flex min-w-0 items-center gap-3", INDENTS[row.depth] ?? "")}
              title={place?.shown}
            >
              {title.kind === "episode" ? (
                <span className="w-10 shrink-0 text-xs tabular-nums text-muted">
                  {describeNumber(title.lead)}
                </span>
              ) : title.kind === "season" || title.kind === "version" ? null : (
                <MediaPoster
                  className="w-7"
                  src={
                    title.posterFrom === null
                      ? null
                      : artworkUrl(title.posterFrom, "poster", { size: "small" })
                  }
                />
              )}

              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  {row.depth === 0 ? (
                    <Button
                      variant="plain"
                      size="xs"
                      className="truncate font-medium text-text hover:underline"
                      onClick={(event) => {
                        event.stopPropagation();
                        setOpenedId(title.id);
                      }}
                    >
                      {title.name}
                    </Button>
                  ) : (
                    <span className="truncate text-sm text-text">{title.name}</span>
                  )}

                  {title.year === null ? null : (
                    <span className="text-sm tabular-nums text-muted">{title.year}</span>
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

                  {problems.problems.map((problem) => (
                    <Badge
                      key={problem}
                      size="sm"
                      tone={problem === "unreadable" ? "error" : "warning"}
                    >
                      {PROBLEM_NAMES[problem]}
                    </Badge>
                  ))}
                </span>

                {title.kind === "series" ||
                title.kind === "season" ||
                title.parts.length > 0 ||
                (title.row?.versions ?? 0) > 0 ? (
                  <span className="flex min-w-0 items-center gap-1 text-xs text-muted">
                    {row.getCanExpand() ? (
                      <RowFoldButton
                        label={
                          title.kind === "series"
                            ? t(
                                isOpen
                                  ? "screens.adminArea.mediaPanel.hideTheEpisodesOfName"
                                  : "screens.adminArea.mediaPanel.showTheEpisodesOfName",
                                { name: title.name },
                              )
                            : title.kind === "film" || title.kind === "episode"
                              ? t(
                                  isOpen
                                    ? "screens.adminArea.mediaPanel.hideTheEditionsOfName"
                                    : "screens.adminArea.mediaPanel.showTheEditionsOfName",
                                  { name: title.name },
                                )
                              : t(
                                  isOpen
                                    ? "screens.adminArea.mediaPanel.hideTheEpisodesInName"
                                    : "screens.adminArea.mediaPanel.showTheEpisodesInName",
                                  { name: title.name },
                                )
                        }
                        isOpen={isOpen}
                        onToggle={() => {
                          readBeneath(title);
                          row.toggleExpanded();
                        }}
                      />
                    ) : null}
                    <span className="truncate">{describeTitle(title)}</span>
                  </span>
                ) : null}

                {((title.kind === "series" || title.kind === "season") && isOpen
                  ? []
                  : problems.details
                ).map((detail) => (
                  <span key={detail} className="text-xs text-warning [overflow-wrap:anywhere]">
                    {detail}
                  </span>
                ))}
              </span>
            </span>
          );
        },
      },
      {
        id: "quality",
        size: 100,
        meta: { hidesOnPhones: true },
        header: t("common.quality"),
        accessorFn: (title) => Math.max(0, ...filesOf(title).map((file) => file.height)),
        cell: ({ row }) => {
          if (row.original.unreadable !== undefined) {
            return null;
          }

          const files = filesOf(row.original);
          const looks = row.original.row?.looks;
          const step =
            looks === undefined
              ? sharedOf(
                  files.map((file) => sharpestStepOf(file)?.label ?? "—"),
                  mixed,
                )
              : looks.isStepMixed
                ? mixed
                : (looks.step ?? "—");
          const range =
            looks === undefined
              ? sharedOf(
                  files.map((file) => describeRange(file.videoRange) ?? ""),
                  mixed,
                )
              : looks.isRangeMixed
                ? mixed
                : (describeRange(looks.range ?? "") ?? "");

          return step === null ? null : (
            <span className="flex items-center gap-1.5 whitespace-nowrap">
              <span className={cn("tabular-nums", step === mixed ? "text-muted" : "text-text")}>
                {step}
              </span>
              {range === null || range === "" || range === mixed ? null : (
                <Badge size="sm">{range}</Badge>
              )}
            </span>
          );
        },
      },
      {
        id: "codec",
        size: 90,
        meta: { hidesOnPhones: true },
        header: t("common.video"),
        accessorFn: (title) =>
          sharedOf(
            filesOf(title).map((file) => file.videoCodec),
            mixed,
          ) ?? "",
        cell: ({ row }) => {
          if (row.original.unreadable !== undefined) {
            return null;
          }

          const looks = row.original.row?.looks;
          const codec =
            looks === undefined
              ? sharedOf(
                  filesOf(row.original).map((file) => file.videoCodec.toUpperCase()),
                  mixed,
                )
              : looks.isCodecMixed
                ? mixed
                : (looks.codec?.toUpperCase() ?? null);

          return codec === null ? null : (
            <span className="whitespace-nowrap text-muted">{codec}</span>
          );
        },
      },
      {
        id: "audio",
        size: 120,
        meta: { hidesOnPhones: true },
        header: t("common.audio"),
        accessorFn: (title) => sharedOf(filesOf(title).map(describeAudio), mixed) ?? "",
        cell: ({ row }) => {
          if (row.original.unreadable !== undefined) {
            return null;
          }

          const looks = row.original.row?.looks;
          const audio =
            looks === undefined
              ? sharedOf(filesOf(row.original).map(describeAudio), mixed)
              : looks.isAudioMixed
                ? mixed
                : describeAudio({ ...row.original.lead, audio: looks.audio });

          return audio === null ? null : (
            <span className="whitespace-nowrap text-muted">{audio}</span>
          );
        },
      },
      {
        id: "length",
        size: 90,
        meta: { hidesOnPhones: true },
        header: t("screens.adminArea.titlePage.trackTable.length"),
        accessorFn: lengthOf,
        cell: ({ row }) =>
          row.original.unreadable !== undefined ? null : (
            <span className="whitespace-nowrap tabular-nums text-muted">
              {formatDuration(row.original.row?.durationSeconds ?? lengthOf(row.original))}
            </span>
          ),
      },
      {
        id: "size",
        size: 100,
        header: t("common.size"),
        meta: { hidesOnPhones: true },
        accessorFn: (title) => title.sizeBytes ?? 0,
        cell: ({ row }) =>
          row.original.unreadable !== undefined ? null : (
            <span className="whitespace-nowrap tabular-nums text-muted">
              {row.original.sizeBytes === null ? "—" : formatBytes(row.original.sizeBytes)}
            </span>
          ),
      },
      {
        id: "origin",
        size: 140,
        meta: { hidesOnPhones: true },
        header: t("screens.adminArea.folderView.from"),
        enableSorting: false,
        cell: ({ row }) => {
          if (row.original.unreadable !== undefined) {
            return null;
          }

          const path = row.original.row?.leadPath;
          const origin = path === null || path === undefined ? undefined : origins?.[path];

          return origin === undefined ? null : <OriginBadge origin={origin} />;
        },
      },
      {
        id: "added",
        size: 120,
        meta: { hidesOnPhones: true },
        header: t("common.added"),
        accessorFn: (title) => title.addedAt,
        cell: ({ row }) => (
          <span
            className="whitespace-nowrap tabular-nums text-muted"
            title={new Date(row.original.addedAt).toLocaleDateString(undefined, {
              dateStyle: "medium",
            })}
          >
            {row.original.unreadable === undefined
              ? describeSince(String(row.original.addedAt), Date.now())
              : t("screens.adminArea.mediaPanel.failedWhen", {
                  when: describeSince(String(row.original.addedAt), Date.now()),
                })}
          </span>
        ),
      },
      {
        id: "act",
        size: 56,
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const title = row.original;
          const file = title.unreadable;
          const groups =
            file !== undefined
              ? onOpenFolder === undefined
                ? []
                : [
                    [
                      {
                        id: "show-in-files",
                        label: t("screens.adminArea.mediaPanel.showInFiles"),
                        icon: FolderOpenIcon,
                        onChoose: () => {
                          onOpenFolder(folderOfUnreadable(file));
                        },
                      },
                      {
                        id: "read-again",
                        label: t("common.readAgain"),
                        icon: RefreshCwFilledIcon,
                        onChoose: () => {
                          readFilesAgain([file.path]);
                        },
                      },
                    ],
                  ]
              : row.depth === 0
                ? [
                    [
                      {
                        id: "open",
                        label: t("common.open"),
                        onChoose: () => {
                          setOpenedId(title.id);
                        },
                      },
                    ],
                    ...actionsFor(title),
                  ]
                : actionsFor(title);

          return groups.length === 0 ? null : (
            <span className="flex justify-end">
              <GroupedMenu
                label={t("common.actionsForName", { name: title.name })}
                groups={groups.map((items) => ({ items }))}
              />
            </span>
          );
        },
      },
    ];
  };

  const columns = columnsOf().filter((column) => !hiddenColumns.includes(column.id ?? ""));

  const isNarrowed = settledSearch.trim() !== "" || list.filters.length > 0;
  const held = isShelf ? shelved.length : isNarrowed ? 1 : (counts?.all ?? 0);
  const looking = shelved.filter((item) => item.cover === null).length;
  const emptyMessage =
    held === 0
      ? t("screens.adminArea.mediaPanel.nothingHasBeenScannedIntoThis")
      : showing === "look"
        ? isShelf
          ? t("screens.adminArea.mediaPanel.everythingHereHasACover")
          : t("screens.adminArea.mediaPanel.everythingHereIsMatchedAndHas")
        : search.trim() !== "" || list.filters.length > 0
          ? t("common.nothingHereMatchesThat")
          : showing === "twice"
            ? t("screens.adminArea.mediaPanel.noTitleIsHereTwice")
            : showing === "unreadable"
              ? t("screens.adminArea.mediaPanel.everyFileHereCouldBeRead")
              : showing === "edited"
                ? t("screens.adminArea.mediaPanel.noTitleHereHasBeenEdited")
                : showing === "excluded"
                  ? t("screens.adminArea.mediaPanel.nothingHereIsExcluded")
                  : t("common.nothingHereMatchesThat");

  /**
   * Opens the title a row of the list belongs to: a film or programme on its page, a season on its
   * Seasons tab, an episode in its editor there, and a version on the Files tab.
   *
   * @param row - The row pressed.
   */
  const openRow = (row: MediaTitle) => {
    if (row.unreadable !== undefined) {
      onOpenFolder?.(folderOfUnreadable(row.unreadable));

      return;
    }

    const top = topOf.get(row.id) ?? row;

    if (row.kind === "episode") {
      setOpenedId(top.id, {
        ...NOWHERE,
        season: row.lead.seasonNumber ?? null,
        episode: row.lead.id,
      });
    } else if (row.kind === "season") {
      setOpenedId(top.id, {
        ...NOWHERE,
        season: row.lead.seasonNumber ?? null,
        isSeasonPage: row.lead.seasonNumber !== null && row.lead.seasonNumber !== undefined,
      });
    } else if (row.kind === "version") {
      setOpenedId(top.id, { ...NOWHERE, tab: "files" });
    } else {
      setOpenedId(top.id);
    }
  };

  const opened =
    openTitle.data === undefined ? null : (gatherTitles(openTitle.data.files)[0] ?? null);
  const openedAt = openedId === null ? -1 : shown.findIndex((one) => one.id === openedId);
  const before = openedAt > 0 ? shown[openedAt - 1] : undefined;
  const after = openedAt >= 0 ? shown[openedAt + 1] : undefined;

  /**
   * The titles ticked, as the metadata of each is reached: a film or programme by its lead file, a
   * season or an episode by its own.
   *
   * @returns The titles.
   */
  const targetsOfPicked = (): BulkTarget[] =>
    [...picked].flatMap((id): BulkTarget[] => {
      const held = visible.get(id);

      if (held !== undefined) {
        const scope =
          held.kind === "episode"
            ? "episode"
            : held.kind === "season"
              ? "season"
              : held.kind === "version" && topOf.get(id)?.kind === "series"
                ? "episode"
                : "title";

        return [{ mediaId: held.lead.id, scope }];
      }

      const key = keyed.get(id);

      return key === undefined ? [] : [{ mediaId: key.leadId, scope: "title" }];
    });

  const hasPickedShows = [...picked].some(
    (id) => visible.get(id)?.kind === "series" || keyed.get(id)?.kind === "show",
  );

  /**
   * Says what a change made to many titles did, with a way to undo all of it.
   *
   * @param outcome - The change.
   */
  const toldChanged = (outcome: BulkTitleEditOutcome) => {
    void cache.invalidateQueries({ queryKey: adminQueries.key });

    if (outcome.changed.length === 0) {
      toast(t("screens.adminArea.mediaPanel.nothingNeededChanging"));

      return;
    }

    worked(
      t("screens.adminArea.mediaPanel.count.changedTitles", { count: outcome.changed.length }),
      {
        id: `bulk-${outcome.changeSetId}`,
        action: {
          label: t("common.undo"),
          onPress: () => {
            void undoTitlesInParts(outcome.changeSetId, outcome.changed)
              .then((undone) => {
                void cache.invalidateQueries({ queryKey: adminQueries.key });
                worked(t("screens.adminArea.mediaPanel.count.undoneTitles", { count: undone }));
              })
              .catch((error: Error) => {
                failed(error.message);
              });
          },
        },
      },
    );
  };

  /**
   * Makes one change to every title ticked, such as locking all their fields, and says so.
   *
   * @param change - The change.
   */
  const changePicked = (change: BulkTitleChange) => {
    void editTitlesInParts(targetsOfPicked(), change)
      .then(toldChanged)
      .catch((error: Error) => {
        failed(error.message);
      });
  };

  /**
   * Asks the catalogue again about every title ticked, keeping their edits, one after another.
   */
  const refreshPicked = () => {
    const targets = targetsOfPicked().filter((one) => one.scope === "title");

    void (async () => {
      let done = 0;

      for (const target of targets) {
        await refreshTitle(target.mediaId, "details");
        done += 1;
        toast(
          t("screens.adminArea.mediaPanel.refreshingDoneOfCount", {
            done: done.toLocaleString(),
            count: targets.length.toLocaleString(),
          }),
          { id: "bulk-refresh" },
        );
      }

      void cache.invalidateQueries({ queryKey: adminQueries.key });
    })();
  };

  const unmatchedPicked: QuickMatchTitle[] = [...picked].flatMap((id) => {
    const held = visible.get(id);

    return held === undefined || held.isMatched || (held.kind !== "film" && held.kind !== "series")
      ? []
      : [
          {
            mediaId: held.lead.id,
            name: held.name,
            year: held.year,
            kind: held.kind === "series" ? ("tv" as const) : ("movie" as const),
          },
        ];
  });
  const filmsPicked: MergeFilm[] = [...picked].flatMap((id) => {
    const held = visible.get(id);

    return held?.kind === "film"
      ? [
          {
            mediaId: held.lead.id,
            name: held.name,
            year: held.year,
            externalId: held.isMatched ? (held.lead.externalId ?? null) : null,
          },
        ]
      : [];
  });
  const moreForPicked: MenuChoice[][] = [
    [
      {
        id: "collection",
        label: t("screens.adminArea.mediaPanel.addToACollection"),
        icon: FolderPlusFilledIcon,
        onChoose: () => {
          setCollecting(
            [...picked].flatMap((id): CollectionSubject[] => {
              const held = visible.get(id);
              const isShow = held?.kind === "series" || keyed.get(id)?.kind === "show";
              const lead = held?.lead;

              if (lead !== undefined) {
                return isShow
                  ? lead.seriesId === null
                    ? []
                    : [{ seriesId: lead.seriesId }]
                  : held?.kind === "film"
                    ? [{ mediaItemId: lead.id }]
                    : [];
              }

              const key = keyed.get(id);

              return key === undefined || key.kind === "show" ? [] : [{ mediaItemId: key.leadId }];
            }),
          );
        },
      },
      ...(filmsPicked.length < 2
        ? []
        : [
            {
              id: "merge",
              label: t("screens.adminArea.mergeTitles.mergeIntoOneFilm"),
              icon: CopyFilledIcon,
              onChoose: () => {
                setMerging(filmsPicked);
              },
            },
          ]),
      ...(unmatchedPicked.length === 0
        ? []
        : [
            {
              id: "quick-match",
              label: t("screens.adminArea.quickMatch.matchAutomatically"),
              icon: SearchFilledIcon,
              onChoose: () => {
                setQuickMatching(unmatchedPicked);
              },
            },
          ]),
      {
        id: "lock",
        label: t("screens.adminArea.mediaTitlePage.lockAllFields"),
        icon: LockFilledIcon,
        onChoose: () => {
          changePicked({ lockAll: true });
        },
      },
      {
        id: "unlock",
        label: t("screens.adminArea.mediaPanel.unlockAllFields"),
        icon: UnlockFilledIcon,
        onChoose: () => {
          changePicked({ unlockAll: true });
        },
      },
    ],
    [
      ...(onReencode === undefined
        ? []
        : [
            {
              id: "reencode",
              label: t("screens.adminArea.mediaPanel.reEncodeSelected"),
              icon: TapeFilledIcon,
              onChoose: () => {
                void filesOfPicked().then(onReencode);
              },
            },
          ]),
      {
        id: "rebuild",
        label: t("screens.adminArea.mediaPanel.rebuildPreviews"),
        icon: RefreshCwFilledIcon,
        onChoose: () => {
          setAskingOfPicked("rebuild");
        },
      },
      {
        id: "rename-to-pattern",
        label: t("screens.adminArea.renameToPattern.renameToTheNamingPatternEllipsis"),
        icon: CursorTextFilledIcon,
        onChoose: () => {
          void filesOfPicked().then((files) => {
            setRenaming(files.map((file) => file.id));
          });
        },
      },
      {
        id: "exclude",
        label: t("screens.adminArea.mediaPanel.exclude"),
        icon: CircleMinusFilledIcon,
        onChoose: () => {
          setExcluded(filesOfPicked(), true);
        },
      },
      {
        id: "include",
        label: t("screens.adminArea.mediaPanel.include"),
        icon: EyeFilledIcon,
        onChoose: () => {
          setExcluded(filesOfPicked(), false);
        },
      },
      ...(onMoved === undefined
        ? []
        : [
            {
              id: "move",
              label: t("screens.adminArea.mediaPanel.moveToAnotherLibrary"),
              icon: FolderArrowRightFilledIcon,
              onChoose: () => {
                void filesOfPicked().then((files) => {
                  setMoving({
                    items: files,
                    name: t("common.count.selected", { count: picked.size }),
                    libraryId,
                  });
                });
              },
            },
          ]),
    ],
    onDelete === undefined
      ? []
      : [
          {
            id: "delete",
            label: t("common.delete"),
            icon: BinFilledIcon,
            isDestructive: true,
            onChoose: () => {
              void filesOfPicked().then(setPickedToDelete);
            },
          },
        ],
  ].filter((group) => group.length > 0);

  const selectionActions = (
    <>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          setEditing(targetsOfPicked());
        }}
        icon={PenFilledIcon}
      >
        {t("common.edit")}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          setAskingOfPicked("refresh");
        }}
        icon={RefreshCwFilledIcon}
      >
        {t("screens.adminArea.refreshTitleDialog.refresh")}
      </Button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          setTagging(targetsOfPicked());
        }}
        icon={TagFilledIcon}
      >
        {t("screens.adminArea.mediaPanel.addTags")}
      </Button>
      <GroupedMenu
        size="sm"
        align="start"
        label={t("common.more")}
        groups={moreForPicked.map((items) => ({ items }))}
      />
    </>
  );

  const filterGroups = filterGroupsOf(choices.data, chosen?.kind !== "movies");
  const chosenFilters = new Set(list.filters);

  /**
   * Changes the filters the list is narrowed by.
   *
   * @param next - The filters, each named as the server reads it.
   */
  const setFilters = (next: ReadonlySet<string>) => {
    setList({ ...list, filters: [...next] });
  };

  const viewsHere = savedViews.filter((view) => view.place.library === libraryId);

  /**
   * Keeps a new list of saved views, on this device.
   *
   * @param next - The views.
   */
  const keepViews = (next: readonly SavedView[]) => {
    setSavedViews(next);
    saveSavedViews(next);
  };

  const listTools = (
    <span className="flex items-center gap-2">
      <GroupedMenu
        label={t("screens.adminArea.savedViews.savedViews")}
        size="sm"
        icon={BookmarkIcon}
        groups={[
          ...(viewsHere.length === 0
            ? []
            : [
                {
                  items: viewsHere.map((view) => ({
                    id: `view:${view.name}`,
                    label: view.name,
                    onChoose: () => {
                      setList({ ...view.place, library: libraryId });
                    },
                  })),
                },
              ]),
          {
            items: [
              {
                id: "save",
                label: t("screens.adminArea.savedViews.saveThisView"),
                onChoose: () => {
                  setIsSavingView(true);
                },
              },
            ],
          },
          ...(viewsHere.length === 0
            ? []
            : [
                {
                  items: viewsHere.map((view) => ({
                    id: `forget:${view.name}`,
                    label: t("screens.adminArea.savedViews.forgetName", { name: view.name }),
                    onChoose: () => {
                      keepViews(savedViews.filter((one) => one !== view));
                    },
                  })),
                },
              ]),
        ]}
      />
      <FilterMenu
        label={t("screens.adminArea.mediaPanel.filterTheTitles")}
        showsWords
        groups={filterGroups}
        selected={chosenFilters}
        onChange={setFilters}
      />
      <Button
        variant="secondary"
        size="sm"
        icon={Columns3Icon}
        aria-label={t("screens.adminArea.mediaPanel.columns")}
      >
        <ButtonMenu align="end">
          <DropdownGroup label={t("screens.adminArea.mediaPanel.columns")}>
            {HIDEABLE.map((id) => (
              <DropdownCheckboxItem
                key={id}
                checked={!hiddenColumns.includes(id)}
                onCheckedChange={(isChosen: boolean) => {
                  const next = isChosen
                    ? hiddenColumns.filter((one) => one !== id)
                    : [...hiddenColumns, id];

                  setHiddenColumns(next);
                  saveHiddenColumns(next);
                }}
              >
                {columnNames[id] ?? id}
              </DropdownCheckboxItem>
            ))}
          </DropdownGroup>
        </ButtonMenu>
      </Button>
    </span>
  );

  const dialogs = (
    <>
      <RefreshTitleDialog
        mediaId={refreshingTitle?.lead.id ?? ""}
        name={refreshingTitle?.name ?? ""}
        kind={refreshingTitle?.kind === "series" ? "show" : "film"}
        isMatched={refreshingTitle?.isMatched ?? false}
        isOpen={refreshingTitle !== null}
        onClose={() => {
          setRefreshingTitle(null);
        }}
        onStarted={() => {
          void cache.invalidateQueries({ queryKey: adminQueries.key });
        }}
      />

      <RenameToPatternDialog
        key={renaming === null ? "rename-closed" : `rename-${renaming.join()}`}
        mediaIds={renaming}
        onClose={() => {
          setRenaming(null);
        }}
      />

      <MergeTitlesDialog
        key={
          merging === null ? "merge-closed" : `merge-${merging.map((one) => one.mediaId).join()}`
        }
        films={merging}
        onClose={() => {
          setMerging(null);
        }}
        onMerged={() => {
          setPicked(new Set());
          void cache.invalidateQueries({ queryKey: adminQueries.key });
        }}
      />

      <ImportSheetDialog
        libraryId={isImporting ? asked.libraryId : null}
        onClose={() => {
          setIsImporting(false);
        }}
      />

      <AudiobookAutoMatchDialog
        books={autoMatching}
        onClose={() => {
          setAutoMatching(null);
        }}
        onMatched={() => {
          void cache.invalidateQueries({ queryKey: adminQueries.key });
          void cache.invalidateQueries({ queryKey: bookQueries.key });
        }}
      />

      <QuickMatchDialog
        titles={quickMatching}
        onClose={() => {
          setQuickMatching(null);
        }}
        onFixMatch={(mediaId) => {
          const lead = [...visible.values()].find((one) => one.lead.id === mediaId)?.lead;

          if (lead !== undefined) {
            onCorrect(lead);
          }
        }}
        onMatched={() => {
          void cache.invalidateQueries({ queryKey: adminQueries.key });
        }}
      />

      <SaveViewDialog
        isOpen={isSavingView}
        onClose={() => {
          setIsSavingView(false);
        }}
        onSave={(name) => {
          setIsSavingView(false);
          keepViews([
            ...savedViews.filter((one) => one.name !== name || one.place.library !== libraryId),
            { name, place: { ...list, library: libraryId } },
          ]);
        }}
      />

      <WordsManagerDialog
        libraryId={isManagingWords ? asked.libraryId : null}
        onClose={() => {
          setIsManagingWords(false);
        }}
      />
      <OrphanedEditsDialog
        libraryId={libraryId}
        isOpen={isSeeingOrphans}
        onClose={() => {
          setIsSeeingOrphans(false);
        }}
      />

      <BulkEditDialog
        targets={editing}
        hasShows={hasPickedShows}
        libraryId={libraryId}
        onClose={() => {
          setEditing(null);
        }}
        onDone={toldChanged}
      />

      <AddTagsDialog
        targets={tagging}
        libraryId={libraryId}
        onClose={() => {
          setTagging(null);
        }}
        onDone={toldChanged}
      />

      <AddToCollectionDialog
        subject={collecting}
        title={t("common.count.titles", { count: collecting?.length ?? 0 })}
        onClose={() => {
          setCollecting(null);
        }}
      />

      <FindSubtitlesDialog
        media={subtitling}
        onClose={() => {
          setSubtitling(null);
        }}
      />

      <MoveToLibraryDialog
        target={moving}
        libraries={libraries}
        onClose={() => {
          setMoving(null);
        }}
        onMoved={(toLibraryId, jobId) => {
          setMoving(null);
          onMoved?.(toLibraryId, jobId);
        }}
      />

      <LeaveOutDialog
        target={leaving}
        onClose={() => {
          setLeaving(null);
        }}
      />

      <AlertDialog
        open={askingOfPicked !== null}
        title={
          askingOfPicked === "rebuild"
            ? t("screens.adminArea.mediaPanel.count.rebuildThePreviewsOfTitles", {
                count: picked.size,
              })
            : t("screens.adminArea.mediaPanel.count.updateTheDetailsOfTitles", {
                count: picked.size,
              })
        }
        detail={
          askingOfPicked === "rebuild"
            ? t("screens.adminArea.mediaPanel.itsPreviewsAndThumbnailsAreThrown")
            : t("screens.adminArea.refreshTitleDialog.updateDetailsDetail")
        }
        confirmLabel={
          askingOfPicked === "rebuild"
            ? t("screens.adminArea.mediaPanel.rebuildPreviews")
            : t("screens.adminArea.refreshTitleDialog.updateDetails")
        }
        onOpenChange={(open) => {
          if (!open) {
            setAskingOfPicked(null);
          }
        }}
        onConfirm={() => {
          if (askingOfPicked === "rebuild") {
            void filesOfPicked().then((files) => {
              for (const file of files) {
                void rebuild(file);
              }
            });
          } else {
            refreshPicked();
          }

          setAskingOfPicked(null);
        }}
      />

      <AlertDialog
        open={rebuildingSeries !== null}
        title={t("screens.adminArea.mediaPanel.rebuildThePreviewsForTitle", {
          title: rebuildingSeries?.name ?? "",
        })}
        detail={t("screens.adminArea.mediaPanel.itsPreviewsAndThumbnailsAreThrown")}
        confirmLabel={t("screens.adminArea.mediaPanel.rebuildPreviews")}
        destructive
        onOpenChange={(open) => {
          if (!open) {
            setRebuildingSeries(null);
          }
        }}
        onConfirm={() => {
          if (rebuildingSeries !== null) {
            void withFiles(rebuildingSeries).then((full) => {
              for (const episode of full.episodes) {
                void rebuild(episode);
              }
            });
          }

          setRebuildingSeries(null);
        }}
      />

      <AlertDialog
        open={confirming !== null}
        title={
          confirming === null
            ? t("screens.adminArea.mediaPanel.rebuildThePreviewsForThisTitle")
            : t("screens.adminArea.mediaPanel.rebuildThePreviewsForTitle", {
                title: confirming.title,
              })
        }
        detail={t("screens.adminArea.mediaPanel.itsPreviewsAndThumbnailsAreThrown")}
        confirmLabel={t("screens.adminArea.mediaPanel.rebuildPreviews")}
        destructive
        busy={rebuilding !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirming(null);
          }
        }}
        onConfirm={() => {
          if (confirming === null) {
            return;
          }

          void rebuild(confirming).then(() => {
            setConfirming(null);
          });
        }}
      />

      {onDelete === undefined ? null : (
        <AlertDialog
          open={condemned !== null}
          title={
            condemned?.isWholeSeries === true
              ? t("screens.adminArea.mediaPanel.deleteEveryEpisodeOfName", {
                  name: condemned.name,
                })
              : condemned === null
                ? t("screens.adminArea.mediaPanel.deleteThisFile")
                : t("common.deleteName", { name: condemned.name })
          }
          detail={
            condemned?.isWholeSeries === true
              ? t("screens.adminArea.mediaPanel.everyEpisodesFileIsDeletedFrom")
              : t("screens.adminArea.mediaPanel.theFileIsDeletedFromThe")
          }
          confirmLabel={
            condemned?.isWholeSeries === true
              ? t("screens.adminArea.mediaPanel.deleteSeries")
              : t("screens.adminArea.mediaPanel.deleteFile")
          }
          destructive
          busy={isDeleting}
          onOpenChange={(open) => {
            if (!open) {
              setCondemned(null);
            }
          }}
          onConfirm={() => {
            if (condemned === null) {
              return;
            }

            setIsDeleting(true);

            void onDelete(condemned.item, condemned.isWholeSeries).then((isGone) => {
              setIsDeleting(false);

              if (isGone) {
                setCondemned(null);
              }
            });
          }}
        />
      )}
    </>
  );

  const titlePage =
    openedId === null ? null : opened === null ? (
      openTitle.isError ? (
        <ErrorState
          tryAgainLabel={t("common.tryAgain")}
          size="compact"
          title={t("screens.adminArea.mediaPanel.theTitleCouldNotBeRead")}
          {...(openTitle.error.message ? { detail: openTitle.error.message } : {})}
          onTryAgain={() => {
            void openTitle.refetch();
          }}
          tryingAgain={openTitle.isFetching}
        />
      ) : (
        <Spinner center="area" size="sm" label={t("common.loading")} />
      )
    ) : (
      <MediaTitlePage
        title={opened}
        excludedIds={excludedIds}
        library={tabs.find((one) => one.id === opened.libraryId) ?? null}
        actionsFor={actionsFor}
        place={opened.kind === "film" || opened.kind === "series" ? placeOf(opened) : null}
        paths={paths}
        onCorrect={onCorrect}
        {...(onOpenFolder === undefined ? {} : { onOpenFolder })}
        {...(onOpenInCatalogue === undefined ? {} : { onOpenInCatalogue })}
        onBack={() => {
          setOpenedId(null);
        }}
        {...(before === undefined
          ? {}
          : {
              onPrevious: () => {
                setOpenedId(before.id, { ...NOWHERE, tab: place.tab });
              },
            })}
        {...(after === undefined
          ? {}
          : {
              onNext: () => {
                setOpenedId(after.id, { ...NOWHERE, tab: place.tab });
              },
            })}
        titlePlace={place}
        onTitlePlace={moveTo}
        libraries={libraries}
        mayManageFiles={mayManageFiles}
        {...(onFilesChanged === undefined ? {} : { onFilesChanged })}
        {...(onScan === undefined ? {} : { onScan })}
      />
    );

  const filterChoices = isShelf
    ? [
        {
          id: "all",
          label: t("screens.adminArea.mediaPanel.count.allTitles", { count: shelved.length }),
        },
        ...(shelfAudiobooks.length === 0
          ? []
          : [
              {
                id: "matched",
                label: t("screens.adminArea.mediaPanel.count.matched", {
                  count: matchCounts.matched,
                }),
              },
              {
                id: "review",
                label: t("screens.adminArea.mediaPanel.count.needsALook", {
                  count: matchCounts.review,
                }),
              },
              {
                id: "unmatched",
                label: t("screens.adminArea.mediaPanel.count.unmatched", {
                  count: matchCounts.unmatched,
                }),
              },
            ]),
        {
          id: "look",
          label: t("screens.adminArea.mediaPanel.count.noCover", { count: looking }),
        },
        {
          id: "unreadable",
          label: t("screens.adminArea.mediaPanel.count.unreadable", {
            count: shelfUnreadable.length,
          }),
        },
      ]
    : SHOWING.map((item) => ({
        id: item.id,
        label: item.label(
          (counts?.[item.id] ?? 0) +
            (item.id === "unreadable" ? (toFixFiles.get(libraryId) ?? 0) : 0),
        ),
      }));
  const filterShown = isShelf && matchShownHere !== "all" ? matchShownHere : showing;
  const chooseFilter = (id: string) => {
    const found = SHOWING.find((item) => item.id === id);

    if (id === "matched" || id === "review" || id === "unmatched") {
      setMatchShown(id);
      setShowing("all");
    } else if (found !== undefined) {
      setMatchShown("all");
      setShowing(found.id);
    }
  };
  const shownLibrary = tabs.find((one) => one.id === libraryId);
  const libraryRuns = librariesByPlace(tabs, faces.data ?? []).reduce<
    { group: string | null; places: { id: string; label: string; library: Library }[] }[]
  >((runs, one) => {
    const count = toFix.get(one.library.id) ?? 0;
    const place = {
      id: one.library.id,
      label:
        count === 0
          ? one.library.name
          : t("screens.adminArea.mediaPanel.count.nameToFix", { name: one.library.name, count }),
      library: one.library,
    };
    const last = runs.at(-1);

    if (last !== undefined && last.group === one.group) {
      last.places.push(place);

      return runs;
    }

    return [...runs, { group: one.group, places: [place] }];
  }, []);
  const libraryMenu =
    tabs.length < 2 || shownLibrary === undefined ? null : (
      <Button
        variant="subtle"
        size="xs"
        icon={libraryLookOf(shownLibrary.kind, shownLibrary.flavour).icon}
        aria-label={t("common.whichLibrary")}
        className="shrink-0 gap-1.5"
      >
        <span className="max-w-40 truncate">{shownLibrary.name}</span>
        <Icon of={ChevronDownFilledIcon} size={12} tone="muted" />
        <ButtonMenu align="start">
          {libraryRuns.map((run) => {
            const items = run.places.map((place) => (
              <DropdownItem
                key={place.id}
                icon={libraryLookOf(place.library.kind, place.library.flavour).icon}
                current={place.id === libraryId}
                onClick={() => {
                  setChosenLibrary(place.id);
                }}
              >
                {place.label}
              </DropdownItem>
            ));

            return run.group === null ? (
              items
            ) : (
              <DropdownGroup key={run.group} label={run.group}>
                {items}
              </DropdownGroup>
            );
          })}
        </ButtonMenu>
      </Button>
    );
  const moreMenu =
    asked.libraryId === "" ? null : (
      <GroupedMenu
        label={t("screens.adminArea.mediaPanel.moreForTheMedia")}
        size="sm"
        groups={[
          {
            items: [
              {
                id: "words",
                label: t("screens.adminArea.wordsManager.genresAndTags"),
                onChoose: () => {
                  setIsManagingWords(true);
                },
              },
              {
                id: "import",
                label: t("screens.adminArea.importSheet.importASpreadsheet"),
                onChoose: () => {
                  setIsImporting(true);
                },
              },
              {
                id: "export",
                label: t("screens.adminArea.mediaPanel.exportAsASpreadsheet"),
                onChoose: () => {
                  window.location.assign(`/api/admin/titles/export${searchOfTitleList(asked)}`);
                },
              },
              ...(orphanCount === 0
                ? []
                : [
                    {
                      id: "orphans",
                      label: t("screens.adminArea.mediaPanel.count.editsWithoutATitle", {
                        count: orphanCount,
                      }),
                      onChoose: () => {
                        setIsSeeingOrphans(true);
                      },
                    },
                  ]),
            ],
          },
        ]}
      />
    );

  return (
    <>
      {titlePage}
      <div
        className={openedId === null ? "contents" : "invisible h-0 overflow-hidden"}
        inert={openedId !== null}
      >
        <Tabs
          value={view}
          onValueChange={(next) => {
            const chosenView = MEDIA_VIEWS.find((one) => one === next);

            if (chosenView !== undefined) {
              (onView ?? setLocalView)(chosenView);
            }
          }}
        >
          <Card
            title={t("common.media")}
            padding="none"
            tabs={
              <TabList
                label={t("screens.adminArea.mediaPanel.howToShowTheMedia")}
                look="underline"
                size="sm"
              >
                <Tab value="titles">{t("screens.adminArea.cataloguePanel.titles")}</Tab>
                <Tab value="folders">{t("screens.adminArea.folderBrowser.folders")}</Tab>
              </TabList>
            }
            actions={<>{freshness === undefined ? null : <FreshnessNote {...freshness} />}</>}
          >
            <TabPanel value="folders" className="h-full">
              <FolderView
                libraries={libraries}
                mayDelete={mayManageFiles}
                openAt={folder}
                onChanged={() => {
                  onFilesChanged?.();
                }}
                onScan={(scanned) => {
                  onScan?.(scanned);
                }}
                {...(onFolder === undefined ? {} : { onOpen: onFolder })}
                onOpenTitle={setOpenedId}
              />
            </TabPanel>

            <TabPanel value="titles" className="h-full">
              <div className="@container flex h-[calc(100dvh-5.5rem)] min-h-[32rem] flex-col">
                <Tabs
                  value={libraryId}
                  onValueChange={setChosenLibrary}
                  className="flex min-h-0 flex-1 flex-col"
                >
                  {isUnreachable ? (
                    <p className="p-5 text-sm text-muted">
                      {t("screens.adminArea.mediaPanel.theLibrariesCouldNotBeRead")}
                    </p>
                  ) : tabs.length === 0 && stillReading.libraries ? (
                    <Spinner center="area" label={t("common.readingTheLibraries")} size="sm" />
                  ) : tabs.length === 0 ? (
                    <p className="p-5 text-sm text-muted">
                      {t("screens.adminArea.mediaPanel.thereIsNoLibraryYetAdd")}
                    </p>
                  ) : (
                    <>
                      <AlertDialog
                        open={pickedToDelete !== null}
                        destructive
                        title={t("screens.adminArea.mediaPanel.count.deleteCountFiles", {
                          count: pickedToDelete?.length ?? 0,
                        })}
                        detail={t("screens.adminArea.mediaPanel.theFilesAreDeletedFromTheDisk")}
                        confirmLabel={t("common.delete")}
                        onOpenChange={(open) => {
                          if (!open) {
                            setPickedToDelete(null);
                          }
                        }}
                        onConfirm={() => {
                          for (const file of pickedToDelete ?? []) {
                            void onDelete?.(file, false);
                          }

                          setPickedToDelete(null);
                          setPicked(new Set());
                        }}
                      />
                      <div className="sticky top-0 z-10 flex shrink-0 flex-wrap items-center gap-2 border-b border-border px-2 py-1.5">
                        {libraryMenu}
                        {picked.size > 0 && !isShelf ? (
                          <SelectionBar
                            count={picked.size}
                            total={total}
                            onSelectAll={pickAll}
                            selectingAll={isPickingAll}
                            onClear={() => {
                              setPicked(new Set());
                            }}
                            countLabel={t("common.count.selected", { count: picked.size })}
                            selectAllLabel={t("ui.selectionBar.count.selectAll", { count: total })}
                            clearLabel={t("common.clear")}
                          >
                            {selectionActions}
                          </SelectionBar>
                        ) : (
                          <Button
                            variant="subtle"
                            size="xs"
                            aria-label={t("screens.adminArea.mediaPanel.whichTitles")}
                            className="shrink-0 gap-1.5"
                          >
                            <span className="max-w-48 truncate">
                              {filterChoices.find((item) => item.id === filterShown)?.label}
                            </span>
                            <Icon of={ChevronDownFilledIcon} size={12} tone="muted" />
                            <ButtonMenu align="start">
                              {filterChoices.map((item) => (
                                <DropdownItem
                                  key={item.id}
                                  current={item.id === filterShown}
                                  onClick={() => {
                                    chooseFilter(item.id);
                                  }}
                                >
                                  {item.label}
                                </DropdownItem>
                              ))}
                            </ButtonMenu>
                          </Button>
                        )}
                        <div className="ms-auto flex flex-wrap items-center gap-2">
                          {view === "titles" ? (
                            <div className="hidden w-52 shrink-0 @lg:block @4xl:w-60">
                              <Input
                                size="sm"
                                icon={SearchFilledIcon}
                                type="search"
                                aria-label={t("screens.adminArea.mediaPanel.findAProgrammeOrFilm")}
                                placeholder={t("common.findATitle")}
                                value={search}
                                onValueChange={setSearch}
                                className="w-full"
                              />
                            </div>
                          ) : null}
                          {picked.size > 0 || unreadableHere.length === 0 ? null : (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                readFilesAgain(unreadableHere.map((file) => file.path));
                              }}
                            >
                              {t("screens.adminArea.mediaPanel.readAllAgain")}
                              <Icon of={RefreshCwFilledIcon} size={15} />
                            </Button>
                          )}
                          {shelfAudiobooks.length === 0 ? null : (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={shelfAudiobooks.every(
                                (book) => book.match?.state === "matched",
                              )}
                              onClick={() => {
                                setAutoMatching(
                                  shelfAudiobooks.filter((book) => book.match?.state !== "matched"),
                                );
                              }}
                            >
                              {t("screens.adminArea.quickMatch.matchAutomatically")}
                              <Icon of={SearchFilledIcon} size={15} />
                            </Button>
                          )}
                          {picked.size > 0 || isShelf ? null : listTools}
                          {moreMenu}
                        </div>
                      </div>
                      {isShelf || chosenFilters.size === 0 ? null : (
                        <div className="border-b border-border px-3 py-2">
                          <AppliedFilters
                            groups={filterGroups}
                            selected={chosenFilters}
                            onRemove={(id) => {
                              setFilters(new Set([...chosenFilters].filter((one) => one !== id)));
                            }}
                            onClear={() => {
                              setFilters(new Set());
                            }}
                          />
                        </div>
                      )}
                      {tabs.map((library) => (
                        <TabPanel
                          key={library.id}
                          value={library.id}
                          className="flex min-h-0 flex-1 flex-col"
                        >
                          {(
                            library.kind === "music"
                              ? stillReading.albums
                              : isBookKind(library.kind)
                                ? stillReading.books
                                : stillReading.files
                          ) ? (
                            <Spinner
                              center="area"
                              label={t("common.readingTheLibraries")}
                              size="sm"
                            />
                          ) : library.kind === "music" || isBookKind(library.kind) ? (
                            <ShelfTable
                              label={t("screens.adminArea.mediaPanel.everythingInName", {
                                name: library.name,
                              })}
                              items={library.id === libraryId ? shelfShown : []}
                              emptyMessage={emptyMessage}
                              {...(onOpenFolder === undefined ? {} : { onOpenFolder })}
                              onReadAgain={readFilesAgain}
                              onOpen={(item) => {
                                if (item.childrenAre === "tracks") {
                                  setOpenAlbums((was) => new Set(was).add(item.id));
                                }
                              }}
                            />
                          ) : library.id === libraryId && pages.isPending ? (
                            <Spinner
                              center="area"
                              label={t("common.readingTheLibraries")}
                              size="sm"
                            />
                          ) : (
                            <DataTable
                              label={t("screens.adminArea.mediaPanel.everythingInName", {
                                name: library.name,
                              })}
                              columns={columns}
                              rows={
                                library.id === libraryId
                                  ? [...unreadableRows, ...shown]
                                  : [...NO_ROWS]
                              }
                              totalRows={total}
                              hasMoreRows={pages.hasNextPage}
                              onReachEnd={() => {
                                if (!pages.isFetchingNextPage) {
                                  void pages.fetchNextPage();
                                }
                              }}
                              sorting={{
                                id: list.sort,
                                descending: list.isDescending,
                              }}
                              onSortingChange={(sorting) => {
                                setList({
                                  ...list,
                                  sort: sortOfColumn(sorting?.id ?? ""),
                                  isDescending: sorting?.descending ?? false,
                                });
                              }}
                              getRowId={(title) => title.id}
                              canOpen={(title) =>
                                title.parts.length > 0 ||
                                (title.row !== undefined &&
                                  (title.row.kind === "show" || title.row.versions > 0))
                              }
                              onChooseRow={openRow}
                              look="flush"
                              className="min-h-0 flex-1 [&_[data-height=fill]]:max-h-none [&_[data-height=fill]]:flex-1"
                              height="fill"
                              virtual
                              getSubRows={(title) =>
                                title.parts.length === 0 ? undefined : title.parts
                              }
                              empty={emptyMessage}
                            />
                          )}
                        </TabPanel>
                      ))}
                    </>
                  )}
                </Tabs>
              </div>
            </TabPanel>
          </Card>
        </Tabs>
      </div>
      {dialogs}
    </>
  );
};

MediaPanel.displayName = "MediaPanel";

export { MediaPanel };
