import { useMatchesMedia } from '@ValenceUI/useMatchesMedia';
import { useQueries, useQuery } from '@tanstack/react-query';
import {
  File as FileIcon,
  Folder as FolderIcon,
  FolderOpen as FolderOpenFilledIcon,
  Link as LinkIcon,
} from '@keyline-icons/react/fill';
import { Badge } from '@ValenceUI/Badge';
import { Button } from '@ValenceUI/Button';
import { Icon } from '@ValenceUI/Icon';
import { InfoRow } from '@ValenceUI/InfoRow';
import { InfoNote } from '@ValenceUI/InfoNote';
import { OriginBadge } from '@ValenceScreens/components/AdminArea/components/MediaPanel/components/OriginBadge/OriginBadge';
import { FILE_STATUS_LOOKS } from '@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/FILE_STATUS_LOOKS';
import { reasonOfEntry } from '@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/reasonOfEntry';
import { ResizablePanel } from '@ValenceUI/ResizablePanel';
import { InfoHeading } from '@ValenceUI/InfoHeading';
import { Tooltip } from '@ValenceUI/Tooltip';
import { BookFacts } from './components/BookFacts/BookFacts';
import { FileStreams } from './components/FileStreams/FileStreams';
import { TrackFacts } from './components/TrackFacts/TrackFacts';
import { fileDetailsWidth } from '@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/fileDetailsWidth';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import type { FolderMeasure } from '@ValenceContracts/schemas/LibraryFiles';
import type { FileDetailsProps } from './FileDetails.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const WIDE_FROM = '(min-width: 64rem)';

/**
 * How much something takes on the disk, as far as it is known: a folder still being added up says
 * so, and one too large to count at once says it holds at least that much.
 *
 * @param measure - What a folder holds, or nothing while it is being added up.
 * @returns The size to show.
 */
const sizeOf = (measure: FolderMeasure | undefined): string =>
  measure === undefined
    ? say('screens.adminArea.fileDetails.addingUp')
    : measure.isPartial
      ? say('screens.adminArea.fileDetails.atLeastSize', { size: formatBytes(measure.sizeBytes) })
      : formatBytes(measure.sizeBytes);

/**
 * The side of the file manager that says what is chosen in it: the folder open where nothing is,
 * with how much it takes on the disk and how many files and folders it holds all the way down; one
 * file or folder with everything known of it; or how many are chosen and how much they take
 * together. It is as tall as the list beside it and scrolls within that, rather than stretching the
 * list to fit everything known of a file.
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
  const isWide = useMatchesMedia(WIDE_FROM);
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
    <aside
      aria-label={say('common.details')}
      className="flex h-full flex-col gap-4 overflow-y-auto p-4"
    >
      {only !== null ? (
        <>
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-hover)]">
              <Icon of={only.isFolder ? FolderIcon : FileIcon} size={20} tone="muted" />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <h3 className="break-words text-sm font-medium text-text">{only.name}</h3>
              <p
                title={shownPath(only.path)}
                className="line-clamp-2 break-words text-xs text-text-muted"
              >
                {shownPath(only.path).split('/').slice(0, -1).join(' / ')}
              </p>
            </div>
          </div>

          <section className="flex flex-col">
            <InfoHeading>
              {only.isFolder
                ? say('screens.observabilityPage.jobHistory.folder')
                : say('desktop.main.theApplicationMenu.file')}
            </InfoHeading>
            <InfoRow label={say('common.size')}>
              {only.isFolder
                ? sizeOf(measured.data)
                : only.sizeBytes === null
                  ? '—'
                  : formatBytes(only.sizeBytes)}
            </InfoRow>
            {only.isFolder && measured.data !== undefined ? (
              <InfoRow label={say('common.holds')}>
                {sayCount('common.count.files', measured.data.files)} ·{' '}
                {sayCount('screens.adminArea.fileDetails.count.folders', measured.data.folders)}
              </InfoRow>
            ) : null}
            <InfoRow label={say('screens.adminArea.filesPanel.changed')}>
              {only.modifiedAt === null
                ? '—'
                : new Date(only.modifiedAt).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
            </InfoRow>
            {only.status === null || only.status === undefined ? null : (
              <InfoRow label={say('common.status')}>
                <Badge size="sm" tone={FILE_STATUS_LOOKS[only.status].tone}>
                  {FILE_STATUS_LOOKS[only.status].label}
                </Badge>
              </InfoRow>
            )}
            {only.origin === null || only.origin === undefined ? null : (
              <InfoRow label={say('screens.adminArea.folderView.from')}>
                <OriginBadge origin={{ ...only.origin, link: null }} />
              </InfoRow>
            )}
            {only.origin?.link === 'linked' ? (
              <InfoRow label={say('screens.adminArea.fileDetails.hardLink')}>
                <Tooltip label={say('screens.adminArea.fileDetails.sharesItsSpaceWithAnotherCopy')}>
                  <span
                    tabIndex={0}
                    className="inline-flex rounded-full outline-none focus-visible:focus-ring"
                  >
                    <Badge size="sm" tone="quiet" icon={LinkIcon}>
                      {say('common.linkState.linked')}
                    </Badge>
                  </span>
                </Tooltip>
              </InfoRow>
            ) : null}
            {only.title === null || only.title === undefined ? null : (
              <InfoRow label={say('common.title')}>
                {only.titleId === null ||
                only.titleId === undefined ||
                onOpenTitle === undefined ? (
                  <span title={only.title} className="block truncate">
                    {only.title}
                  </span>
                ) : (
                  <Button
                    variant="link"
                    size="none"
                    label={say('common.openTitle', { title: only.title })}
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
              </InfoRow>
            )}
            {only.belongsTo === null || only.belongsTo === undefined ? null : (
              <InfoRow label={say('screens.adminArea.folderView.belongsWith')}>
                <span className="break-all">{only.belongsTo}</span>
              </InfoRow>
            )}
          </section>

          {only.bookId === null || only.bookId === undefined ? null : (
            <BookFacts bookId={only.bookId} fileName={only.isFolder ? '' : only.name} />
          )}
          {only.isFolder || only.mediaId === null ? null : kind === 'music' ? (
            <TrackFacts mediaId={only.mediaId} />
          ) : kind === 'books' || kind === 'audiobooks' ? null : (
            <FileStreams mediaId={only.mediaId} />
          )}

          {reason === null ? null : (
            <InfoNote>
              <span className="font-medium text-text">
                {say('screens.adminArea.folderView.whyItIsNotInTheLibrary')}
              </span>{' '}
              {reason}
            </InfoNote>
          )}
        </>
      ) : selected.length > 1 ? (
        <>
          <div className="flex flex-col gap-0.5">
            <h3 className="text-sm font-medium text-text">
              {sayCount('screens.adminArea.fileDetails.count.selected', selected.length)}
            </h3>
            <Button variant="link" size="none" className="self-start text-xs" onClick={onClear}>
              {say('screens.adminArea.downloadsPanel.untickThem')}
            </Button>
          </div>

          <div className="flex flex-col">
            <InfoRow label={say('screens.adminArea.fileDetails.together')}>
              {sizeOf(together)}
            </InfoRow>
            {together === undefined ? null : (
              <InfoRow label={say('common.holds')}>
                {sayCount('common.count.files', together.files)} ·{' '}
                {sayCount('screens.adminArea.fileDetails.count.folders', together.folders)}
              </InfoRow>
            )}
          </div>
        </>
      ) : where === null ? null : (
        <>
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-hover)]">
              <Icon of={FolderOpenFilledIcon} size={20} tone="muted" />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <h3 className="break-words text-sm font-medium text-text">{where.name}</h3>
              <p className="text-xs text-text-muted">
                {sayCount('common.count.items', where.holds)}
              </p>
            </div>
          </div>

          {where.path === null ? null : (
            <div className="flex flex-col">
              <InfoRow label={say('common.size')}>{sizeOf(measured.data)}</InfoRow>
              {measured.data === undefined ? null : (
                <InfoRow label={say('common.holds')}>
                  {sayCount('common.count.files', measured.data.files)} ·{' '}
                  {sayCount('screens.adminArea.fileDetails.count.folders', measured.data.folders)}
                </InfoRow>
              )}
            </div>
          )}

          <p className="text-xs text-text-muted">
            {say('screens.adminArea.fileDetails.chooseSomethingToSeeIt')}
          </p>
        </>
      )}
    </aside>
  );

  if (!isWide) {
    return selected.length === 0 ? null : (
      <div className="max-h-[50vh] border-t border-[var(--surface-line)]">{details}</div>
    );
  }

  return (
    <ResizablePanel
      label={say('screens.adminArea.fileDetails.resizeTheDetails')}
      defaultWidth={fileDetailsWidth.read()}
      minWidth={fileDetailsWidth.narrowest}
      maxWidth={fileDetailsWidth.widest}
      onWidthChange={fileDetailsWidth.save}
      canFold
      className="border-s border-[var(--surface-line)]"
    >
      <div className="relative h-full">
        <div className="absolute inset-0">{details}</div>
      </div>
    </ResizablePanel>
  );
};

FileDetails.displayName = 'FileDetails';

export { FileDetails };
