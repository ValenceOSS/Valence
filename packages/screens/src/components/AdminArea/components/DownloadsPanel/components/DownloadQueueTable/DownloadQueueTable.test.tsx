import { verbatimMessage } from '@ValenceI18n/verbatimMessage';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { DownloadQueueTable } from './DownloadQueueTable';
import type { QueuedDownload } from '@ValenceContracts/schemas/DownloadQueue';

/**
 * A download, with anything the test cares about changed.
 */
const aDownload = (overrides: Partial<QueuedDownload> = {}): QueuedDownload => ({
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  clientId: '0f8fad5b-d9cb-469f-a165-70867728950e',
  clientName: 'qBittorrent',
  protocol: 'torrent',
  libraryKind: 'movies',
  title: 'Dune',
  indexerName: 'Jackett',
  state: 'downloading',
  phase: null,
  sharerQueue: null,
  canPause: true,
  problem: null,
  problemCode: null,
  progress: 0.456,
  sizeBytes: 4 * 1024 ** 3,
  doneBytes: 2 * 1024 ** 3,
  downloadBytesPerSecond: 1024 ** 2,
  uploadBytesPerSecond: 40 * 1024,
  secondsLeft: 12 * 60,
  seeds: 9,
  peers: 2,
  sentAt: '2026-09-19T00:00:00.000Z',
  finishedAt: null,
  filedInto: null,
  filingProblem: null,
  filingProblemCode: null,
  isForRequest: false,
  filing: null,
  filingProgress: null,
  wasPaused: false,
  ...overrides,
});

/**
 * The table over the downloads given.
 */
const show = (downloads: QueuedDownload[], busyId: string | null = null) => {
  const handlers = { onPause: vi.fn(), onResume: vi.fn(), onRemove: vi.fn(), onFile: vi.fn() };

  renderInAnAddress(
    <DownloadQueueTable
      downloads={downloads}
      libraries={[
        { id: 'films', name: 'Films', kind: 'movies' },
        { id: 'albums', name: 'Albums', kind: 'music' },
      ]}
      busyId={busyId}
      {...handlers}
    />,
  );

  return handlers;
};

/**
 * The row naming a release.
 */
const rowOf = (title: string) =>
  screen.getAllByRole('row').find((row) => row.textContent.includes(title)) ?? document.body;

describe('DownloadQueueTable', () => {
  it('shows how a download is doing, how much has arrived, and how fast', () => {
    show([aDownload()]);

    const row = within(rowOf('Dune'));

    expect(row.getByText('qBittorrent · Jackett')).toBeInTheDocument();
    expect(row.getByText('Downloading')).toBeInTheDocument();
    expect(row.getAllByRole('status', { name: 'In progress' })).toHaveLength(1);
    expect(row.getByText('Downloading')).toBeInTheDocument();
    expect(row.getByText('45%')).toBeInTheDocument();
    expect(rowOf('Dune')).toHaveTextContent('2.0 GB of 4.0 GB');
    expect(row.getByText('2.0 GB').closest('.text-text')).not.toBeNull();
    expect(row.getByText(/1\.0 MB/)).toBeInTheDocument();
    expect(rowOf('Dune')).toHaveTextContent('12 min left');
    expect(row.getByText('9 seeding')).toBeInTheDocument();
    expect(row.getByText('2 fetching')).toBeInTheDocument();
    expect(
      row.getByRole('progressbar', { name: 'Download progress for Dune' }),
    ).toBeInTheDocument();
  });

  it('shows what it knows of a usenet download, and dashes for the rest', () => {
    show([
      aDownload({
        protocol: 'usenet',
        libraryKind: 'shows',
        clientName: 'SABnzbd',
        indexerName: null,
        state: 'done',
        progress: 1,
        uploadBytesPerSecond: null,
        downloadBytesPerSecond: null,
        secondsLeft: null,
        seeds: null,
        peers: null,
        problem: verbatimMessage('NZBGet finished it with a warning (WARNING/SCRIPT)'),
        problemCode: null,
      }),
    ]);

    const row = within(rowOf('Dune'));

    expect(row.getByText('SABnzbd')).toBeInTheDocument();
    expect(row.getByText('4.0 GB')).toBeInTheDocument();
    expect(row.getByRole('button', { name: /finished it with a warning/ })).toBeInTheDocument();
    expect(row.queryByText(/finished it with a warning/)).not.toBeInTheDocument();
    expect(row.queryByText(/left/)).not.toBeInTheDocument();
  });

  it('keeps where a download was filed behind an icon beside its state, until hovered', async () => {
    show([aDownload({ state: 'done', progress: 1, filedInto: '/media/Films/Dune (2021)' })]);

    await userEvent.hover(
      within(rowOf('Dune')).getByRole('button', {
        name: 'Imported into /media/Films/Dune (2021).',
      }),
    );

    expect(await screen.findByText('Imported into /media/Films/Dune (2021).')).toBeInTheDocument();
    expect(within(rowOf('Dune')).getByText('Done')).toBeInTheDocument();
    expect(within(rowOf('Dune')).queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows what has arrived where the size is not known yet, or nothing has', () => {
    show([
      aDownload({
        id: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
        title: 'Part',
        sizeBytes: null,
        doneBytes: 1024,
      }),
      aDownload({
        id: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
        title: 'Blank',
        sizeBytes: null,
        doneBytes: null,
      }),
      aDownload({ id: '6ba7b813-9dad-11d1-80b4-00c04fd430c8', title: 'Sized', doneBytes: null }),
      aDownload({
        id: '6ba7b814-9dad-11d1-80b4-00c04fd430c8',
        title: 'Lonely',
        seeds: null,
        peers: 3,
      }),
    ]);

    expect(within(rowOf('Part')).getByText('1.0 KB')).toBeInTheDocument();
    expect(within(rowOf('Sized')).getByText('4.0 GB')).toBeInTheDocument();
    expect(within(rowOf('Lonely')).getByText('0 seeding')).toBeInTheDocument();
    expect(within(rowOf('Lonely')).getByText('3 fetching')).toBeInTheDocument();
  });

  it('pauses a download that is going, and resumes one that is paused', async () => {
    const user = userEvent.setup();
    const { onPause, onResume } = show([
      aDownload(),
      aDownload({ id: '6ba7b815-9dad-11d1-80b4-00c04fd430c8', title: 'Heat', state: 'paused' }),
    ]);

    await user.click(screen.getByRole('button', { name: 'Actions for Dune' }));
    await user.click(await screen.findByRole('menuitem', { name: /Pause/ }));

    expect(onPause).toHaveBeenCalledWith(expect.objectContaining({ title: 'Dune' }));

    await user.click(screen.getByRole('button', { name: 'Actions for Heat' }));
    await user.click(await screen.findByRole('menuitem', { name: /Resume/ }));

    expect(onResume).toHaveBeenCalledWith(expect.objectContaining({ title: 'Heat' }));
  });

  it('offers no pause for a download its client cannot pause', async () => {
    const user = userEvent.setup();

    show([aDownload({ state: 'downloading', canPause: false })]);

    await user.click(screen.getByRole('button', { name: 'Actions for Dune' }));

    expect(await screen.findByRole('menuitem', { name: /Remove|Forget/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Pause|Resume/ })).not.toBeInTheDocument();
  });

  it('offers only removal for a download that has finished or failed', async () => {
    const user = userEvent.setup();
    const { onRemove } = show([aDownload({ state: 'failed' })]);

    await user.click(screen.getByRole('button', { name: 'Actions for Dune' }));

    expect(screen.queryByRole('menuitem', { name: /Pause|Resume/ })).not.toBeInTheDocument();

    await user.click(await screen.findByRole('menuitem', { name: /Remove/ }));

    expect(onRemove).toHaveBeenCalled();
  });

  it('waits on a download that is being acted on', () => {
    show([aDownload()], aDownload().id);

    expect(screen.getByRole('status', { name: 'Working on Dune' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Actions for Dune' })).not.toBeInTheDocument();
  });

  it('says where downloads come from while there are none', () => {
    show([]);

    expect(screen.getByText(/Send a release from Search/)).toBeInTheDocument();
  });

  it('ticks a download, or every one of them, where several can be chosen', async () => {
    const dune = aDownload();
    const heat = aDownload({ id: '0f8fad5b-d9cb-469f-a165-70867728950f', title: 'Heat' });
    const onChosenChange = vi.fn();

    renderInAnAddress(
      <DownloadQueueTable
        downloads={[dune, heat]}
        libraries={[]}
        busyId={null}
        chosen={new Set([dune.id])}
        onChosenChange={onChosenChange}
        onPause={vi.fn()}
        onResume={vi.fn()}
        onRemove={vi.fn()}
        onFile={vi.fn()}
      />,
    );

    expect(screen.getByRole('checkbox', { name: 'Select Dune' })).toBeChecked();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Heat' }));

    expect(onChosenChange).toHaveBeenLastCalledWith(new Set([dune.id, heat.id]));

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select every download' }));

    expect(onChosenChange).toHaveBeenLastCalledWith(new Set([dune.id, heat.id]));
  });

  it('ticks every download the filter shows, and none it hides', async () => {
    const dune = aDownload();
    const heat = aDownload({
      id: '0f8fad5b-d9cb-469f-a165-70867728950f',
      title: 'Heat',
      state: 'failed',
    });
    const onChosenChange = vi.fn();

    renderInAnAddress(
      <DownloadQueueTable
        downloads={[dune, heat]}
        libraries={[]}
        busyId={null}
        chosen={new Set()}
        onChosenChange={onChosenChange}
        onPause={vi.fn()}
        onResume={vi.fn()}
        onRemove={vi.fn()}
        onFile={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Filter by state' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Failed' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select every download' }));

    expect(onChosenChange).toHaveBeenLastCalledWith(new Set([heat.id]));
  });

  it('starts each download with the type of library it is for, which the list filters by', async () => {
    show([
      aDownload(),
      aDownload({
        id: '0f8fad5b-d9cb-469f-a165-70867728950f',
        title: 'Blue',
        libraryKind: 'music',
      }),
    ]);

    expect(within(rowOf('Dune')).getByText('Films')).toHaveClass('sr-only');

    await userEvent.click(screen.getByRole('button', { name: 'Filter by type' }));
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Music' }));

    expect(screen.queryByText('Dune')).not.toBeInTheDocument();
    expect(screen.getByText('Blue')).toBeInTheDocument();
  });

  it('keeps why a download failed a press away, rather than across the row', async () => {
    show([
      aDownload({ state: 'failed', problem: verbatimMessage('It is no longer in qBittorrent') }),
    ]);

    expect(screen.queryByText('It is no longer in qBittorrent')).not.toBeInTheDocument();

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'It is no longer in qBittorrent' }));

    expect(await screen.findAllByText('It is no longer in qBittorrent')).not.toHaveLength(0);
  });

  it('shows how fast a download goes each way in one column', () => {
    show([aDownload({ downloadBytesPerSecond: 1_048_576, uploadBytesPerSecond: 1024 })]);

    const dune = within(rowOf('Dune'));

    expect(dune.getByText('↓ 1.0 MB/s')).toBeInTheDocument();
    expect(dune.getByText('↑ 1.0 KB/s')).toBeInTheDocument();
  });

  it('offers no ticks where nothing can be chosen', () => {
    show([aDownload()]);

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });

  it('waits on every download being acted on together', () => {
    const heat = aDownload({ id: '0f8fad5b-d9cb-469f-a165-70867728950f', title: 'Heat' });

    renderInAnAddress(
      <DownloadQueueTable
        downloads={[aDownload(), heat]}
        libraries={[]}
        busyId={null}
        busyIds={new Set([aDownload().id, heat.id])}
        onPause={vi.fn()}
        onResume={vi.fn()}
        onRemove={vi.fn()}
        onFile={vi.fn()}
      />,
    );

    expect(screen.getAllByRole('status', { name: /Working on/ })).toHaveLength(2);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DownloadQueueTable.displayName).toBe('DownloadQueueTable');
  });

  it('shows how far an import has got in place of the finished download', () => {
    show([
      aDownload({
        state: 'done',
        progress: 1,
        filing: 'importing',
        filingProgress: {
          how: 'copying',
          name: 'Dune (2021).mkv',
          into: '/media/Films/Dune (2021)',
          doneBytes: 4_000_000_000,
          totalBytes: 10_000_000_000,
        },
      }),
    ]);

    expect(screen.getByRole('progressbar', { name: 'Import progress for Dune' })).toHaveAttribute(
      'aria-valuenow',
      '40',
    );
    expect(screen.getByText('40%')).toBeInTheDocument();
  });

  it('shows an import still measuring before it has said how far it has got', () => {
    show([aDownload({ state: 'done', progress: 1, filing: 'importing', filingProgress: null })]);

    expect(
      screen.getByRole('progressbar', { name: 'Import progress for Dune' }),
    ).not.toHaveAttribute('aria-valuenow');
    expect(screen.queryByText('100%')).not.toBeInTheDocument();
  });

  it('offers to import a download a request fetched now, with no library to choose', async () => {
    const user = userEvent.setup();
    const { onFile } = show([
      aDownload({ state: 'done', isForRequest: true }),
      aDownload({
        id: 'importing',
        title: 'Heat',
        state: 'done',
        isForRequest: true,
        filing: 'importing',
      }),
      aDownload({ id: 'coming', title: 'Arrival', isForRequest: true }),
    ]);

    await user.click(screen.getByRole('button', { name: 'Actions for Dune' }));
    expect(screen.queryByRole('menuitem', { name: /Import into/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: /Import now/ }));
    expect(onFile).toHaveBeenCalledWith(expect.objectContaining({ title: 'Dune' }));
    expect(onFile.mock.calls[0]).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Actions for Heat' }));
    expect(screen.queryByRole('menuitem', { name: /Import now/ })).not.toBeInTheDocument();
    await user.keyboard('{Escape}{Escape}');

    await user.click(screen.getByRole('button', { name: 'Actions for Arrival' }));
    expect(screen.queryByRole('menuitem', { name: /Import/ })).not.toBeInTheDocument();
  });

  it('files a download into a library of its own kind, saying when', async () => {
    const user = userEvent.setup();
    const { onFile } = show([
      aDownload({ state: 'done' }),
      aDownload({ id: 'filed', title: 'Heat', state: 'done', filedInto: '/media/Films/Heat' }),
      aDownload({ id: 'coming', title: 'Arrival' }),
      aDownload({ id: 'album', title: 'Kid A', libraryKind: 'music', state: 'done' }),
      aDownload({ id: 'book', title: 'Dune Messiah', libraryKind: 'books', state: 'done' }),
    ]);

    await user.click(screen.getByRole('button', { name: 'Actions for Dune' }));
    expect(screen.queryByText('Now, named from the release.')).not.toBeInTheDocument();
    await user.hover(document.querySelector('[data-slot="menu-hint"]') ?? document.body);
    expect((await screen.findAllByText('Now, named from the release.')).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('menuitem', { name: /Import into Films/ }));
    expect(onFile).toHaveBeenCalledWith(expect.objectContaining({ title: 'Dune' }), 'films');

    await user.click(screen.getByRole('button', { name: 'Actions for Heat' }));
    await user.hover(document.querySelector('[data-slot="menu-hint"]') ?? document.body);
    expect(
      (await screen.findAllByText('Again, beside what was filed before.')).length,
    ).toBeGreaterThan(0);
    await user.keyboard('{Escape}{Escape}');

    await user.click(screen.getByRole('button', { name: 'Actions for Arrival' }));
    await user.hover(document.querySelector('[data-slot="menu-hint"]') ?? document.body);
    expect((await screen.findAllByText('When the download finishes.')).length).toBeGreaterThan(0);
    await user.keyboard('{Escape}{Escape}');

    await user.click(screen.getByRole('button', { name: 'Actions for Kid A' }));
    expect(screen.queryByRole('menuitem', { name: /Import into Films/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: /Import into Albums/ }));
    expect(onFile).toHaveBeenCalledWith(expect.objectContaining({ title: 'Kid A' }), 'albums');

    await user.click(screen.getByRole('button', { name: 'Actions for Dune Messiah' }));
    expect(screen.queryByRole('menuitem', { name: /File into/ })).not.toBeInTheDocument();
  });
});
