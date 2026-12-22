import {
  Pen as PenFilledIcon,
  RefreshCw as RefreshCwFilledIcon,
  Search as SearchFilledIcon,
} from '@keyline-icons/react/fill';
import { useMemo } from 'react';
import { ActionMenu } from '@ValenceUI/ActionMenu';
import { DataTable } from '@ValenceUI/DataTable';
import { Badge } from '@ValenceUI/Badge';
import { Icon } from '@ValenceUI/Icon';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import { FolderLink } from '@ValenceScreens/components/FolderLink/FolderLink';
import { RowFoldButton } from '@ValenceScreens/components/AdminArea/components/RowFoldButton/RowFoldButton';
import { MediaPoster } from '@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaPoster/MediaPoster';
import type { DataTableColumn } from '@ValenceUI/DataTable.types';
import type { ShelfItem } from '@ValenceScreens/components/AdminArea/components/MediaPanel/ShelfItem.types';
import type { ShelfTableProps } from './ShelfTable.types';
import { say } from '@ValenceI18n/say';

/**
 * A library of albums or books as the media panel lists it: each with its cover, its name and year,
 * marked where it is something a scan could not read rather than something on the shelf, and an
 * audiobook with whether it is matched to a recording, needs a look, or is unmatched,
 * a line about it, where it is on the disk, its size where it has one, when it arrived, and a way to correct what it was
 * matched to. An album opens to show its tracks as a series opens to its episodes, numbered and
 * without their covers. Files a scan could not read are kept together by folder, a folder opening
 * to show each file and why, and any of them can be read again.
 *
 * @param label - What the table lists, read out to anybody who cannot see it.
 * @param items - What is on the shelf.
 * @param toolbar - What sits above the table.
 * @param emptyMessage - What to say when nothing is listed.
 * @param onOpenFolder - Called with a folder to open in Files, where the file manager is offered.
 * @param onReadAgain - Called with the files to read again, from a row that could not be read.
 * @param onOpen - Told when a row is opened, for what it holds to be fetched.
 */
const ShelfTable = ({
  label,
  items,
  toolbar,
  emptyMessage,
  onOpenFolder,
  onReadAgain,
  onOpen,
}: ShelfTableProps) => {
  const columns = useMemo<DataTableColumn<ShelfItem>[]>(
    () => [
      {
        id: 'title',
        meta: { fills: true },
        header: say('common.title'),
        accessorFn: (item) => item.name,
        cell: ({ row }) =>
          row.depth > 0 ? (
            <span className="flex min-w-0 items-center gap-3 ps-9">
              {row.original.number === undefined ? null : (
                <span className="w-10 shrink-0 text-xs tabular-nums text-text-muted">
                  {row.original.number}
                </span>
              )}
              <span className="flex min-w-0 flex-col gap-0.5">
                <span
                  className={
                    row.original.unreadable === undefined
                      ? 'truncate text-sm text-text'
                      : 'truncate text-sm text-text-muted'
                  }
                >
                  {row.original.name}
                </span>
                <span className="text-xs text-text-muted [overflow-wrap:anywhere]">
                  {row.original.detail}
                </span>
              </span>
            </span>
          ) : (
            <span className="flex min-w-0 items-center gap-3">
              {row.getCanExpand() ? (
                <RowFoldButton
                  label={
                    row.original.childrenAre === 'tracks'
                      ? say(
                          row.getIsExpanded()
                            ? 'screens.adminArea.mediaPanel.hideTheTracksOfName'
                            : 'screens.adminArea.mediaPanel.showTheTracksOfName',
                          { name: row.original.name },
                        )
                      : say(
                          row.getIsExpanded()
                            ? 'screens.adminArea.mediaPanel.hideTheFilesInName'
                            : 'screens.adminArea.mediaPanel.showTheFilesInName',
                          { name: row.original.name },
                        )
                  }
                  isOpen={row.getIsExpanded()}
                  onToggle={() => {
                    if (!row.getIsExpanded()) {
                      onOpen?.(row.original);
                    }

                    row.toggleExpanded();
                  }}
                />
              ) : null}
              <MediaPoster src={row.original.cover} isSquare={row.original.isSquare} />

              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex min-w-0 flex-wrap items-center gap-2">
                  <span
                    className={
                      row.original.unreadable === undefined
                        ? 'truncate font-medium text-text'
                        : 'truncate font-medium text-text-muted'
                    }
                  >
                    {row.original.name}
                  </span>

                  {row.original.unreadable === undefined ? null : (
                    <Badge size="sm" tone="danger">
                      {say('screens.adminArea.mediaPanel.couldNotBeRead')}
                    </Badge>
                  )}

                  {row.original.match === undefined ? null : row.original.match === 'matched' ? (
                    <Badge size="sm" tone="success">
                      {say('screens.importWizard.importReportView.matched')}
                    </Badge>
                  ) : row.original.match === 'review' ? (
                    <Badge size="sm" tone="warning">
                      {say('screens.adminArea.quickMatch.needsALook')}
                    </Badge>
                  ) : (
                    <Badge size="sm" tone="quiet">
                      {say('screens.adminArea.mediaPanel.unmatched')}
                    </Badge>
                  )}

                  {row.original.year === null ? null : (
                    <span className="text-sm tabular-nums text-text-muted">
                      {row.original.year}
                    </span>
                  )}
                </span>

                <span
                  className={
                    row.original.unreadable === undefined
                      ? 'truncate text-xs text-text-muted'
                      : 'text-xs text-text-muted [overflow-wrap:anywhere]'
                  }
                >
                  {row.original.detail}
                </span>

                {row.original.place === null || onOpenFolder === undefined ? null : (
                  <FolderLink
                    shown={row.original.place.shown}
                    folder={row.original.place.folder}
                    onOpen={onOpenFolder}
                  />
                )}
              </span>
            </span>
          ),
      },
      {
        id: 'size',
        header: say('common.size'),
        accessorFn: (item) => item.sizeBytes ?? 0,
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums text-text-muted">
            {row.original.sizeBytes === null ? '—' : formatBytes(row.original.sizeBytes)}
          </span>
        ),
      },
      {
        id: 'added',
        meta: { hidesOnPhones: true },
        header: say('common.added'),
        accessorFn: (item) => item.addedAt,
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums text-text-muted">
            {row.original.unreadable === undefined
              ? new Date(row.original.addedAt).toLocaleDateString(undefined, {
                  dateStyle: 'medium',
                })
              : say('screens.adminArea.mediaPanel.failedWhen', {
                  when: new Date(row.original.addedAt).toLocaleDateString(undefined, {
                    dateStyle: 'medium',
                  }),
                })}
          </span>
        ),
      },
      {
        id: 'act',
        header: '',
        enableSorting: false,
        cell: ({ row }) => {
          const correct = row.original.onCorrect;
          const again = row.original.readAgain;
          const items = [
            ...(correct === null
              ? []
              : [
                  {
                    id: 'wrong-match',
                    label: say('common.wrongMatch'),
                    icon: <Icon of={SearchFilledIcon} size={15} />,
                    onChoose: correct,
                  },
                ]),
            ...(row.original.onEditChapters === undefined
              ? []
              : [
                  {
                    id: 'chapter-titles',
                    label: say('screens.adminArea.chapterTitles.chapterTitles'),
                    icon: <Icon of={PenFilledIcon} size={15} />,
                    onChoose: row.original.onEditChapters,
                  },
                ]),
            ...(again === undefined || onReadAgain === undefined
              ? []
              : [
                  {
                    id: 'read-again',
                    label: say('common.readAgain'),
                    icon: <Icon of={RefreshCwFilledIcon} size={15} />,
                    onChoose: () => {
                      onReadAgain(again);
                    },
                  },
                ]),
          ];

          return items.length === 0 ? null : (
            <span className="flex justify-end">
              <ActionMenu
                label={say('common.actionsForName', { name: row.original.name })}
                groups={[{ items }]}
              />
            </span>
          );
        },
      },
    ],
    [onOpenFolder, onReadAgain, onOpen],
  );

  return (
    <DataTable
      label={label}
      columns={columns}
      rows={items}
      getRowId={(item) => item.id}
      getSubRows={(item) => item.children}
      pageSize={25}
      height="fills"
      {...(toolbar === undefined ? {} : { toolbar })}
      emptyMessage={emptyMessage}
    />
  );
};

ShelfTable.displayName = 'ShelfTable';

export { ShelfTable };
