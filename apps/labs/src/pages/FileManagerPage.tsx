import { useMemo, useState } from 'react';
import {
  Bin,
  FolderPlus,
  HardDrive,
  Move,
  PenLine,
  FileArrowUp,
  Film,
  MusicNote,
  Folder,
} from '@keyline-icons/react/fill';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { FileManager } from '@ValenceLabs/core/components/FileManager/FileManager';
import type {
  FileEntry,
  FileLevel,
} from '@ValenceLabs/core/components/FileManager/FileManager.types';
import type { Crumb } from '@ValenceLabs/core/components/Breadcrumbs/Breadcrumbs.types';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 28);

const file = (
  path: string,
  kind: FileEntry['kind'],
  gigabytes: number,
  daysAgo: number,
): FileEntry => ({
  id: path,
  name: path.slice(path.lastIndexOf('/') + 1),
  kind,
  sizeBytes: gigabytes * 1e9,
  size: gigabytes >= 1 ? `${gigabytes.toFixed(1)} GB` : `${Math.round(gigabytes * 1000)} MB`,
  changedAt: NOW - daysAgo * DAY,
  changed: new Date(NOW - daysAgo * DAY).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }),
});

const folder = (path: string, daysAgo: number): FileEntry => ({
  ...file(path, 'folder', 0, daysAgo),
  size: undefined,
  sizeBytes: undefined,
});

const TREE: Readonly<Record<string, readonly FileEntry[]>> = {
  '/media': [folder('/media/Films', 2), folder('/media/Shows', 1), folder('/media/Music', 30)],
  '/media/Films': [
    folder('/media/Films/Arrival (2016)', 40),
    folder('/media/Films/Heat (1995)', 120),
    folder('/media/Films/Spirited Away (2001)', 9),
  ],
  '/media/Films/Arrival (2016)': [
    file('/media/Films/Arrival (2016)/Arrival (2016) - 2160p.mkv', 'video', 58.2, 40),
    file('/media/Films/Arrival (2016)/Arrival (2016).en.srt', 'subtitle', 0.09, 40),
    file('/media/Films/Arrival (2016)/poster.jpg', 'image', 0.4, 40),
    folder('/media/Films/Arrival (2016)/Extras', 40),
  ],
  '/media/Films/Arrival (2016)/Extras': [
    file('/media/Films/Arrival (2016)/Extras/Xenolinguistics.mkv', 'video', 1.2, 40),
  ],
  '/media/Films/Heat (1995)': [
    file('/media/Films/Heat (1995)/Heat (1995) - 1080p.mkv', 'video', 14.8, 120),
    file('/media/Films/Heat (1995)/Heat (1995).en.forced.srt', 'subtitle', 0.01, 120),
  ],
  '/media/Films/Spirited Away (2001)': [
    file('/media/Films/Spirited Away (2001)/Spirited Away (2001).mkv', 'video', 9.4, 9),
    file('/media/Films/Spirited Away (2001)/Spirited Away (2001).ja.srt', 'subtitle', 0.08, 9),
  ],
  '/media/Shows': [folder('/media/Shows/Severance', 1), folder('/media/Shows/Bluey', 6)],
  '/media/Shows/Severance': [
    folder('/media/Shows/Severance/Season 01', 300),
    folder('/media/Shows/Severance/Season 02', 1),
  ],
  '/media/Shows/Severance/Season 01': Array.from({ length: 9 }, (_, i) =>
    file(
      `/media/Shows/Severance/Season 01/Severance - S01E0${String(i + 1)}.mkv`,
      'video',
      2.1 + i * 0.13,
      300 - i * 7,
    ),
  ),
  '/media/Shows/Severance/Season 02': [],
  '/media/Shows/Bluey': [folder('/media/Shows/Bluey/Season 01', 6)],
  '/media/Shows/Bluey/Season 01': [],
  '/media/Music': [
    folder('/media/Music/Bonobo - Migration', 30),
    file('/media/Music/cover-art.zip', 'archive', 0.2, 31),
  ],
  '/media/Music/Bonobo - Migration': [
    file('/media/Music/Bonobo - Migration/01 Migration.flac', 'audio', 0.06, 30),
    file('/media/Music/Bonobo - Migration/02 Break Apart.flac', 'audio', 0.05, 30),
    file('/media/Music/Bonobo - Migration/folder.jpg', 'image', 0.002, 30),
  ],
};

const PLACES = [
  { id: '/media/Films', label: 'Films', icon: Film },
  { id: '/media/Shows', label: 'Shows' },
  { id: '/media/Music', label: 'Music', icon: MusicNote },
];

const trailOf = (at: string): Crumb[] => {
  const parts = at.split('/').filter(Boolean);
  return parts.map((part, index) => ({
    value: `/${parts.slice(0, index + 1).join('/')}`,
    label: index === 0 ? 'Media' : part,
    icon: index === 0 ? HardDrive : undefined,
  }));
};

const levelsOf = (
  trail: readonly Crumb[],
  tree: Readonly<Record<string, readonly FileEntry[]>> = TREE,
): FileLevel[] =>
  trail.slice(0, -1).map((crumb) => ({ id: crumb.value, entries: tree[crumb.value] ?? [] }));

type Tree = Readonly<Record<string, readonly FileEntry[]>>;

const moveIn = (tree: Tree, ids: readonly string[], into: string): Tree => {
  const next: Record<string, FileEntry[]> = {};
  const parentOf = (path: string) => path.slice(0, path.lastIndexOf('/'));
  for (const [key, entries] of Object.entries(tree)) {
    const leaving = ids.find((id) => key === id || key.startsWith(`${id}/`));
    const moved =
      leaving === undefined
        ? key
        : `${into}/${leaving.slice(leaving.lastIndexOf('/') + 1)}${key.slice(leaving.length)}`;
    next[moved] = entries
      .filter((entry) => !ids.includes(entry.id) || parentOf(entry.id) === into)
      .map((entry) => (leaving === undefined ? entry : { ...entry, id: `${moved}/${entry.name}` }));
  }
  for (const id of ids) {
    const entry = tree[parentOf(id)]?.find((one) => one.id === id);
    if (entry !== undefined && parentOf(id) !== into)
      next[into] = [...(next[into] ?? []), { ...entry, id: `${into}/${entry.name}` }];
  }
  return next;
};

const BrowserSection = () => {
  const [tree, setTree] = useState<Tree>(TREE);
  const [at, setAt] = useState('/media/Films/Arrival (2016)');
  const [search, setSearch] = useState('');
  const trail = useMemo(() => trailOf(at), [at]);
  const words = search.trim().toLowerCase();
  const entries = (tree[at] ?? []).filter((entry) => entry.name.toLowerCase().includes(words));

  return (
    <Section
      title="A file browser"
      note="Media's folders as a desktop file manager: a list sorted by its headings, tiles, or columns walking down from the top. Back and forward remember where you were, the trail climbs back up, places sit down the side and the panel on the right tells what is selected. Click to pick, ⌘ or Ctrl to add, Shift to extend, drag across empty space to pick a box of them, arrows to move, double-click or Enter to open; a tap opens on a touch screen. Drag entries onto a folder to move them there, or drop files from the desktop to upload them. With nothing selected, the panel tells about the open folder."
    >
      <Demo title="Browsing a library" wide flush>
        <div className="h-[34rem] w-full">
          <FileManager
            label="Media folders"
            trail={trail}
            onNavigate={setAt}
            entries={entries}
            levels={levelsOf(trail, tree)}
            places={PLACES}
            onMove={(ids, into) => {
              setTree(moveIn(tree, ids, into));
            }}
            onDropFiles={(files, into) => {
              setTree({
                ...tree,
                [into]: [
                  ...(tree[into] ?? []),
                  ...files.map((dropped) => ({
                    ...file(`${into}/${dropped.name}`, 'file', dropped.size / 1e9, 0),
                  })),
                ],
              });
            }}
            search={search}
            onSearchChange={setSearch}
            columns={[
              {
                id: 'status',
                header: 'Status',
                size: 112,
                cell: (entry) =>
                  entry.kind === 'video' ? (
                    <Badge size="sm" colour="mint">
                      Matched
                    </Badge>
                  ) : null,
              },
            ]}
            actions={
              <>
                <Button variant="secondary" size="sm" icon={FolderPlus}>
                  New folder
                </Button>
                <Button variant="secondary" size="sm" icon={FileArrowUp}>
                  Upload
                </Button>
              </>
            }
            menuOf={() => (
              <>
                <DropdownItem icon={PenLine}>Rename</DropdownItem>
                <DropdownItem icon={Move}>Move</DropdownItem>
                <DropdownItem icon={Bin} tone="error">
                  Delete
                </DropdownItem>
              </>
            )}
            selectionActions={() => (
              <>
                <Button variant="ghost" size="sm" icon={Move}>
                  Move
                </Button>
                <Button variant="secondary-danger" size="sm" icon={Bin}>
                  Delete
                </Button>
              </>
            )}
          />
        </div>
      </Demo>
    </Section>
  );
};

const PickerSection = () => {
  const [at, setAt] = useState('/media');
  const [picked, setPicked] = useState<string | null>(null);
  const trail = useMemo(() => trailOf(at), [at]);
  const chosen = picked ?? at;

  return (
    <Section
      title="A folder picker"
      note="The same manager choosing a folder for a library: only folders, one at a time, in the list or columns, with no places down the side and no details panel. Picking a folder offers it; opening one offers where you are. The footer says what will be used."
    >
      <Demo title="Choosing a library's folder" wide flush>
        <div className="h-[26rem] w-full">
          <FileManager
            label="Choose a folder"
            trail={trail}
            onNavigate={(next) => {
              setAt(next);
              setPicked(null);
            }}
            entries={(TREE[at] ?? []).filter((entry) => entry.kind === 'folder')}
            levels={levelsOf(trail)}
            views={['list', 'columns']}
            defaultView="columns"
            multiple={false}
            hasInspector={false}
            selected={picked === null ? [] : [picked]}
            onSelectedChange={(ids) => {
              setPicked(ids[0] ?? null);
            }}
            actions={<Button variant="ghost" size="sm" icon={FolderPlus} label="New folder" />}
            footer={
              <>
                <span className="flex min-w-0 items-center gap-2 text-sm text-muted">
                  <Folder className="v-ic size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{chosen}</span>
                </span>
                <span className="ms-auto flex gap-1.5">
                  <Button variant="ghost" size="sm">
                    Cancel
                  </Button>
                  <Button variant="primary" size="sm">
                    Use this folder
                  </Button>
                </span>
              </>
            }
          />
        </div>
      </Demo>
    </Section>
  );
};

/** The lab's page for the file manager, as a library browser and as a folder picker. */
const FileManagerPage = () => (
  <>
    <BrowserSection />
    <PickerSection />
  </>
);

FileManagerPage.displayName = 'FileManagerPage';

export { FileManagerPage };
