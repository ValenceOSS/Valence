import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FolderView } from './FolderView';
import type { Library } from '@ValenceContracts/schemas/Library';
import type { LibraryEntry, LibraryFolder } from '@ValenceContracts/schemas/LibraryFiles';

const fetchLibraryFolderMock = vi.hoisted(() => vi.fn());

const searchLibraryFilesMock = vi.hoisted(() => vi.fn());

const changeLibraryFileMock = vi.hoisted(() => vi.fn());

const createFolderMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/admin/fetchLibraryFolder', () => ({
  fetchLibraryFolder: fetchLibraryFolderMock,
}));
vi.mock('@ValenceClient/admin/searchLibraryFiles', () => ({
  searchLibraryFiles: searchLibraryFilesMock,
}));
vi.mock('@ValenceClient/admin/changeLibraryFile', () => ({
  changeLibraryFile: changeLibraryFileMock,
}));
vi.mock('@ValenceClient/admin/createFolder', () => ({ createFolder: createFolderMock }));
vi.mock('@ValenceLabs/core/functions/hasFinePointer', () => ({ hasFinePointer: () => true }));

const notifyMock = vi.hoisted(() => ({ worked: vi.fn(), failed: vi.fn() }));

vi.mock('@ValenceLabs/core/components/Toast/failed', () => ({ failed: notifyMock.failed }));
vi.mock('@ValenceLabs/core/components/Toast/worked', () => ({ worked: notifyMock.worked }));

const FILMS: Library = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Films',
  kind: 'movies',
  path: '/media/films',
  itemCount: 1,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: 'ask',
  coverShape: 'square',
};

const entry = (overrides: Partial<LibraryEntry>): LibraryEntry => ({
  name: 'Arrival.mkv',
  path: '/media/films/Arrival.mkv',
  isFolder: false,
  sizeBytes: 1024,
  modifiedAt: '2026-09-24T00:00:00.000Z',
  mediaId: null,
  ...overrides,
});

const FOLDERS: Record<string, LibraryFolder> = {
  libraries: {
    path: null,
    parent: null,
    libraryId: null,
    libraryPath: null,
    entries: [entry({ name: 'Films', path: '/media/films', isFolder: true, sizeBytes: null })],
    isTruncated: false,
  },
  '/media/films': {
    path: '/media/films',
    parent: null,
    libraryId: FILMS.id,
    libraryPath: '/media/films',
    entries: [
      entry({
        name: 'Arrival (2016)',
        path: '/media/films/Arrival (2016)',
        isFolder: true,
        sizeBytes: null,
      }),
      entry({ mediaId: 'm1' }),
    ],
    isTruncated: false,
  },
  '/media/films/Arrival (2016)': {
    path: '/media/films/Arrival (2016)',
    parent: '/media/films',
    libraryId: FILMS.id,
    libraryPath: '/media/films',
    entries: [entry({ name: 'Inside.mkv', path: '/media/films/Arrival (2016)/Inside.mkv' })],
    isTruncated: false,
  },
};

beforeEach(() => {
  fetchLibraryFolderMock.mockReset();
  fetchLibraryFolderMock.mockImplementation((path: string | null) =>
    Promise.resolve(FOLDERS[path ?? 'libraries'] ?? FOLDERS.libraries),
  );
  searchLibraryFilesMock.mockReset();
  changeLibraryFileMock.mockReset();
  changeLibraryFileMock.mockResolvedValue('/media/films/Arrival (2016).mkv');
  createFolderMock.mockReset();
  notifyMock.worked.mockReset();
  notifyMock.failed.mockReset();
});

/**
 * Draws the panel with a cache of its own.
 *
 * @param mayDelete - Whether Delete is offered.
 * @param openAt - A folder handed in to open.
 * @returns What it was told.
 */
const draw = (mayDelete = true, openAt: string | null = null) => {
  const onChanged = vi.fn();
  const onScan = vi.fn();
  const onOpenTitle = vi.fn();

  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <FolderView
        libraries={[FILMS]}
        mayDelete={mayDelete}
        openAt={openAt}
        onChanged={onChanged}
        onScan={onScan}
        onOpenTitle={onOpenTitle}
      />
    </QueryClientProvider>,
  );

  return { onChanged, onScan, onOpenTitle };
};

/**
 * The line a file or folder is drawn as.
 *
 * @param path - Where it is.
 * @returns Its line, once it shows.
 */
const findEntry = (path: string) =>
  waitFor(() => {
    const found = document.querySelector<HTMLElement>(`[data-entry="${path}"]`);

    if (found === null) {
      throw new Error(`No entry for ${path}`);
    }

    return found;
  });

/**
 * Waits for the Films library, which the view opens on, to be read.
 *
 * @param _actor - Who is pressing.
 */
const openFilms = async (_actor: ReturnType<typeof userEvent.setup>) => {
  await findEntry('/media/films/Arrival.mkv');
};

/**
 * The dialog that asks before something is deleted.
 *
 * @returns Its Delete button, once it shows.
 */
const confirmDelete = async () =>
  within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Delete' });

describe('FolderView', () => {
  it('offers to leave a folder out of its library, saying it takes everything in it', async () => {
    const actor = userEvent.setup({ delay: null });

    draw();
    await openFilms(actor);

    await actor.click(screen.getByRole('button', { name: 'Actions for Arrival (2016)' }));
    await actor.click(await screen.findByRole('menuitem', { name: 'Exclude from library' }));

    expect(await screen.findByText('Exclude Arrival (2016)?')).toBeInTheDocument();
    expect(screen.getByText(/this folder and everything in it/)).toBeInTheDocument();
  });

  it('offers to leave a file out even where nothing may be deleted', async () => {
    const actor = userEvent.setup({ delay: null });

    draw(false);
    await openFilms(actor);

    await actor.click(screen.getByRole('button', { name: 'Actions for Arrival.mkv' }));

    expect(
      await screen.findByRole('menuitem', { name: 'Exclude from library' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Delete/ })).toBeNull();
  });

  it('opens on the first library, named by the menu that changes library', async () => {
    draw();

    expect(await findEntry('/media/films/Arrival.mkv')).toBeInTheDocument();
    expect(fetchLibraryFolderMock).not.toHaveBeenCalledWith(null);
    expect(screen.getByRole('button', { name: 'Libraries' })).toHaveTextContent('Films');
    expect(screen.getByRole('button', { name: /New folder/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Upload here/ })).toBeInTheDocument();
  });

  it('opens a folder inside, names it on the trail, and steps back out', async () => {
    const actor = userEvent.setup({ delay: null });

    draw();
    await openFilms(actor);
    await actor.dblClick(await findEntry('/media/films/Arrival (2016)'));
    await findEntry('/media/films/Arrival (2016)/Inside.mkv');

    const trail = screen.getByRole('navigation', { name: 'Files' });

    expect(within(trail).getByText('Arrival (2016)')).toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Back' }));

    expect(await findEntry('/media/films/Arrival.mkv')).toBeInTheDocument();
  });

  it('keeps how a folder was sorted when it is left for a folder inside and come back to', async () => {
    const actor = userEvent.setup();
    const films = FOLDERS['/media/films'];

    fetchLibraryFolderMock.mockImplementation((path: string | null) =>
      Promise.resolve(
        path === '/media/films' && films !== undefined
          ? {
              ...films,
              entries: [
                ...films.entries,
                entry({ name: 'Blade Runner.mkv', path: '/media/films/Blade Runner.mkv' }),
              ],
            }
          : (FOLDERS[path ?? 'libraries'] ?? FOLDERS.libraries),
      ),
    );
    const filesInOrder = () =>
      [...document.querySelectorAll('[data-entry]')]
        .map((line) => line.getAttribute('data-entry') ?? '')
        .filter((path) => path.endsWith('.mkv'))
        .map((path) => path.slice(path.lastIndexOf('/') + 1));

    draw();
    await openFilms(actor);

    await actor.click(screen.getByRole('button', { name: /^Name/ }));

    expect(filesInOrder()).toEqual(['Blade Runner.mkv', 'Arrival.mkv']);

    await actor.dblClick(await findEntry('/media/films/Arrival (2016)'));
    await findEntry('/media/films/Arrival (2016)/Inside.mkv');

    await actor.click(screen.getByRole('button', { name: 'Back' }));
    await findEntry('/media/films/Arrival.mkv');

    expect(filesInOrder()).toEqual(['Blade Runner.mkv', 'Arrival.mkv']);
  });

  it('opens a folder it is handed, such as a library’s from the Libraries page', async () => {
    draw(true, '/media/films');

    expect(await findEntry('/media/films/Arrival.mkv')).toBeInTheDocument();
    expect(fetchLibraryFolderMock).toHaveBeenCalledWith('/media/films');
  });

  it('renames a file, and tells the page something changed', async () => {
    const actor = userEvent.setup({ delay: null });
    const { onChanged } = draw();

    await openFilms(actor);
    await actor.click(screen.getByRole('button', { name: 'Actions for Arrival.mkv' }));
    await actor.click(await screen.findByRole('menuitem', { name: /Rename/ }));

    const name = await screen.findByLabelText('Name');

    await actor.clear(name);
    await actor.type(name, 'Arrival (2016).mkv');
    await actor.click(screen.getByRole('button', { name: 'Rename' }));

    await waitFor(() => {
      expect(changeLibraryFileMock).toHaveBeenCalledWith('/media/films/Arrival.mkv', {
        kind: 'rename',
        name: 'Arrival (2016).mkv',
      });
    });
    await waitFor(() => {
      expect(onChanged).toHaveBeenCalled();
    });
  });

  it('deletes only after asking, and offers no delete to whoever may not', async () => {
    const actor = userEvent.setup({ delay: null });

    draw();
    await openFilms(actor);
    await actor.click(screen.getByRole('button', { name: 'Actions for Arrival.mkv' }));
    await actor.click(await screen.findByRole('menuitem', { name: /Delete/ }));

    expect(changeLibraryFileMock).not.toHaveBeenCalled();

    await actor.click(await confirmDelete());

    await waitFor(() => {
      expect(changeLibraryFileMock).toHaveBeenCalledWith('/media/films/Arrival.mkv', {
        kind: 'delete',
      });
    });
  });

  it('deletes everything chosen, then says so once and reads the folder once', async () => {
    const actor = userEvent.setup({ delay: null });

    draw();
    await openFilms(actor);

    const reads = fetchLibraryFolderMock.mock.calls.length;

    await actor.click(await findEntry('/media/films/Arrival (2016)'));
    await actor.keyboard('{Shift>}');
    await actor.click(await findEntry('/media/films/Arrival.mkv'));
    await actor.keyboard('{/Shift}');
    await actor.click(screen.getByRole('button', { name: 'Delete' }));
    await actor.click(await confirmDelete());

    await waitFor(() => {
      expect(notifyMock.worked).toHaveBeenCalledWith('Deleted 2 items.');
    });

    expect(changeLibraryFileMock).toHaveBeenCalledTimes(2);
    expect(notifyMock.worked).toHaveBeenCalledTimes(1);
    expect(fetchLibraryFolderMock.mock.calls.length - reads).toBe(1);
  });

  it('says what went and keeps what is left to delete when one of them is refused', async () => {
    changeLibraryFileMock
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error('The file is in use.'));

    const actor = userEvent.setup({ delay: null });

    draw();
    await openFilms(actor);
    await actor.click(await findEntry('/media/films/Arrival (2016)'));
    await actor.keyboard('{Shift>}');
    await actor.click(await findEntry('/media/films/Arrival.mkv'));
    await actor.keyboard('{/Shift}');
    await actor.click(screen.getByRole('button', { name: 'Delete' }));
    await actor.click(await confirmDelete());

    await waitFor(() => {
      expect(notifyMock.failed).toHaveBeenCalledTimes(1);
    });

    expect(notifyMock.worked).toHaveBeenCalledExactlyOnceWith(
      `Deleted ${FOLDERS['/media/films']?.entries[0]?.name ?? ''}.`,
    );

    changeLibraryFileMock.mockClear();
    await actor.click(await confirmDelete());

    await waitFor(() => {
      expect(changeLibraryFileMock).toHaveBeenCalledTimes(1);
    });

    expect(changeLibraryFileMock).toHaveBeenCalledWith('/media/films/Arrival.mkv', {
      kind: 'delete',
    });
  });

  it('offers no delete to whoever may not delete media', async () => {
    const actor = userEvent.setup({ delay: null });

    draw(false);
    await openFilms(actor);
    await actor.click(screen.getByRole('button', { name: 'Actions for Arrival.mkv' }));

    expect(await screen.findByRole('menuitem', { name: /Rename/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Delete/ })).not.toBeInTheDocument();
  });

  it('finds files by name in the folder it is in', async () => {
    const actor = userEvent.setup({ delay: null });

    searchLibraryFilesMock.mockResolvedValue({
      entries: [
        entry({
          name: 'Arrival.mkv',
          path: '/media/films/Arrival (2016)/Arrival.mkv',
          sizeBytes: null,
        }),
      ],
      isTruncated: false,
    });
    draw();
    await openFilms(actor);
    await actor.type(screen.getByRole('searchbox', { name: 'Search this folder' }), 'arr');

    expect(await screen.findByText('Films/Arrival (2016)/Arrival.mkv')).toBeInTheDocument();
    expect(searchLibraryFilesMock).toHaveBeenLastCalledWith('arr', '/media/films');
  });

  it('names the title a file belongs to, opens it, and says why a file was left out', async () => {
    const user = userEvent.setup({ delay: null });

    fetchLibraryFolderMock.mockImplementation(() =>
      Promise.resolve({
        ...FOLDERS['/media/films'],
        entries: [
          entry({ mediaId: 'm1', title: 'Arrival', titleId: 'm1', status: 'inLibrary' }),
          entry({
            name: 'Broken.mkv',
            path: '/media/films/Broken.mkv',
            status: 'unreadable',
            reason: { code: 'x', message: 'No video stream', values: {} },
          }),
          entry({
            name: 'Arrival.en.srt',
            path: '/media/films/Arrival.en.srt',
            status: 'sidecar',
            belongsTo: 'Arrival.mkv',
          }),
        ],
      }),
    );

    const { onOpenTitle } = draw(true, '/media/films');

    await user.click(await screen.findByRole('button', { name: 'Open Arrival' }));

    expect(onOpenTitle).toHaveBeenCalledWith('m1');

    await user.click(await findEntry('/media/films/Broken.mkv'));

    expect(await screen.findByText('Unreadable')).toBeInTheDocument();
    expect(screen.getByText('No video stream')).toBeInTheDocument();
    expect(screen.getByText('Why it isn’t in the library')).toBeInTheDocument();
  });

  it('shows only the files whose video has gone, when asked', async () => {
    const user = userEvent.setup({ delay: null });

    fetchLibraryFolderMock.mockImplementation(() =>
      Promise.resolve({
        ...FOLDERS['/media/films'],
        entries: [
          entry({ name: 'Kept.mkv', path: '/media/films/Kept.mkv', status: 'inLibrary' }),
          entry({ name: 'Gone.en.srt', path: '/media/films/Gone.en.srt', status: 'orphaned' }),
        ],
      }),
    );

    draw(true, '/media/films');
    await user.click(await screen.findByRole('button', { name: '1 orphaned file' }));

    expect(screen.getByText('Gone.en.srt')).toBeInTheDocument();
    expect(screen.queryByText('Kept.mkv')).not.toBeInTheDocument();
  });

  it('stays within the folder it is rooted at, and takes its search from outside', async () => {
    render(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <FolderView
          libraries={[FILMS]}
          mayDelete
          root="/media/films"
          search=""
          onChanged={vi.fn()}
          onScan={vi.fn()}
        />
      </QueryClientProvider>,
    );

    expect(await screen.findByText('Arrival (2016)')).toBeInTheDocument();
    expect(fetchLibraryFolderMock).toHaveBeenCalledWith('/media/films');
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Libraries' })).not.toBeInTheDocument();
    expect(screen.queryByRole('searchbox', { name: 'Search this folder' })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(FolderView.displayName).toBe('FolderView');
  });
});
