import { tellOutcome } from '@ValenceScreens/admin/tellOutcome';
import { useDeferredValue, useEffect, useRef, useState } from 'react';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Folder as FolderIcon,
  FolderPlus as FolderPlusIcon,
  HardDrive as HardDriveIcon,
} from '@keyline-icons/react/fill';
import { Icon } from '@ValenceLabs/core/components/Icon/Icon';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { ErrorState } from '@ValenceLabs/core/components/ErrorState/ErrorState';
import { FileManager } from '@ValenceLabs/core/components/FileManager/FileManager';
import type {
  FileEntry,
  FileManagerLabels,
} from '@ValenceLabs/core/components/FileManager/FileManager.types';
import { Field } from '@ValenceLabs/core/components/Field/Field';
import { Input } from '@ValenceLabs/core/components/Input/Input';
import { createFolder } from '@ValenceClient/admin/createFolder';
import { adminQueries } from '@ValenceClient/query/adminQueries';
import { RequestFailed } from '@ValenceClient/query/RequestFailed';
import { pathSegments } from '@ValenceScreens/components/AdminArea/components/FolderBrowser/pathSegments';
import type { FolderBrowserProps } from './FolderBrowser.types';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';

/**
 * A folder as the file manager draws it.
 *
 * @param path - Where it is.
 * @param name - What it is called.
 * @returns The entry.
 */
const folderEntry = (path: string, name: string): FileEntry => ({ id: path, name, kind: 'folder' });

/**
 * What the folder picker calls each of its parts, in the words of whoever is reading.
 *
 * @returns Its labels.
 */
const folderLabelsOf = (): Partial<FileManagerLabels> => ({
  back: say('common.back'),
  forward: say('screens.adminArea.fileManager.goForward'),
  search: say('screens.adminArea.folderBrowser.findAFolder'),
  searchHint: say('screens.adminArea.folderBrowser.findAFolderInHereOr'),
  views: say('screens.adminArea.fileManager.viewAs'),
  list: say('screens.adminArea.fileManager.asList'),
  grid: say('screens.adminArea.fileManager.asGrid'),
  columns: say('screens.adminArea.fileManager.asColumns'),
  name: say('common.name'),
  size: say('common.size'),
  changed: say('screens.adminArea.filesPanel.changed'),
  loading: say('screens.adminArea.folderBrowser.readingTheFolders'),
  actionsFor: (name) => say('common.actionsForName', { name }),
  selected: (count) => sayCount('common.count.selected', count),
});

/**
 * Walks the folders on the machine running Valence, so whoever adds a library can point at where it
 * lives instead of typing a path they have to remember exactly.
 *
 * Opens on the folder already typed, where there is one and it exists, and on the places worth
 * starting from otherwise — the top of the disk, the home folder, and wherever drives are usually
 * mounted. Only folders are shown, as a list or as columns walking down from the top, since a
 * library is a folder. The trail along the top steps back to any folder on the way down. The folder
 * picked, or the one being looked at where none is, is named at the foot beside the button that
 * uses it.
 *
 * A folder can be found by name, a few levels below the one being looked at, so a library several
 * folders down need not be walked to; typing a whole path instead goes straight there.
 *
 * A new folder can be made in the one being looked at, which is then opened, so a library can be
 * given somewhere to live without leaving the page for a terminal. Where the disk will not allow
 * it, the server's own words are shown, since they say what to change.
 *
 * @param start - The path already typed, which it opens on where it can.
 * @param onChoose - Told the folder chosen.
 * @param onCancel - Told to close without choosing.
 * @param onBrowse - Told each folder opened, for a field that follows along.
 * @param chooseLabel - What the button that uses the folder says.
 */
const FolderBrowser = ({
  start,
  onChoose,
  onCancel,
  onBrowse,
  chooseLabel = say('screens.adminArea.folderBrowser.useThisFolder'),
}: FolderBrowserProps) => {
  const first = start.trim() === '' ? null : start.trim();
  const [at, setAt] = useState<string | null>(first);

  const asked = useQuery(adminQueries.folders(at));
  const cache = useQueryClient();
  const [isNaming, setIsNaming] = useState(false);
  const [newName, setNewName] = useState('');
  const [isMaking, setIsMaking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const words = useDeferredValue(typed.trim());
  const isPath = words.startsWith('/');
  const isSearching = words.length >= 2 && !isPath;
  const searched = useQuery({ ...adminQueries.folderSearch(words, at), enabled: isSearching });

  const status = asked.error instanceof RequestFailed ? asked.error.status : null;
  const isGone = status === 404 || status === 400;

  useEffect(() => {
    if (isGone && at !== null && at === first) {
      setAt(null);
    }
  }, [isGone, at, first]);

  const listing = asked.data ?? null;
  const folders = listing?.folders ?? [];
  const chosen = listing?.path ?? null;

  const [picked, setPicked] = useState<string | null>(null);
  const useIt = picked ?? chosen;
  const told = useRef<string | null>(null);

  useEffect(() => {
    if (useIt !== null && useIt !== told.current) {
      told.current = useIt;
      onBrowse?.(useIt);
    }
  }, [useIt, onBrowse]);

  const stopNaming = () => {
    setIsNaming(false);
    setNewName('');
    setProblem(null);
  };

  const open = (path: string | null) => {
    stopNaming();
    setTyped('');
    setPicked(null);
    setAt(path);
  };

  const make = async () => {
    if (chosen === null) {
      return;
    }

    setIsMaking(true);
    setProblem(null);

    try {
      const made = await createFolder(chosen, newName);

      await cache.invalidateQueries({ queryKey: adminQueries.folders(chosen).queryKey });
      tellOutcome(say('screens.adminArea.folderBrowser.madeTheFolderNewName', { newName }), null);
      stopNaming();
      setPicked(null);
      setAt(made.path);
    } catch (error) {
      const said =
        error instanceof Error
          ? error.message
          : say('screens.adminArea.folderBrowser.theFolderCouldNotBeMade');

      setProblem(said);
      tellOutcome('', said);
    } finally {
      setIsMaking(false);
    }
  };

  const trail = [
    { value: '', label: say('common.places'), icon: HardDriveIcon },
    ...(at === null
      ? []
      : pathSegments(at).map((segment) => ({ value: segment.path, label: segment.label }))),
  ];
  const above = useQueries({
    queries: trail
      .slice(0, -1)
      .map((crumb) => adminQueries.folders(crumb.value === '' ? null : crumb.value)),
  });
  const levels = trail.slice(0, -1).map((crumb, index) => ({
    id: crumb.value,
    loading: above[index]?.isPending === true,
    entries: (above[index]?.data?.folders ?? []).map((folder) =>
      folderEntry(folder.path, folder.name),
    ),
  }));
  const entries = isPath
    ? [folderEntry(words, say('screens.adminArea.folderBrowser.goToWords', { words }))]
    : isSearching
      ? (searched.data?.folders ?? []).map((folder) => ({
          ...folderEntry(folder.path, folder.name),
          note: <span className="truncate text-xs text-muted">{folder.path}</span>,
        }))
      : folders.map((folder) => folderEntry(folder.path, folder.name));
  const read = isSearching ? searched : asked;

  return (
    <div className="flex flex-col gap-3">
      {isNaming ? (
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Field
              label={say('screens.adminArea.folderBrowser.folderName')}
              {...(problem === null ? {} : { error: problem })}
            >
              <Input
                value={newName}
                onValueChange={setNewName}
                placeholder={say('screens.adminArea.folderBrowser.anime')}
                size="sm"
              />
            </Field>
          </div>

          <Button
            variant="primary"
            size="sm"
            loading={isMaking}
            disabled={newName.trim() === ''}
            onClick={() => {
              void make();
            }}
          >
            {say('common.create')}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            aria-label={say('screens.adminArea.folderBrowser.cancelTheNewFolder')}
            onClick={stopNaming}
          >
            {say('common.cancel')}
          </Button>
        </div>
      ) : null}

      <FileManager
        label={say('screens.adminArea.folderBrowser.folders')}
        trail={trail}
        onNavigate={(id) => {
          open(id === '' ? null : id);
        }}
        entries={entries}
        levels={levels}
        views={['list', 'columns']}
        defaultView="columns"
        multiple={false}
        hasInspector={false}
        height="auto"
        className="h-[20rem]"
        loading={!isPath && read.isPending}
        selected={picked === null ? [] : [picked]}
        onSelectedChange={(ids) => {
          setPicked(ids[0] ?? null);
        }}
        search={typed}
        onSearchChange={setTyped}
        error={
          isPath || read.isPending ? undefined : !isSearching && status === 403 ? (
            <p className="text-sm text-muted">{say('error.common.valenceIsNotAllowedToRead')}</p>
          ) : !isSearching && isGone ? (
            <p className="text-sm text-muted">
              {say('screens.adminArea.folderBrowser.thatFolderIsNotThere')}
            </p>
          ) : read.isError ? (
            <ErrorState
              tryAgainLabel={say('common.tryAgain')}
              size="compact"
              title={say('screens.adminArea.folderBrowser.theFoldersCouldNotBeRead')}
              tryingAgain={read.isFetching}
              onTryAgain={() => {
                void read.refetch();
              }}
            />
          ) : undefined
        }
        empty={
          <EmptyState
            icon={FolderIcon}
            size="compact"
            className="m-auto"
            title={
              isSearching
                ? say('screens.adminArea.folderBrowser.noFolderHereIsCalledThat')
                : say('screens.adminArea.folderBrowser.noFoldersInHere')
            }
          />
        }
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={FolderPlusIcon}
            label={say('common.newFolder')}
            disabled={chosen === null}
            pressed={isNaming || undefined}
            onClick={() => {
              if (isNaming) {
                stopNaming();
              } else {
                setIsNaming(true);
              }
            }}
          />
        }
        footer={
          <>
            {isSearching && searched.data?.isTruncated === true ? (
              <span className="text-xs text-muted">
                {say('screens.adminArea.folderBrowser.showingTheNearestLengthGoInto', {
                  length: searched.data.folders.length.toString(),
                })}
              </span>
            ) : !isSearching && listing?.isTruncated === true ? (
              <span className="text-xs text-muted">
                {sayCount('screens.adminArea.folderBrowser.showingTheFirstFolders', folders.length)}
              </span>
            ) : useIt === null ? (
              <span className="min-w-0 text-sm text-muted">
                {say('screens.adminArea.folderBrowser.openAFolderToUseIt')}
              </span>
            ) : (
              <span className="flex min-w-0 flex-1 items-center gap-2 text-sm text-text">
                <Icon of={FolderIcon} size={15} tone="muted" />
                <span className="truncate" title={useIt}>
                  {useIt}
                </span>
              </span>
            )}

            <span className="ms-auto flex shrink-0 gap-2">
              <Button variant="ghost" size="sm" onClick={onCancel}>
                {say('common.cancel')}
              </Button>

              <Button
                variant="primary"
                size="sm"
                disabled={useIt === null}
                onClick={() => {
                  if (useIt !== null) {
                    onChoose(useIt);
                  }
                }}
              >
                {chooseLabel}
              </Button>
            </span>
          </>
        }
        labels={folderLabelsOf()}
      />
    </div>
  );
};

FolderBrowser.displayName = 'FolderBrowser';

export { FolderBrowser };
