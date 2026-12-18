import { Bin, Download, FolderOpen, ListPlus, SearchX, SquarePen } from '@keyline-icons/react';
import { useEffect, useRef, useState } from 'react';
import { Demo } from '@ValenceLabsSite/lab/Demo';
import { Section } from '@ValenceLabsSite/lab/Section';
import { Avatar } from '@ValenceLabs/core/components/Avatar/Avatar';
import { Badge } from '@ValenceLabs/core/components/Badge/Badge';
import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { DataTable } from '@ValenceLabs/core/components/DataTable/DataTable';
import type { DataTableColumn } from '@ValenceLabs/core/components/DataTable/DataTable.types';
import { rowActionsColumn } from '@ValenceLabs/core/components/DataTable/rowActionsColumn';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { EmptyState } from '@ValenceLabs/core/components/EmptyState/EmptyState';
import { Progress } from '@ValenceLabs/core/components/Progress/Progress';
import { Separator } from '@ValenceLabs/core/components/Separator/Separator';

type Film = {
  id: string;
  title: string;
  year: number;
  kind: string;
  quality: string;
  size: number;
  added: string;
  by: string;
  watched: number;
};

const TITLES = [
  'Dune: Part Two',
  'Arrival',
  'Blade Runner 2049',
  'The Prestige',
  'Sicario',
  'Prisoners',
  'Enemy',
  'Incendies',
  'Interstellar',
  'Memento',
  'Heat',
  'Collateral',
  'Alien',
  'Aliens',
  'Annihilation',
  'Ex Machina',
  'Her',
  'Drive',
  'Gravity',
  'Moon',
  'Contact',
  'Solaris',
  'Stalker',
  'Children of Men',
  'Roma',
  'Zodiac',
  'Se7en',
  'Fargo',
  'No Country for Old Men',
  'Parasite',
  'Oldboy',
  'Mother',
  'Burning',
  'Decision to Leave',
  'The Handmaiden',
  'Past Lives',
  'Aftersun',
  'Tár',
  'Whiplash',
  'La La Land',
  'First Man',
  'The Batman',
  'Tenet',
  'Inception',
  'Dunkirk',
  'Oppenheimer',
  'Mad Max: Fury Road',
  'Akira',
  'Paprika',
  'Perfect Blue',
  'Spirited Away',
  'Princess Mononoke',
];
const KINDS = ['Film', 'Film', 'Film', 'Documentary', 'Short'];
const QUALITIES = ['4K', '1080p', '4K', '720p', '1080p'];
const PEOPLE = ['Maya Okafor', 'Theo Lindqvist', 'Ana Ruiz', 'Jun Park'];
const TONES: Record<string, BadgeTone> = { '4K': 'accent', '1080p': 'info', '720p': 'quiet' };

const FILMS: Film[] = TITLES.map((title, at) => ({
  id: `f${at}`,
  title,
  year: 1979 + ((at * 7) % 45),
  kind: KINDS[at % KINDS.length] ?? 'Film',
  quality: QUALITIES[(at * 3) % QUALITIES.length] ?? '1080p',
  size: Math.round((4 + ((at * 37) % 60)) * 10) / 10,
  added: `2026-${String(1 + (at % 12)).padStart(2, '0')}-${String(1 + ((at * 5) % 28)).padStart(2, '0')}`,
  by: PEOPLE[at % PEOPLE.length] ?? 'Maya Okafor',
  watched: (at * 23) % 101,
}));

const filmActions = (film: Film) => (
  <>
    <DropdownItem icon={SquarePen}>Edit {film.title}</DropdownItem>
    <DropdownItem icon={ListPlus}>Add to playlist</DropdownItem>
    <DropdownItem icon={FolderOpen}>Show in folder</DropdownItem>
    <Separator inset="menu" />
    <DropdownItem icon={Bin} tone="error">
      Remove
    </DropdownItem>
  </>
);

const FILM_COLUMNS: DataTableColumn<Film>[] = [
  {
    accessorKey: 'title',
    header: 'Title',
    size: 240,
    meta: { fills: true },
    cell: ({ row }) => <span className="dt-title">{row.original.title}</span>,
  },
  { accessorKey: 'year', header: 'Year', enableHiding: true, size: 90, meta: { end: true } },
  {
    accessorKey: 'kind',
    header: 'Type',
    enableHiding: true,
    size: 140,
    meta: {
      filterOptions: [
        { id: 'Film', label: 'Films' },
        { id: 'Documentary', label: 'Documentaries' },
        { id: 'Short', label: 'Shorts' },
      ],
    },
  },
  {
    accessorKey: 'quality',
    header: 'Quality',
    enableHiding: true,
    size: 130,
    meta: {
      filterOptions: [
        { id: '4K', label: '4K' },
        { id: '1080p', label: '1080p' },
        { id: '720p', label: '720p' },
      ],
    },
    cell: ({ row }) => (
      <Badge tone={TONES[row.original.quality] ?? 'quiet'} soft icon={null}>
        {row.original.quality}
      </Badge>
    ),
  },
  {
    accessorKey: 'watched',
    header: 'Watched',
    enableHiding: true,
    size: 160,
    cell: ({ row }) => (
      <Progress
        label={`${row.original.title} watched`}
        value={row.original.watched}
        thin
        tone={row.original.watched === 100 ? 'success' : 'primary'}
      />
    ),
  },
  {
    accessorKey: 'size',
    header: 'Size',
    enableHiding: true,
    size: 100,
    meta: { end: true },
    cell: ({ row }) => `${row.original.size} GB`,
  },
  {
    accessorKey: 'by',
    header: 'Added by',
    enableHiding: true,
    size: 170,
    meta: { hidesOnPhones: true },
    cell: ({ row }) => (
      <span className="dt-person">
        <Avatar name={row.original.by} size="xs" tooltip={false} />
        {row.original.by}
      </span>
    ),
  },
  { accessorKey: 'added', header: 'Added', enableHiding: true, size: 120, meta: { end: true } },
  rowActionsColumn<Film>((film) => film.title, filmActions),
];

type Request = {
  id: string;
  title: string;
  who: string;
  when: string;
  state: 'Waiting' | 'Downloading' | 'Ready' | 'Declined';
};

const REQUEST_TONES: Record<Request['state'], BadgeTone> = {
  Waiting: 'pending',
  Downloading: 'info',
  Ready: 'success',
  Declined: 'error',
};

const REQUESTS: Request[] = [
  { id: 'r1', title: 'Past Lives', who: 'Maya Okafor', when: '2 min ago', state: 'Waiting' },
  { id: 'r2', title: 'Aftersun', who: 'Jun Park', when: '18 min ago', state: 'Downloading' },
  { id: 'r3', title: 'Perfect Days', who: 'Ana Ruiz', when: '1 h ago', state: 'Ready' },
  {
    id: 'r4',
    title: 'The Zone of Interest',
    who: 'Theo Lindqvist',
    when: 'Yesterday',
    state: 'Declined',
  },
  { id: 'r5', title: 'Anatomy of a Fall', who: 'Maya Okafor', when: 'Yesterday', state: 'Ready' },
];

const REQUEST_COLUMNS: DataTableColumn<Request>[] = [
  {
    accessorKey: 'title',
    header: 'Film',
    size: 220,
    meta: { fills: true },
    cell: ({ row }) => <span className="dt-title">{row.original.title}</span>,
  },
  {
    accessorKey: 'who',
    header: 'Asked by',
    size: 180,
    cell: ({ row }) => (
      <span className="dt-person">
        <Avatar name={row.original.who} size="xs" tooltip={false} />
        {row.original.who}
      </span>
    ),
  },
  { accessorKey: 'when', header: 'When', size: 120 },
  {
    accessorKey: 'state',
    header: 'State',
    size: 140,
    cell: ({ row }) => (
      <Badge tone={REQUEST_TONES[row.original.state]} soft>
        {row.original.state}
      </Badge>
    ),
  },
  rowActionsColumn<Request>(
    (request) => request.title,
    () => (
      <>
        <DropdownItem icon={Download}>Approve</DropdownItem>
        <DropdownItem icon={Bin} tone="error">
          Decline
        </DropdownItem>
      </>
    ),
  ),
];

type Show = {
  id: string;
  title: string;
  detail: string;
  episodes: number;
  size: number;
  children?: Show[] | undefined;
};

const SHOWS: Show[] = [
  { name: 'Severance', seasons: [9, 10] },
  { name: 'The Bear', seasons: [8, 10, 10] },
  { name: 'Shōgun', seasons: [10] },
  { name: 'Slow Horses', seasons: [6, 6, 6, 6] },
  { name: 'Andor', seasons: [12, 12] },
].map((show, at) => ({
  id: `s${at}`,
  title: show.name,
  detail: `${show.seasons.length} season${show.seasons.length === 1 ? '' : 's'}`,
  episodes: show.seasons.reduce((sum, count) => sum + count, 0),
  size: show.seasons.reduce((sum, count) => sum + count, 0) * 2.4,
  children: show.seasons.map((count, season) => ({
    id: `s${at}-${season}`,
    title: `Season ${season + 1}`,
    detail: `${count} episodes`,
    episodes: count,
    size: count * 2.4,
  })),
}));

const SHOW_COLUMNS: DataTableColumn<Show>[] = [
  { accessorKey: 'title', header: 'Show', size: 220, meta: { fills: true } },
  { accessorKey: 'detail', header: 'Seasons', size: 140 },
  { accessorKey: 'episodes', header: 'Episodes', size: 110, meta: { end: true } },
  {
    accessorKey: 'size',
    header: 'Size',
    size: 110,
    meta: { end: true },
    cell: ({ row }) => `${row.original.size.toFixed(1)} GB`,
  },
];

type Queued = { id: string; title: string; state: string };

const QUEUE_COLUMNS: DataTableColumn<Queued>[] = [
  { accessorKey: 'title', header: 'Up next', size: 260, meta: { fills: true } },
  {
    accessorKey: 'state',
    header: 'State',
    size: 140,
    cell: ({ row }) => (
      <Badge tone={row.original.state === 'Ready' ? 'success' : 'pending'} soft>
        {row.original.state}
      </Badge>
    ),
  },
];

type Line = { id: string; at: string; level: string; message: string };

const LEVELS: Record<string, BadgeTone> = { info: 'info', warn: 'warning', error: 'error' };
const MESSAGES = [
  'scan: matched file',
  'transcode: segment written',
  'http: GET /api/items 200',
  'thumbnail: made',
  'scan: no match for file',
  'auth: token refreshed',
  'transcode: falling back to software',
  'http: GET /api/stream 206',
];
const makeLines = (from: number, count: number): Line[] =>
  Array.from({ length: count }, (_, at) => {
    const n = from + at;
    const level = n % 17 === 0 ? 'error' : n % 7 === 0 ? 'warn' : 'info';
    return {
      id: `l${n}`,
      at: `21:${String(Math.floor(n / 60) % 60).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}.${String((n * 37) % 1000).padStart(3, '0')}`,
      level,
      message: `${MESSAGES[n % MESSAGES.length] ?? ''} #${n + 1}`,
    };
  });
const LOG_TOTAL = 5000;

const LINE_COLUMNS: DataTableColumn<Line>[] = [
  {
    accessorKey: 'at',
    header: 'Time',
    size: 130,
    cell: ({ row }) => <span className="dt-mono">{row.original.at}</span>,
  },
  {
    accessorKey: 'level',
    header: 'Level',
    size: 100,
    cell: ({ row }) => (
      <Badge tone={LEVELS[row.original.level] ?? 'quiet'} soft icon={null} size="sm">
        {row.original.level}
      </Badge>
    ),
  },
  {
    accessorKey: 'message',
    header: 'Message',
    size: 360,
    meta: { fills: true },
    cell: ({ row }) => <span className="dt-mono">{row.original.message}</span>,
  },
];

const Library = () => {
  const [chosen, setChosen] = useState<string | null>(null);
  return (
    <div className="dt-stack">
      <DataTable
        label="Films"
        columns={FILM_COLUMNS}
        rows={FILMS}
        getRowId={(film) => film.id}
        getRowName={(film) => film.title}
        search
        searchLabel="Search films"
        columnsMenu
        resizable
        selectable
        selectionActions={(films) => (
          <>
            <Button variant="secondary" size="sm" icon={Download}>
              Download {films.length}
            </Button>
            <Button variant="secondary" size="sm" icon={ListPlus}>
              Add to playlist
            </Button>
            <Button variant="error" size="sm" icon={Bin}>
              Remove
            </Button>
          </>
        )}
        pinned={{ start: ['title'], end: ['actions'] }}
        pageSize={10}
        onChooseRow={(film) => setChosen(film.title)}
        empty={
          <EmptyState
            icon={SearchX}
            title="No films match"
            detail="Try fewer words, or clear the filters."
            size="compact"
          />
        }
        toolbar={
          <Button variant="primary" size="sm" icon={Download}>
            Import
          </Button>
        }
      />
      <p className="dt-note">{chosen === null ? 'Press a row to open it.' : `Opened ${chosen}.`}</p>
    </div>
  );
};
Library.displayName = 'Library';

const Queue = () => {
  const [queue, setQueue] = useState<Queued[]>(
    ['Arrival', 'Heat', 'Moon', 'Her', 'Drive', 'Akira'].map((title, at) => ({
      id: `q${at}`,
      title,
      state: at < 3 ? 'Ready' : 'Downloading',
    })),
  );
  return (
    <DataTable
      label="Up next"
      columns={QUEUE_COLUMNS}
      rows={queue}
      getRowId={(item) => item.id}
      getRowName={(item) => item.title}
      height="auto"
      onReorder={(ids) => setQueue(ids.flatMap((id) => queue.filter((item) => item.id === id)))}
    />
  );
};
Queue.displayName = 'Queue';

const Logs = () => {
  const [lines, setLines] = useState(() => makeLines(0, 100));
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <DataTable
      label="Server log"
      columns={LINE_COLUMNS}
      rows={lines}
      getRowId={(line) => line.id}
      virtual
      totalRows={LOG_TOTAL}
      hasMoreRows={lines.length < LOG_TOTAL}
      loadingMore={loading}
      onReachEnd={() => {
        setLoading(true);
        timer.current = setTimeout(() => {
          setLines((now) => [...now, ...makeLines(now.length, 200)]);
          setLoading(false);
        }, 600);
      }}
      height="compact"
      search
      searchLabel="Search the log"
    />
  );
};
Logs.displayName = 'Logs';

const DataTablePage = () => (
  <Section
    title="DataTable"
    note="DataTable is built on TanStack Table and TanStack Virtual. It sorts by any column (the arrows show on hover), filters a column from its header, searches every column at once, and pages with Pagination or scrolls without end. Columns pin to the start or end and keep a shadow while the rest scrolls under them; they resize from the header's edge (double-click resets) and columns that set enableHiding can be hidden from the Columns menu. The flush look drops the table's own frame so it sits in a Card. Rows can be ticked, which swaps the controls for a SelectionBar at the same height; pressed, where they lead somewhere; opened onto rows beneath, sliding in; and dragged by their grip, or moved with the arrow keys on it, with the rest sliding out of the way. One highlight slides down the rows under the pointer. A long table draws only the rows in view, and asks for more as you near the end."
  >
    <Demo title="Search, filters, sorting, pinned columns, ticking and pages" wide>
      <Library />
    </Demo>
    <Demo title="In a card" wide>
      <Card
        title="Requests"
        padding="none"
        className="dt-card"
        actions={
          <Button variant="ghost" size="xs">
            View all
          </Button>
        }
      >
        <DataTable
          label="Requests"
          look="flush"
          columns={REQUEST_COLUMNS}
          rows={REQUESTS}
          getRowId={(request) => request.id}
          getRowName={(request) => request.title}
          height="auto"
          onChooseRow={() => undefined}
        />
      </Card>
    </Demo>
    <Demo title="Rows that open" wide>
      <DataTable
        label="Shows"
        columns={SHOW_COLUMNS}
        rows={SHOWS}
        getRowId={(show) => show.id}
        getRowName={(show) => show.title}
        getSubRows={(show) => show.children}
        expandsOnChoose
        height="auto"
      />
    </Demo>
    <Demo title="Drag to reorder" wide>
      <div className="dt-narrow">
        <Queue />
      </div>
    </Demo>
    <Demo title="Endless, drawing only the rows in view" wide>
      <Logs />
    </Demo>
    <Demo title="Empty" wide>
      <DataTable
        label="Requests"
        columns={QUEUE_COLUMNS}
        rows={[]}
        height="auto"
        empty={
          <EmptyState
            icon={ListPlus}
            title="No requests yet"
            detail="When someone asks for a film it lands here."
            size="compact"
          />
        }
      />
    </Demo>
  </Section>
);
DataTablePage.displayName = 'DataTablePage';

export { DataTablePage };
