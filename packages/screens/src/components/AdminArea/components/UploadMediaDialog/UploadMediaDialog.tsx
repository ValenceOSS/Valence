import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  FileArrowUp as FileArrowUpIcon,
  Folder as FolderIcon,
  Info as InfoIcon,
} from '@keyline-icons/react/fill';
import { cn } from '@ValenceLabs/core/functions/cn';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Dialog } from '@ValenceLabs/core/components/Dialog/Dialog';
import { DialogContent } from '@ValenceLabs/core/components/DialogContent/DialogContent';
import { DialogFooter } from '@ValenceLabs/core/components/DialogFooter/DialogFooter';
import { DialogHeader } from '@ValenceLabs/core/components/DialogHeader/DialogHeader';
import { DialogSubtitle } from '@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle';
import { DialogTitle } from '@ValenceLabs/core/components/DialogTitle/DialogTitle';
import { FileInput } from '@ValenceLabs/core/components/FileInput/FileInput';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { Spinner } from '@ValenceLabs/core/components/Spinner/Spinner';
import { Tooltip } from '@ValenceLabs/core/components/Tooltip/Tooltip';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { uploadMedia } from '@ValenceClient/library/uploadMedia';
import { sendWithProgress } from '@ValenceScreens/admin/sendWithProgress';
import { giveUpUpload } from '@ValenceClient/library/giveUpUpload';
import { keyOfUpload, readUnfinishedUploads } from '@ValenceClient/library/unfinishedUploads';
import { formatBytes } from '@ValenceCore/functions/formatBytes';
import { describeTimeToGo } from '@ValenceCore/functions/describeTimeToGo';
import { uploadExtensionsFor } from '@ValenceContracts/functions/uploadExtensionsFor';
import {
  getSnapshot as getScanSnapshot,
  subscribe as subscribeToScans,
} from '@ValenceScreens/components/AdminArea/scanCoordinator';
import { readingOf } from '@ValenceScreens/components/AdminArea/readingOf';
import { queueUploads } from './queueUploads';
import { speedOfUpload } from './speedOfUpload';
import type { UploadSample } from './speedOfUpload';
import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import type { QueuedUpload, UploadMediaDialogProps, UploadStatus } from './UploadMediaDialog.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

const MOST_SKIPPED_NAMED = 12;

const FIGURE_SPACE = '\u2007';

const STATUS_WORDS: Record<UploadStatus, { label: string; tone: BadgeTone }> = {
  waiting: { label: say('common.waiting'), tone: 'quiet' },
  uploading: { label: say('screens.adminArea.uploadMediaDialog.uploading'), tone: 'working' },
  done: { label: say('screens.adminArea.uploadMediaDialog.uploaded'), tone: 'success' },
  failed: { label: say('common.failed'), tone: 'error' },
};

/**
 * Sends media from this device into a library: drop some files or a whole folder on it, or press it
 * to choose files, and they are uploaded one after another to where the library keeps its media,
 * keeping the folders they were in.
 *
 * Only what the library would read is queued, and what was left out is said, so nothing is uploaded
 * to a place no scan would look. Each file shows how it got on, with the server's own words where it
 * would not take one — a disk that is read-only, a file already there — and when the whole run is
 * finished the library is told to scan, so what arrived turns up without a second gesture. A large
 * file says how much of it has arrived as it goes, and the run can be stopped part of the way, which
 * throws away whatever of the file being sent had arrived.
 *
 * A large upload that stops for any other reason — the page closed, the connection gave out — is
 * remembered on this device, listed here the next time, and carries on from where it stopped when
 * the same file is chosen again; one that is not wanted any more can be forgotten.
 *
 * @param library - The library to upload into, or nothing while the dialog is shut.
 * @param folder - The folder inside the library to put them in, with `/` between folders, where
 *   it is not the library's own.
 * @param onClose - Called when it is dismissed.
 * @param onUploaded - Called with the library once something has been uploaded into it.
 * @param dropped - Files dragged onto a folder to upload, queued as the dialog opens with them.
 */
const UploadMediaDialog = ({
  library,
  folder = '',
  onClose,
  onUploaded,
  dropped,
}: UploadMediaDialogProps) => {
  const into = folder.replace(/^\/+|\/+$/g, '');

  const [items, setItems] = useState<QueuedUpload[]>([]);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [hasFinished, setHasFinished] = useState(false);
  const [arrived, setArrived] = useState<Record<string, number>>({});
  const stopping = useRef<AbortController | null>(null);
  const samples = useRef<UploadSample[]>([]);
  const speedShownAt = useRef(0);
  const [speed, setSpeed] = useState<number | null>(null);
  const rows = useRef(new Map<string, HTMLLIElement>());
  const [scan, setScan] = useState<'none' | 'asked' | 'running' | 'done'>('none');
  const { progress: scans } = useSyncExternalStore(subscribeToScans, getScanSnapshot);
  const isScanning = library !== null && readingOf(scans, library.id) !== undefined;

  if (scan === 'asked' && isScanning) {
    setScan('running');
  } else if (scan === 'running' && !isScanning) {
    setScan('done');
  }
  const [unfinishedSeen, setUnfinishedSeen] = useState(0);
  const unfinished = useMemo(
    () => (library === null || unfinishedSeen < 0 ? [] : readUnfinishedUploads(library.id)),
    [library, unfinishedSeen],
  );
  const targetOf = (path: string) => (into === '' ? path : `${into}/${path}`);

  const reset = () => {
    setItems([]);
    setSkipped([]);
    setHasFinished(false);
    setArrived({});
    setSpeed(null);
    setScan('none');
  };

  const close = () => {
    stopping.current?.abort();
    reset();
    onClose();
  };

  const add = (files: File[]) => {
    if (library === null) {
      return;
    }

    const found = queueUploads(library.kind, files, items.length);

    setItems((current) => [...current, ...found.queued]);
    setSkipped((current) => [...current, ...found.skipped]);
    setHasFinished(false);
    setScan('none');
  };

  const [took, setTook] = useState(dropped);

  if (took !== dropped) {
    setTook(dropped);

    if (dropped !== undefined && dropped.length > 0) {
      add([...dropped]);
    }
  }

  const change = (id: string, status: UploadStatus, message: string | null = null) => {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, status, message } : item)),
    );
  };

  const send = async () => {
    if (library === null) {
      return;
    }

    const stop = new AbortController();

    stopping.current = stop;

    const isStopped = () => stop.signal.aborted;

    setIsUploading(true);
    samples.current = [];
    speedShownAt.current = 0;
    setSpeed(null);

    let uploaded = 0;
    let sentBefore = items
      .filter((one) => one.status === 'done')
      .reduce((sum, one) => sum + one.file.size, 0);

    const note = (bytes: number) => {
      const now = Date.now();

      samples.current = [
        ...samples.current.filter((sample) => now - sample.at <= 10_000),
        { at: now, bytes },
      ];

      if (now - speedShownAt.current >= 1000) {
        speedShownAt.current = now;
        setSpeed(speedOfUpload(samples.current));
      }
    };

    for (const item of items.filter((one) => one.status !== 'done')) {
      if (isStopped()) {
        break;
      }

      change(item.id, 'uploading');

      try {
        await uploadMedia(library.id, targetOf(item.path), item.file, {
          signal: stop.signal,
          send: sendWithProgress,
          onProgress: (fraction) => {
            setArrived((current) => ({ ...current, [item.id]: fraction }));
            note(sentBefore + fraction * item.file.size);
          },
        });
        change(item.id, 'done');
        uploaded += 1;
        sentBefore += item.file.size;
      } catch (error) {
        const canCarryOn = readUnfinishedUploads(library.id).some(
          (one) => one.key === keyOfUpload(library.id, targetOf(item.path), item.file),
        );
        const said =
          error instanceof Error
            ? error.message
            : say('screens.adminArea.uploadMediaDialog.theFileCouldNotBeUploaded');

        if (isStopped()) {
          change(item.id, 'waiting');
        } else {
          change(
            item.id,
            'failed',
            canCarryOn
              ? say('screens.adminArea.uploadMediaDialog.saidPressUploadToCarryOn', { said })
              : said,
          );
        }
      }
    }

    stopping.current = null;
    setUnfinishedSeen((seen) => seen + 1);
    setIsUploading(false);
    setHasFinished(true);

    const failed = isStopped() ? 0 : items.filter((one) => one.status !== 'done').length - uploaded;

    tellOutcome(
      sayCount('screens.adminArea.uploadMediaDialog.uploadedCountFilesToName', uploaded, {
        name: library.name,
      }),
      uploaded === 0 || failed > 0
        ? sayCount('screens.adminArea.uploadMediaDialog.countFilesCouldNotBeUploaded', failed)
        : null,
    );

    if (uploaded > 0) {
      setScan('asked');
      onUploaded(library);
    }
  };

  const accepted = library === null ? [] : uploadExtensionsFor(library.kind);
  const done = items.filter((item) => item.status === 'done').length;
  const isNothingToSend = items.every((item) => item.status === 'done');
  const sizeOf = (list: readonly QueuedUpload[]) =>
    list.reduce((sum, item) => sum + item.file.size, 0);
  const current = items.find((item) => item.status === 'uploading') ?? null;
  const partOfCurrent = current === null ? 0 : (arrived[current.id] ?? 0) * current.file.size;
  const totalBytes = sizeOf(items);
  const sentBytes = sizeOf(items.filter((item) => item.status === 'done')) + partOfCurrent;
  const leftBytes =
    sizeOf(items.filter((item) => item.status === 'waiting' || item.status === 'uploading')) -
    partOfCurrent;
  const hasStarted = isUploading || hasFinished || done > 0;
  const currentId = current?.id ?? null;

  const acceptList = accepted.map((extension) => `.${extension}`).join(',');
  const shownExtensions = accepted.map((extension) => `.${extension}`).join(' ');
  const groups = items.reduce<{ folder: string; items: QueuedUpload[] }[]>((found, item) => {
    const folder = item.path.split('/').slice(0, -1).join('/');
    const last = found.at(-1);

    if (last?.folder === folder) {
      last.items.push(item);
    } else {
      found.push({ folder, items: [item] });
    }

    return found;
  }, []);
  const folderPicker = (className: string) => (
    <FileInput
      aria-label={say('screens.adminArea.uploadMediaDialog.chooseAFolderToUpload')}
      variant="secondary"
      size="sm"
      disabled={isUploading}
      folder
      icon={FolderIcon}
      value={[]}
      onFilesChange={add}
      className={className}
    >
      {say('screens.adminArea.uploadMediaDialog.chooseAFolder')}
    </FileInput>
  );
  const skippedNote =
    skipped.length === 0 ? null : (
      <Tooltip
        label={say('screens.adminArea.uploadMediaDialog.skippedFiles')}
        detail={[
          ...skipped.slice(0, MOST_SKIPPED_NAMED),
          ...(skipped.length > MOST_SKIPPED_NAMED
            ? [
                sayCount(
                  'screens.adminArea.uploadMediaDialog.andCountMoreFiles',
                  skipped.length - MOST_SKIPPED_NAMED,
                ),
              ]
            : []),
        ].join('\n')}
        side="top"
      >
        <span
          tabIndex={0}
          className="flex w-fit cursor-default items-center gap-2 rounded-sm text-xs text-muted outline-none focus-visible:focus-ring"
        >
          <Icon of={InfoIcon} size={14} />
          {skipped.length === 1
            ? say('screens.adminArea.uploadMediaDialog.n1FileWasLeftOutBecause')
            : sayCount('screens.adminArea.uploadMediaDialog.filesLeftOut', skipped.length)}
        </span>
      </Tooltip>
    );

  useEffect(() => {
    if (currentId !== null) {
      rows.current.get(currentId)?.scrollIntoView({ block: 'nearest' });
    }
  }, [currentId]);

  return (
    <Dialog
      label={say('common.uploadMedia')}
      open={library !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
    >
      <DialogHeader compact>
        <DialogTitle>
          {into !== ''
            ? say('screens.adminArea.uploadMediaDialog.uploadToName', {
                name: into.split('/').at(-1) ?? into,
              })
            : library === null
              ? say('screens.adminArea.uploadMediaDialog.uploadToALibrary')
              : say('screens.adminArea.uploadMediaDialog.uploadToName', { name: library.name })}
        </DialogTitle>
        {into === '' ? null : (
          <DialogSubtitle>
            {library === null
              ? say('screens.adminArea.uploadMediaDialog.inTheLibraryAtPath', { path: into })
              : say('screens.adminArea.uploadMediaDialog.inNameAtPath', {
                  name: library.name,
                  path: into,
                })}
          </DialogSubtitle>
        )}
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-4">
          {items.length === 0 ? (
            <>
              <FileInput
                look="drop"
                aria-label={say('screens.adminArea.uploadMediaDialog.chooseFilesToUpload')}
                multiple
                disabled={isUploading}
                accept={acceptList}
                icon={FileArrowUpIcon}
                value={[]}
                onFilesChange={add}
                onReject={add}
              >
                <span className="flex flex-col items-center gap-1">
                  <span className="text-base font-medium text-text">
                    {say('screens.adminArea.uploadMediaDialog.dropFilesOrFoldersHere')}
                  </span>

                  <span>{say('screens.adminArea.uploadMediaDialog.orPressToChooseFiles')}</span>

                  <span className="mt-1 max-w-full text-xs text-muted">
                    {library === null
                      ? say('screens.adminArea.uploadMediaDialog.thisLibraryTakesExtensions', {
                          extensions: shownExtensions,
                        })
                      : say('screens.adminArea.uploadMediaDialog.nameTakesExtensions', {
                          name: library.name,
                          extensions: shownExtensions,
                        })}
                  </span>
                </span>
              </FileInput>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted">
                  {say('screens.adminArea.uploadMediaDialog.foldersKeepTheFoldersTheyWere')}
                </span>

                {folderPicker('shrink-0')}
              </div>
            </>
          ) : (
            <div className="flex items-stretch gap-2">
              <FileInput
                look="drop"
                aria-label={say('screens.adminArea.uploadMediaDialog.chooseFilesToUpload')}
                multiple
                disabled={isUploading}
                accept={acceptList}
                icon={FileArrowUpIcon}
                value={[]}
                onFilesChange={add}
                onReject={add}
                className="min-w-0 flex-1"
              >
                <span className="font-medium text-text">
                  {say('screens.adminArea.uploadMediaDialog.dropFilesOrFoldersHere')}
                </span>{' '}
                {say('screens.adminArea.uploadMediaDialog.orPressToChooseFiles')}
              </FileInput>

              {folderPicker('shrink-0 self-center')}
            </div>
          )}

          {unfinished.length === 0 || isUploading ? null : (
            <section
              aria-label={say('screens.adminArea.uploadMediaDialog.unfinishedUploads')}
              className="flex flex-col gap-1.5"
            >
              <p className="text-xs text-muted">
                {unfinished.length === 1
                  ? say('screens.adminArea.uploadMediaDialog.oneUploadWasLeftUnfinishedChoose')
                  : sayCount(
                      'screens.adminArea.uploadMediaDialog.uploadsLeftUnfinished',
                      unfinished.length,
                    )}
              </p>

              <ul className="flex flex-col gap-1">
                {unfinished.map((upload) => (
                  <li
                    key={upload.key}
                    className="flex items-center justify-between gap-3 rounded-md px-2 py-1 text-sm"
                  >
                    <span className="min-w-0 truncate text-text">{upload.path}</span>

                    <span className="flex shrink-0 items-center gap-2">
                      <span className="tabular-nums text-xs text-muted">
                        {formatBytes(upload.bytes)}
                      </span>

                      <Button
                        variant="ghost"
                        size="xs"
                        aria-label={say('screens.adminArea.uploadMediaDialog.forgetPath', {
                          path: upload.path,
                        })}
                        onClick={() => {
                          void giveUpUpload(upload).then(() => {
                            setUnfinishedSeen((seen) => seen + 1);
                          });
                        }}
                      >
                        {say('common.forget')}
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {items.length === 0 ? (
            skippedNote
          ) : (
            <section className="flex flex-col overflow-hidden rounded-xl border border-line">
              <div className="flex flex-col gap-2 border-b border-line bg-wash px-4 py-3">
                {hasStarted ? (
                  <>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium text-text">
                        {current === null
                          ? sayCount(
                              'screens.adminArea.uploadMediaDialog.uploadedDoneOfCount',
                              items.length,
                              { done: done.toString() },
                            )
                          : items.length === 1
                            ? say('screens.adminArea.uploadMediaDialog.uploading')
                            : say('screens.adminArea.uploadMediaDialog.uploadingFileAtOfCount', {
                                at: (items.indexOf(current) + 1).toString(),
                                count: items.length.toString(),
                              })}
                      </span>

                      <span className="shrink-0 tabular-nums text-xs text-muted">
                        {say('common.doneOfTotal', {
                          done: formatBytes(sentBytes, 2),
                          total: formatBytes(totalBytes, 2),
                        })}
                      </span>
                    </div>

                    <Progress
                      label={say('screens.adminArea.uploadMediaDialog.uploaded')}
                      value={sentBytes}
                      max={Math.max(totalBytes, 1)}
                      full
                    />

                    {isUploading ? (
                      <span className="h-4 tabular-nums text-xs text-muted">
                        {speed === null || speed <= 0
                          ? null
                          : say('screens.adminArea.uploadMediaDialog.speedAndTimeLeft', {
                              speed: formatBytes(speed),
                              timeLeft: describeTimeToGo(leftBytes / speed),
                            })}
                      </span>
                    ) : null}
                  </>
                ) : (
                  <span className="text-sm font-medium text-text">
                    {sayCount(
                      'screens.adminArea.uploadMediaDialog.countFilesOfSize',
                      items.length,
                      {
                        size: formatBytes(totalBytes),
                      },
                    )}
                  </span>
                )}
              </div>

              <ul
                aria-label={say('screens.adminArea.uploadMediaDialog.filesToUpload')}
                className="valence-rail flex max-h-80 flex-col overflow-y-auto p-2"
              >
                {groups.map((group) => (
                  <li key={group.folder} className="flex flex-col">
                    {group.folder === '' ? null : (
                      <span className="truncate px-2 pb-1 pt-2 text-xs font-medium text-muted">
                        {group.folder.split('/').join(' / ')}
                      </span>
                    )}

                    <ul className="flex flex-col">
                      {group.items.map((item) => (
                        <li
                          key={item.id}
                          ref={(row) => {
                            if (row === null) {
                              rows.current.delete(item.id);
                            } else {
                              rows.current.set(item.id, row);
                            }
                          }}
                          className={cn(
                            'flex flex-col gap-1 rounded-md px-2 py-1.5 text-sm',
                            item.status === 'uploading' ? 'bg-wash' : '',
                          )}
                        >
                          <span className="flex items-center justify-between gap-3">
                            <span title={item.path} className="min-w-0 truncate text-text">
                              {item.path.split('/').at(-1) ?? item.path}
                            </span>

                            <span className="flex shrink-0 items-center gap-2">
                              <span className="tabular-nums text-xs text-muted">
                                {formatBytes(item.file.size)}
                              </span>

                              <Badge
                                size="sm"
                                tone={STATUS_WORDS[item.status].tone}
                                className="tabular-nums"
                              >
                                {item.status === 'uploading'
                                  ? say('screens.adminArea.uploadMediaDialog.uploadingPercent', {
                                      percent: Math.min(
                                        99,
                                        Math.floor((arrived[item.id] ?? 0) * 100),
                                      )
                                        .toString()
                                        .padStart(2, FIGURE_SPACE),
                                    })
                                  : STATUS_WORDS[item.status].label}
                              </Badge>
                            </span>
                          </span>

                          {item.status === 'uploading' && items.length > 1 ? (
                            <Progress
                              label={say('screens.adminArea.uploadMediaDialog.uploading')}
                              value={(arrived[item.id] ?? 0) * 100}
                              full
                              thin
                            />
                          ) : null}

                          {item.message === null ? null : (
                            <span role="alert" className="text-xs text-error">
                              {item.message}
                            </span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>

              {skipped.length === 0 ? null : (
                <div className="border-t border-line px-4 py-2.5">{skippedNote}</div>
              )}
            </section>
          )}

          {scan === 'none' || library === null ? null : (
            <p role="status" className="flex items-center gap-2 text-sm text-muted">
              <span aria-hidden className="flex">
                <Spinner
                  size="sm"
                  status={scan === 'done' ? 'done' : 'running'}
                  label={say('common.working')}
                />
              </span>
              {scan === 'done'
                ? sayCount(
                    'screens.adminArea.uploadMediaDialog.countFilesUploadedAndScannedIntoName',
                    done,
                    { name: library.name },
                  )
                : sayCount(
                    'screens.adminArea.uploadMediaDialog.countFilesUploadedTheLibraryIsBeingScanned',
                    done,
                  )}
            </p>
          )}
        </div>
      </DialogContent>

      <DialogFooter
        dismiss={
          isUploading
            ? {
                label: say('common.stop'),
                onChoose: () => {
                  stopping.current?.abort();
                },
              }
            : { label: hasFinished ? say('common.close') : say('common.cancel'), onChoose: close }
        }
        confirm={{
          label: say('common.upload'),
          onChoose: () => {
            void send();
          },
          loading: isUploading,
          disabled: isNothingToSend,
        }}
      />
    </Dialog>
  );
};

UploadMediaDialog.displayName = 'UploadMediaDialog';

export { UploadMediaDialog };
