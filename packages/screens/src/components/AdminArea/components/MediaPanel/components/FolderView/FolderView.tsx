import { useCallback, useDeferredValue, useMemo, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bin as BinFilledIcon,
  EyeOff as EyeOffFilledIcon,
  FileArrowUp as FileArrowUpFilledIcon,
  FolderOpen as FolderOpenFilledIcon,
  FolderPlus as FolderPlusFilledIcon,
  HardDrive as HardDriveIcon,
  Move as MoveFilledIcon,
  PenLine as PenLineFilledIcon,
  Search as SearchIcon,
} from "@keyline-icons/react/fill";
import { GroupedMenuItems } from "@ValenceScreens/components/GroupedMenu/components/GroupedMenuItems/GroupedMenuItems";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { EmptyState } from "@ValenceLabs/core/components/EmptyState/EmptyState";
import { FileManager } from "@ValenceLabs/core/components/FileManager/FileManager";
import type {
  FileColumn,
  FileEntry,
  FileManagerLabels,
  FileManagerView,
} from "@ValenceLabs/core/components/FileManager/FileManager.types";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { createFolder } from "@ValenceClient/admin/createFolder";
import { changeLibraryFile } from "@ValenceClient/admin/changeLibraryFile";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { RequestFailed } from "@ValenceClient/query/RequestFailed";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import { LeaveOutDialog } from "@ValenceScreens/components/AdminArea/components/LeaveOutDialog/LeaveOutDialog";
import type { LeaveOutTarget } from "@ValenceScreens/components/AdminArea/components/LeaveOutDialog/LeaveOutDialog.types";
import { libraryLookOf } from "@ValenceScreens/components/AdminArea/libraryLookOf";
import { libraryHolding } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/libraryHolding";
import { fileKindOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/fileKindOf";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { failureOfThrown } from "@ValenceScreens/admin/failureOf";
import { FolderSize } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FolderSize/FolderSize";
import { UploadMediaDialog } from "@ValenceScreens/components/AdminArea/components/UploadMediaDialog/UploadMediaDialog";
import { NameEntryDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/NameEntryDialog/NameEntryDialog";
import { MoveEntryDialog } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/MoveEntryDialog/MoveEntryDialog";
import { FileDetails } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FileDetails/FileDetails";
import { trailInLibrary } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/trailInLibrary";
import type { LibraryEntry } from "@ValenceContracts/schemas/LibraryFiles";
import type {
  FolderColumn,
  FolderViewProps,
} from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/FolderView.types";
import { t } from "@ValenceI18n/t";

const NO_COLUMNS: readonly FolderColumn[] = [];

/**
 * What the file manager calls each of its parts, in the words of whoever is reading.
 *
 * @returns Its labels.
 */
const labelsOf = (): Partial<FileManagerLabels> => ({
  back: t("common.back"),
  forward: t("screens.adminArea.fileManager.goForward"),
  up: t("common.upAFolder"),
  search: t("screens.adminArea.filesPanel.findInThisFolder"),
  views: t("screens.adminArea.fileManager.viewAs"),
  list: t("screens.adminArea.fileManager.asList"),
  grid: t("screens.adminArea.fileManager.asGrid"),
  columns: t("screens.adminArea.mediaPanel.columns"),
  inspector: t("common.details"),
  places: t("common.libraries"),
  name: t("common.name"),
  size: t("common.size"),
  changed: t("screens.adminArea.filesPanel.changed"),
  loading: t("screens.adminArea.filesPanel.readingTheFolder"),
  empty: t("screens.adminArea.filesPanel.thisFolderIsEmpty"),
  emptyDetail: t("screens.adminArea.fileManager.nothingHasBeenPutHereYet"),
  dropToUpload: t("screens.adminArea.fileManager.dropToUploadHere"),
  holds: t("common.holds"),
  items: (count) => t("common.count.items", { count }),
  actionsFor: (name) => t("common.actionsForName", { name }),
  selected: (count) => t("common.count.selected", { count }),
  selectAll: (count) => t("ui.selectionBar.count.selectAll", { count }),
  clear: t("common.clear"),
  actions: t("common.actions"),
});

/**
 * Media's folder view, the file manager: what is in each library's folders, as it sits on the disk, with everything an
 * administrator does to files without a terminal — find something by name, open a folder, rename,
 * move or delete what is there, make a folder, and upload into the one being looked at.
 *
 * It starts at the libraries and never leaves them; the server refuses anything outside one, and a
 * library's own folder cannot be renamed, moved or deleted here. Whatever changes, the libraries it
 * touched are scanned, so the catalogue follows the disk without a second gesture. A file Valence
 * has in its catalogue says so, since those are the ones a change is felt by.
 *
 * Each folder keeps how it was sorted and which page it was on, so stepping into a folder and back
 * out finds the one left the way it was left, as a desktop file manager does.
 *
 * @param libraries - The libraries there are, for knowing which one a folder is in.
 * @param mayDelete - Whether the one looking may delete media, which decides whether Delete is offered.
 * @param openAt - A folder to open, handed in from elsewhere; a new one opens it, and nothing leaves
 *   whatever folder is open alone.
 * @param onChanged - Told that something on the disk changed, so what depends on the catalogue can
 *   be read again.
 * @param onScan - Asked to scan a library once something is uploaded into it.
 * @param onOpen - Told which folder is open, or nothing for the libraries, so the address can keep it.
 * @param onOpenTitle - Opens the title a file or folder belongs to, by its id in Media.
 * @param root - The highest folder it shows, such as a library's or a title's own, where it may not
 *   go above one.
 * @param search - What to search for, where the search box is somebody else's.
 * @param keeps - Which entries to show, where only some of a folder belong here.
 * @param columns - More columns to show after each entry's name, such as a video's quality.
 * @param actionsOf - More of what can be done to an entry, offered in its menu.
 * @param hidesTitles - Whether to leave out the title column, where every entry is the same title's.
 */
const FolderView = ({
  libraries,
  mayDelete,
  openAt = null,
  onChanged,
  onScan,
  onOpen,
  onOpenTitle,
  root = null,
  search,
  keeps,
  columns: moreColumns = NO_COLUMNS,
  actionsOf,
  hidesTitles = false,
}: FolderViewProps) => {
  const [pickedAt, setAt] = useState<string | null>(openAt ?? root);
  const at = pickedAt ?? (root === null ? (libraries[0]?.path ?? null) : null);
  const [wasHanded, setWasHanded] = useState(openAt);
  const [ownTyped, setTyped] = useState("");
  const typed = search ?? ownTyped;
  const words = useDeferredValue(typed.trim());
  const isSearching = words.length >= 2;
  const [renaming, setRenaming] = useState<LibraryEntry | null>(null);
  const [moving, setMoving] = useState<readonly LibraryEntry[] | null>(null);
  const [condemned, setCondemned] = useState<readonly LibraryEntry[] | null>(null);
  const [chosenPaths, setChosenPaths] = useState<ReadonlySet<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [isNamingFolder, setIsNamingFolder] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [view, setView] = useState<FileManagerView>("list");
  const [uploadInto, setUploadInto] = useState("");
  const [dropped, setDropped] = useState<readonly File[] | undefined>(undefined);
  const [leaving, setLeaving] = useState<LeaveOutTarget | null>(null);
  const [isOnlyOrphans, setIsOnlyOrphans] = useState(false);
  const cache = useQueryClient();

  const asked = useQuery(adminQueries.libraryFolder(at));
  const searched = useQuery({ ...adminQueries.libraryFileSearch(words, at), enabled: isSearching });

  const folder = asked.data ?? null;
  const library =
    libraries.find((one) => one.id === folder?.libraryId) ??
    libraries.find((one) => one.path === at) ??
    (at === null ? null : libraryHolding(at, libraries));
  const status = asked.error instanceof RequestFailed ? asked.error.status : null;
  const listed = useMemo(
    () =>
      (isSearching ? (searched.data?.entries ?? []) : (folder?.entries ?? [])).filter(
        (entry) => keeps === undefined || keeps(entry),
      ),
    [isSearching, searched.data, folder, keeps],
  );
  const orphanCount = listed.filter((entry) => entry.status === "orphaned").length;
  const rows = isOnlyOrphans ? listed.filter((entry) => entry.status === "orphaned") : listed;
  const isInLibrary =
    at !== null && folder?.libraryPath !== null && folder?.libraryPath !== undefined;
  const inLibrary =
    folder?.libraryPath === null || folder?.libraryPath === undefined || folder.path === null
      ? ""
      : folder.path.slice(folder.libraryPath.length).replace(/^[\\/]+/, "");

  const chosen = rows.filter((entry) => chosenPaths.has(entry.path));
  const show = useCallback((path: string | null) => {
    setTyped("");
    setChosenPaths(new Set());
    setAt(path);
  }, []);

  const open = useCallback(
    (path: string | null) => {
      show(path);
      onOpen?.(path);
    },
    [show, onOpen],
  );

  const shownPath = useCallback(
    (path: string): string => {
      const holding = libraryHolding(path, libraries);

      return holding === null
        ? path
        : `${holding.name}/${path.slice(holding.path.length).replace(/^[\\/]+/, "")}`;
    },
    [libraries],
  );

  if (wasHanded !== openAt) {
    setWasHanded(openAt);

    show(openAt ?? root);
  }

  const refresh = async () => {
    await cache.invalidateQueries({
      queryKey: adminQueries.libraryFolder(null).queryKey.slice(0, -1),
    });
    onChanged();
  };

  const change = async (
    entry: LibraryEntry,
    what: Parameters<typeof changeLibraryFile>[1],
    done: string,
  ): Promise<string | null> => {
    const failure = await failureOfThrown(() => changeLibraryFile(entry.path, what));

    tellOutcome(done, failure);

    if (failure === null) {
      await refresh();
    }

    return failure;
  };

  const changeEach = async (
    entries: readonly LibraryEntry[],
    what: Parameters<typeof changeLibraryFile>[1],
    done: (name: string) => string,
  ): Promise<readonly LibraryEntry[]> => {
    const landed: LibraryEntry[] = [];
    let failure: string | null = null;

    for (const entry of entries) {
      failure = await failureOfThrown(() => changeLibraryFile(entry.path, what));

      if (failure !== null) {
        break;
      }

      landed.push(entry);
    }

    const said = done(
      landed.length === 1
        ? (landed[0]?.name ?? "")
        : t("common.count.items", { count: landed.length }),
    );

    if (failure !== null && landed.length > 0) {
      tellOutcome(said, null);
    }

    tellOutcome(said, failure);

    if (landed.length > 0) {
      await refresh();
    }

    return entries.filter((entry) => !landed.includes(entry));
  };

  const leaveOutItemsFor = useCallback(
    (entry: LibraryEntry) => {
      const holding = libraryHolding(entry.path, libraries);

      return holding === null
        ? []
        : [
            {
              id: "leave-out",
              label: t("common.leaveOutOfTheLibrary"),
              icon: EyeOffFilledIcon,
              onChoose: () => {
                setLeaving({
                  libraryId: holding.id,
                  libraryPath: holding.path,
                  path: entry.path,
                  name: entry.name,
                  isFolder: entry.isFolder,
                });
              },
            },
          ];
    },
    [libraries],
  );

  const byPath = useMemo(() => new Map(rows.map((entry) => [entry.path, entry])), [rows]);

  const fileOf = useCallback(
    (entry: LibraryEntry): FileEntry => ({
      id: entry.path,
      name: entry.name,
      kind: fileKindOf(entry.name, entry.isFolder),
      size:
        entry.isFolder && isInLibrary ? (
          <FolderSize path={entry.path} />
        ) : entry.sizeBytes === null ? undefined : (
          formatBytes(entry.sizeBytes)
        ),
      sizeBytes: entry.isFolder
        ? cache.getQueryData(adminQueries.folderMeasure(entry.path).queryKey)?.sizeBytes
        : (entry.sizeBytes ?? undefined),
      changed:
        entry.modifiedAt === null ? undefined : new Date(entry.modifiedAt).toLocaleDateString(),
      changedAt: entry.modifiedAt === null ? undefined : Date.parse(entry.modifiedAt),
      note: isSearching ? (
        <span className="truncate text-xs text-muted">{shownPath(entry.path)}</span>
      ) : undefined,
    }),
    [cache, isInLibrary, isSearching, shownPath],
  );

  const entries = useMemo(() => rows.map(fileOf), [rows, fileOf]);

  const trail = useMemo(
    () =>
      at === null || library === null
        ? []
        : trailInLibrary(folder?.path ?? at, library.path, library.name)
            .filter(
              (segment) =>
                root === null || segment.path === root || segment.path.startsWith(`${root}/`),
            )
            .map((segment) => ({ value: segment.path, label: segment.label })),
    [at, folder, library, root],
  );

  const above = useQueries({
    queries: (view === "columns" ? trail.slice(0, -1) : []).map((crumb) =>
      adminQueries.libraryFolder(crumb.value === "" ? null : crumb.value),
    ),
  });

  const levels = trail.slice(0, -1).map((crumb, index) => {
    const read = above[index];

    return {
      id: crumb.value,
      loading: read?.isPending === true,
      entries: (read?.data?.entries ?? [])
        .filter((entry) => entry.isFolder || keeps === undefined || keeps(entry))
        .map(fileOf),
    };
  });

  const menuGroupsOf = (entry: LibraryEntry) =>
    [
      {
        items: [
          ...(entry.isFolder
            ? [
                {
                  id: "open",
                  label: t("common.open"),
                  icon: FolderOpenFilledIcon,
                  onChoose: () => {
                    open(entry.path);
                  },
                },
              ]
            : []),
          {
            id: "rename",
            label: t("screens.adminArea.filesPanel.rename"),
            icon: PenLineFilledIcon,
            onChoose: () => {
              setRenaming(entry);
            },
          },
          {
            id: "move",
            label: t("common.move"),
            icon: MoveFilledIcon,
            onChoose: () => {
              setMoving([entry]);
            },
          },
        ],
      },
      ...(actionsOf?.(entry) ?? []).map((items) => ({ items })),
      {
        items: [
          ...leaveOutItemsFor(entry),
          ...(mayDelete
            ? [
                {
                  id: "delete",
                  label: t("common.delete"),
                  icon: BinFilledIcon,
                  isDestructive: true,
                  onChoose: () => {
                    setCondemned([entry]);
                  },
                },
              ]
            : []),
        ],
      },
    ].filter((group) => group.items.length > 0);

  const extraColumns: FileColumn[] = [
    ...(hidesTitles || at === null
      ? []
      : [
          {
            id: "title",
            header: t("common.title"),
            size: 176,
            sortValue: (shown: FileEntry) => byPath.get(shown.id)?.title ?? "",
            cell: (shown: FileEntry) => {
              const entry = byPath.get(shown.id);
              const title = entry?.title;
              const titleId = entry?.titleId;

              return title === null || title === undefined ? (
                <span className="text-muted">—</span>
              ) : titleId === null || titleId === undefined || onOpenTitle === undefined ? (
                <span className="truncate text-text">{title}</span>
              ) : (
                <Button
                  variant="link"
                  size="xs"
                  aria-label={t("common.openTitle", { title })}
                  className="max-w-full min-w-0 justify-start"
                  onClick={(event) => {
                    event.stopPropagation();
                    onOpenTitle(titleId);
                  }}
                  onDoubleClick={(event) => {
                    event.stopPropagation();
                  }}
                >
                  <span className="truncate">{title}</span>
                </Button>
              );
            },
          },
        ]),
    ...moreColumns.map((column) => ({
      id: column.id,
      header: column.header,
      size: column.size,
      cell: (shown: FileEntry) => {
        const entry = byPath.get(shown.id);

        return entry === undefined ? null : column.cell(entry);
      },
    })),
  ];

  const entriesOf = (ids: readonly string[]) =>
    ids.flatMap((id) => {
      const entry = byPath.get(id);

      return entry === undefined ? [] : [entry];
    });

  const canChange = at !== null || isSearching;
  const isPending = isSearching ? searched.isPending : asked.isPending;

  return (
    <div className="flex h-[calc(100dvh-5.5rem)] min-h-[32rem] flex-col [&>section]:flex-1">
      <FileManager
        label={t("common.files")}
        trail={trail}
        onNavigate={(id) => {
          open(id === "" ? null : id);
        }}
        entries={entries}
        levels={levels}
        view={view}
        onViewChange={setView}
        loading={isPending}
        error={
          isPending ? undefined : !isSearching && status === 404 ? (
            <ErrorState
              size="section"
              title={t("screens.adminArea.filesPanel.thatFolderIsNotThereAny")}
              detail={t("screens.adminArea.folderView.itMayHaveBeenMovedOrDeleted")}
            />
          ) : !isSearching && status === 403 ? (
            <ErrorState size="section" quiet title={t("error.common.valenceIsNotAllowedToRead")} />
          ) : (isSearching ? searched.isError : asked.isError) ? (
            <ErrorState
              tryAgainLabel={t("common.tryAgain")}
              size="compact"
              title={
                isSearching
                  ? t("common.theSearchCouldNotBeRead")
                  : t("screens.adminArea.filesPanel.theFolderCouldNotBeRead")
              }
              tryingAgain={isSearching ? searched.isFetching : asked.isFetching}
              onTryAgain={() => {
                void (isSearching ? searched.refetch() : asked.refetch());
              }}
            />
          ) : undefined
        }
        empty={
          isSearching || at === null ? (
            <EmptyState
              icon={isSearching ? SearchIcon : HardDriveIcon}
              size="compact"
              className="m-auto"
              title={
                isSearching
                  ? t("screens.adminArea.filesPanel.nothingHereIsCalledThat")
                  : t("common.thereAreNoLibrariesYet")
              }
            />
          ) : undefined
        }
        columns={extraColumns}
        selected={chosen.map((entry) => entry.path)}
        onSelectedChange={(ids) => {
          setChosenPaths(new Set(ids));
        }}
        onOpen={(shown) => {
          const titleId = byPath.get(shown.id)?.titleId;

          if (titleId !== null && titleId !== undefined) {
            onOpenTitle?.(titleId);
          }
        }}
        menuOf={
          canChange
            ? (shown) => {
                const entry = byPath.get(shown.id);

                return entry === undefined ? null : (
                  <GroupedMenuItems groups={menuGroupsOf(entry)} />
                );
              }
            : undefined
        }
        inspect={(picked) => (
          <FileDetails
            kind={library?.kind ?? null}
            where={
              isSearching
                ? null
                : {
                    name:
                      at === null || folder?.path === null || folder?.path === undefined
                        ? t("common.libraries")
                        : library !== null && folder.path === library.path
                          ? library.name
                          : (folder.path.split(/[\\/]/).at(-1) ?? folder.path),
                    path: at === null ? null : (folder?.path ?? null),
                    holds: rows.length,
                  }
            }
            selected={entriesOf(picked.map((one) => one.id))}
            {...(onOpenTitle === undefined ? {} : { onOpenTitle })}
            shownPath={shownPath}
            onClear={() => {
              setChosenPaths(new Set());
            }}
          />
        )}
        {...(search === undefined
          ? {
              search: typed,
              onSearchChange: setTyped,
            }
          : {})}
        places={
          root === null
            ? libraries.map((one) => ({
                id: one.path,
                label: one.name,
                icon: libraryLookOf(one.kind, one.flavour).icon,
              }))
            : undefined
        }
        onMove={
          canChange
            ? (ids, into) => {
                void changeEach(entriesOf(ids), { kind: "move", into }, (name) =>
                  t("screens.adminArea.filesPanel.movedName", { name }),
                ).then((left) => {
                  setChosenPaths(new Set(left.map((entry) => entry.path)));
                });
              }
            : undefined
        }
        onDropFiles={
          isInLibrary
            ? (files, into) => {
                const holding = libraryHolding(into, libraries);

                if (holding === null) {
                  return;
                }

                setUploadInto(into.slice(holding.path.length).replace(/^[\\/]+/, ""));
                setDropped(files);
                setIsUploading(true);
              }
            : undefined
        }
        actions={
          <>
            {orphanCount > 0 || isOnlyOrphans ? (
              <Button
                variant="secondary"
                size="sm"
                pressed={isOnlyOrphans}
                onClick={() => {
                  setIsOnlyOrphans(!isOnlyOrphans);
                }}
              >
                {t("screens.adminArea.filesPanel.count.orphanedFiles", { count: orphanCount })}
              </Button>
            ) : null}
            {isInLibrary ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={FolderPlusFilledIcon}
                  onClick={() => {
                    setIsNamingFolder(true);
                  }}
                >
                  {t("common.newFolder")}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={FileArrowUpFilledIcon}
                  onClick={() => {
                    setUploadInto(inLibrary);
                    setDropped(undefined);
                    setIsUploading(true);
                  }}
                >
                  {t("screens.adminArea.filesPanel.uploadHere")}
                </Button>
              </>
            ) : null}
          </>
        }
        selectionActions={
          canChange
            ? (picked) => (
                <>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={MoveFilledIcon}
                    onClick={() => {
                      setMoving(entriesOf(picked.map((one) => one.id)));
                    }}
                  >
                    {t("common.move")}
                  </Button>
                  {mayDelete ? (
                    <Button
                      variant="secondary-danger"
                      size="sm"
                      icon={BinFilledIcon}
                      onClick={() => {
                        setCondemned(entriesOf(picked.map((one) => one.id)));
                      }}
                    >
                      {t("common.delete")}
                    </Button>
                  ) : null}
                </>
              )
            : undefined
        }
        footer={
          (isSearching ? searched.data?.isTruncated : folder?.isTruncated) === true ? (
            <p className="text-xs text-muted">
              {isSearching
                ? t("screens.adminArea.filesPanel.showingTheNearestMatchesOpenA")
                : t("screens.adminArea.filesPanel.showingTheFirst2000Things")}
            </p>
          ) : undefined
        }
        labels={labelsOf()}
      />

      <LeaveOutDialog
        target={leaving}
        onClose={() => {
          setLeaving(null);
        }}
      />

      <NameEntryDialog
        key={`rename-${renaming?.path ?? "none"}`}
        isOpen={renaming !== null}
        title={
          renaming === null ? t("common.rename") : t("common.renameName", { name: renaming.name })
        }
        initialName={renaming?.name ?? ""}
        confirmLabel={t("common.rename")}
        onClose={() => {
          setRenaming(null);
        }}
        onName={async (name) => {
          if (renaming === null) {
            return null;
          }

          const failure = await change(
            renaming,
            { kind: "rename", name },
            t("screens.adminArea.filesPanel.renamedToName", { name }),
          );

          if (failure === null) {
            setRenaming(null);
          }

          return failure;
        }}
      />

      <NameEntryDialog
        key={`folder-${isNamingFolder.toString()}`}
        isOpen={isNamingFolder}
        title={t("common.newFolder")}
        initialName=""
        confirmLabel={t("common.create")}
        onClose={() => {
          setIsNamingFolder(false);
        }}
        onName={async (name) => {
          if (at === null) {
            return null;
          }

          const failure = await failureOfThrown(() => createFolder(at, name));

          tellOutcome(t("screens.adminArea.filesPanel.madeTheFolderName", { name }), failure);

          if (failure === null) {
            setIsNamingFolder(false);
            await refresh();
          }

          return failure;
        }}
      />

      <MoveEntryDialog
        name={
          moving === null
            ? null
            : moving.length === 1
              ? (moving[0]?.name ?? "")
              : t("common.count.items", { count: moving.length })
        }
        start={at ?? ""}
        onClose={() => {
          setMoving(null);
        }}
        onMove={(into) => {
          if (moving === null) {
            return;
          }

          void changeEach(moving, { kind: "move", into }, (name) =>
            t("screens.adminArea.filesPanel.movedName", { name }),
          ).then((left) => {
            setMoving(left.length === 0 ? null : left);
            setChosenPaths(new Set(left.map((entry) => entry.path)));
          });
        }}
      />

      <AlertDialog
        open={condemned !== null}
        title={
          condemned === null
            ? t("screens.adminArea.filesPanel.deleteThis")
            : t("common.deleteName", {
                name:
                  condemned.length === 1
                    ? (condemned[0]?.name ?? "")
                    : t("common.count.items", { count: condemned.length }),
              })
        }
        detail={
          condemned?.some((entry) => entry.isFolder) === true
            ? t("screens.adminArea.filesPanel.theFolderIsDeletedFromThe")
            : t("screens.adminArea.filesPanel.theFileIsDeletedFromThe")
        }
        confirmLabel={t("common.delete")}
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

          void changeEach(condemned, { kind: "delete" }, (name) =>
            t("common.deletedName", { name }),
          ).then((left) => {
            setIsDeleting(false);
            setCondemned(left.length === 0 ? null : left);
            setChosenPaths(new Set(left.map((entry) => entry.path)));
          });
        }}
      />

      <UploadMediaDialog
        library={isUploading ? library : null}
        folder={uploadInto}
        dropped={dropped}
        onClose={() => {
          setIsUploading(false);
          setDropped(undefined);
        }}
        onUploaded={(uploaded) => {
          onScan(uploaded.id);
          void refresh();
        }}
      />
    </div>
  );
};

FolderView.displayName = "FolderView";

export { FolderView };
