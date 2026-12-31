import { useQueries, useQuery } from "@tanstack/react-query";
import { Link as LinkIcon } from "@keyline-icons/react/fill";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { ListFact } from "@ValenceLabs/core/components/ListFact/ListFact";
import { ListNote } from "@ValenceLabs/core/components/ListNote/ListNote";
import { OriginBadge } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/OriginBadge/OriginBadge";
import { FILE_STATUS_LOOKS } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/FILE_STATUS_LOOKS";
import { reasonOfEntry } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/reasonOfEntry";
import { ListHeading } from "@ValenceLabs/core/components/ListHeading/ListHeading";
import { Tooltip } from "@ValenceLabs/core/components/Tooltip/Tooltip";
import { BookFacts } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FileDetails/components/BookFacts/BookFacts";
import { FileStreams } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FileDetails/components/FileStreams/FileStreams";
import { TrackFacts } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FileDetails/components/TrackFacts/TrackFacts";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { formatBytes } from "@ValenceCore/functions/formatBytes";
import type { FolderMeasure } from "@ValenceContracts/schemas/LibraryFiles";
import type { FileDetailsProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FileDetails/FileDetails.types";
import { t } from "@ValenceI18n/t";

/**
 * How much something takes on the disk, as far as it is known: a folder still being added up says
 * so, and one too large to count at once says it holds at least that much.
 *
 * @param measure - What a folder holds, or nothing while it is being added up.
 * @returns The size to show.
 */
const sizeOf = (measure: FolderMeasure | undefined): string =>
  measure === undefined
    ? t("screens.adminArea.fileDetails.addingUp")
    : measure.isPartial
      ? t("screens.adminArea.fileDetails.atLeastSize", { size: formatBytes(measure.sizeBytes) })
      : formatBytes(measure.sizeBytes);

/**
 * The side of the file manager that says what is chosen in it: the folder open where nothing is,
 * with how much it takes on the disk and how many files and folders it holds all the way down; one
 * file or folder with everything known of it; or how many are chosen and how much they take
 * together.
 *
 * @param kind - The kind of library what is chosen is in, which decides what is said of a file:
 *   its picture and sound in a library of video, the song in one of music, the book in one of books.
 * @param where - The folder open, what it is called and how many things are in it, or nothing.
 * @param selected - What is chosen.
 * @param shownPath - Writes a path as it is shown, from inside its library.
 * @param onClear - Chooses nothing.
 * @param onOpenTitle - Opens the title what is chosen belongs to, by its id in Media.
 */
const FileDetails = ({
  kind,
  where,
  selected,
  shownPath,
  onClear,
  onOpenTitle,
}: FileDetailsProps) => {
  const only = selected.length === 1 ? (selected[0] ?? null) : null;
  const reason = only === null ? null : reasonOfEntry(only);
  const measuredPath =
    only === null
      ? selected.length === 0
        ? (where?.path ?? null)
        : null
      : only.isFolder
        ? only.path
        : null;
  const measured = useQuery(adminQueries.folderMeasure(measuredPath));
  const folders = selected.length > 1 ? selected.filter((entry) => entry.isFolder) : [];
  const folderMeasures = useQueries({
    queries: folders.map((entry) => adminQueries.folderMeasure(entry.path)),
  });
  const together = folderMeasures.some((one) => one.data === undefined)
    ? undefined
    : {
        sizeBytes:
          selected.reduce((sum, entry) => sum + (entry.sizeBytes ?? 0), 0) +
          folderMeasures.reduce((sum, one) => sum + (one.data?.sizeBytes ?? 0), 0),
        files:
          selected.filter((entry) => !entry.isFolder).length +
          folderMeasures.reduce((sum, one) => sum + (one.data?.files ?? 0), 0),
        folders:
          folders.length + folderMeasures.reduce((sum, one) => sum + (one.data?.folders ?? 0), 0),
        isPartial: folderMeasures.some((one) => one.data?.isPartial === true),
      };

  const details = (
    <div className="flex flex-col gap-4 p-4">
      {only !== null ? (
        <>
          <p
            title={shownPath(only.path)}
            className="-mt-1 line-clamp-2 text-center text-xs break-words text-muted"
          >
            {shownPath(only.path).split("/").slice(0, -1).join(" / ")}
          </p>

          <section className="flex flex-col">
            <ListHeading>
              {only.isFolder
                ? t("screens.observabilityPage.jobHistory.folder")
                : t("desktop.main.theApplicationMenu.file")}
            </ListHeading>
            <ListFact label={t("common.size")}>
              {only.isFolder
                ? sizeOf(measured.data)
                : only.sizeBytes === null
                  ? "—"
                  : formatBytes(only.sizeBytes)}
            </ListFact>
            {only.isFolder && measured.data !== undefined ? (
              <ListFact label={t("common.holds")}>
                {t("common.count.files", { count: measured.data.files })} ·{" "}
                {t("screens.adminArea.fileDetails.count.folders", { count: measured.data.folders })}
              </ListFact>
            ) : null}
            <ListFact label={t("screens.adminArea.filesPanel.changed")}>
              {only.modifiedAt === null
                ? "—"
                : new Date(only.modifiedAt).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
            </ListFact>
            {only.status === null || only.status === undefined ? null : (
              <ListFact label={t("common.status")}>
                <Badge size="sm" tone={FILE_STATUS_LOOKS[only.status].tone}>
                  {FILE_STATUS_LOOKS[only.status].label}
                </Badge>
              </ListFact>
            )}
            {only.origin === null || only.origin === undefined ? null : (
              <ListFact label={t("screens.adminArea.folderView.from")}>
                <OriginBadge origin={{ ...only.origin, link: null }} />
              </ListFact>
            )}
            {only.origin?.link === "linked" ? (
              <ListFact label={t("screens.adminArea.fileDetails.hardLink")}>
                <Tooltip label={t("screens.adminArea.fileDetails.sharesItsSpaceWithAnotherCopy")}>
                  <span
                    tabIndex={0}
                    className="inline-flex rounded-full outline-none focus-visible:focus-ring"
                  >
                    <Badge size="sm" tone="quiet" icon={LinkIcon}>
                      {t("common.linkState.linked")}
                    </Badge>
                  </span>
                </Tooltip>
              </ListFact>
            ) : null}
            {only.title === null || only.title === undefined ? null : (
              <ListFact label={t("common.title")}>
                {only.titleId === null ||
                only.titleId === undefined ||
                onOpenTitle === undefined ? (
                  <span title={only.title} className="block truncate">
                    {only.title}
                  </span>
                ) : (
                  <Button
                    variant="link"
                    size="xs"
                    aria-label={t("common.openTitle", { title: only.title })}
                    className="max-w-full min-w-0 justify-end"
                    onClick={() => {
                      if (only.titleId !== null && only.titleId !== undefined) {
                        onOpenTitle(only.titleId);
                      }
                    }}
                  >
                    <span className="block min-w-0 truncate">{only.title}</span>
                  </Button>
                )}
              </ListFact>
            )}
            {only.belongsTo === null || only.belongsTo === undefined ? null : (
              <ListFact label={t("screens.adminArea.folderView.belongsWith")}>
                <span className="break-all">{only.belongsTo}</span>
              </ListFact>
            )}
          </section>

          {only.bookId === null || only.bookId === undefined ? null : (
            <BookFacts bookId={only.bookId} fileName={only.isFolder ? "" : only.name} />
          )}
          {only.isFolder || only.mediaId === null ? null : kind === "music" ? (
            <TrackFacts mediaId={only.mediaId} />
          ) : kind === "books" || kind === "audiobooks" ? null : (
            <FileStreams mediaId={only.mediaId} />
          )}

          {reason === null ? null : (
            <ListNote>
              <span className="font-medium text-text">
                {t("screens.adminArea.folderView.whyItIsNotInTheLibrary")}
              </span>{" "}
              {reason}
            </ListNote>
          )}
        </>
      ) : selected.length > 1 ? (
        <>
          <Button variant="link" size="xs" className="self-center text-xs" onClick={onClear}>
            {t("screens.adminArea.downloadsPanel.untickThem")}
          </Button>

          <div className="flex flex-col">
            <ListFact label={t("screens.adminArea.fileDetails.together")}>
              {sizeOf(together)}
            </ListFact>
            {together === undefined ? null : (
              <ListFact label={t("common.holds")}>
                {t("common.count.files", { count: together.files })} ·{" "}
                {t("screens.adminArea.fileDetails.count.folders", { count: together.folders })}
              </ListFact>
            )}
          </div>
        </>
      ) : where === null ? null : (
        <>
          <p className="-mt-1 text-center text-xs text-muted">
            {t("common.count.items", { count: where.holds })}
          </p>

          {where.path === null ? null : (
            <div className="flex flex-col">
              <ListFact label={t("common.size")}>{sizeOf(measured.data)}</ListFact>
              {measured.data === undefined ? null : (
                <ListFact label={t("common.holds")}>
                  {t("common.count.files", { count: measured.data.files })} ·{" "}
                  {t("screens.adminArea.fileDetails.count.folders", {
                    count: measured.data.folders,
                  })}
                </ListFact>
              )}
            </div>
          )}

          <p className="text-xs text-muted">
            {t("screens.adminArea.fileDetails.chooseSomethingToSeeIt")}
          </p>
        </>
      )}
    </div>
  );

  return details;
};

FileDetails.displayName = "FileDetails";

export { FileDetails };
