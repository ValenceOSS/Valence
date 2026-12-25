import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render as renderAlone, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LibrariesPanel } from './LibrariesPanel';
import type { ReactElement } from 'react';
import type { Library } from '@ValenceContracts/schemas/Library';
import type { ScanEntry } from '@ValenceScreens/components/AdminArea/scanCoordinator';
import type * as SendBody from '@ValenceClient/library/sendBody';

vi.mock('@ValenceScreens/admin/sendWithProgress', async () => ({
  sendWithProgress: (await vi.importActual<typeof SendBody>('@ValenceClient/library/sendBody'))
    .sendBody,
}));

/**
 * Draws the panel with a query client, since it asks which servers its linked libraries come from.
 *
 * @param panel - The panel.
 * @returns What was drawn.
 */
const render = (panel: ReactElement) =>
  renderAlone(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {panel}
    </QueryClientProvider>,
  );

const library = (overrides: Partial<Library> = {}): Library => ({
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Films',
  kind: 'movies',
  path: '/media/films',
  itemCount: 4,
  lastScannedAt: null,
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: 'ask',
  coverShape: 'square',
  ...overrides,
});

const aFileNamed = (name: string): File => {
  const file = new File(['x'], name);

  Object.defineProperty(file, 'webkitRelativePath', { value: '' });

  return file;
};

const scanning = (overrides: Partial<ScanEntry> = {}): ScanEntry =>
  ({
    libraryId: library().id,
    kind: 'scan',
    phase: 'probing',
    processed: 1,
    total: 10,
    item: null,
    jobId: 'job-1',
    isStopping: false,
    ...overrides,
  }) satisfies ScanEntry;

const props = {
  libraries: [],
  progress: new Map<string, ScanEntry>(),
  working: [],
  isScanningAll: false,
  isResettingAll: false,
  onScan: vi.fn(),
  onScanAll: vi.fn(),
  onResetAll: vi.fn(),
  onRegeneratePreviews: vi.fn(),
  onLibraryCreated: vi.fn(),
  onLibraryUpdated: vi.fn(),
  onLibraryDeleted: vi.fn(),
  onOpenFolder: vi.fn(),
};

afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * Chooses something from a library's actions menu.
 */
const choose = async (user: ReturnType<typeof userEvent.setup>, name: string, action: RegExp) => {
  await user.click(await screen.findByRole('button', { name: `Actions for ${name}` }));
  await user.click(await screen.findByRole('menuitem', { name: action }));
};

describe('LibrariesPanel', () => {
  it('says the libraries are being read, rather than that there are none, before they arrive', () => {
    render(<LibrariesPanel {...props} libraries={[]} isReading />);

    expect(screen.getByLabelText('Reading the libraries')).toBeInTheDocument();
    expect(screen.queryByText(/No libraries yet/)).not.toBeInTheDocument();
  });

  it('says the libraries could not be read, rather than that there are none, when the server fails', () => {
    render(<LibrariesPanel {...props} libraries={[]} isUnreachable />);

    expect(screen.queryByText(/No libraries yet/)).not.toBeInTheDocument();
  });

  it('offers to upload media into a library, and scans it once something is there', async () => {
    const onScan = vi.fn();
    const user = userEvent.setup();

    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          status: 201,
          json: () => Promise.resolve({ path: 'Arrival.mkv', bytes: 1 }),
        }),
      ),
    );

    render(<LibrariesPanel {...props} onScan={onScan} libraries={[library()]} />);

    await choose(user, 'Films', /Upload media/);

    expect(await screen.findByRole('dialog', { name: 'Upload media' })).toBeInTheDocument();

    await user.upload(screen.getByLabelText(/Choose files to upload/), aFileNamed('Arrival.mkv'));
    await user.click(screen.getByRole('button', { name: 'Upload' }));

    await waitFor(() => {
      expect(onScan).toHaveBeenCalledWith(library().id);
    });
  });

  it('opens a library’s folder in Media’s folders when its path is pressed', async () => {
    const onOpenFolder = vi.fn();
    const user = userEvent.setup();

    render(<LibrariesPanel {...props} onOpenFolder={onOpenFolder} libraries={[library()]} />);

    await user.click(
      await screen.findByRole('button', { name: `Show ${library().path} in Folders` }),
    );

    expect(onOpenFolder).toHaveBeenCalledWith(library().path);
  });

  it('offers to generate previews for films and programmes, which have them', async () => {
    const user = userEvent.setup();

    render(
      <LibrariesPanel
        {...props}
        libraries={[
          library({ name: 'Films' }),
          library({ id: 'shows-1', name: 'Shows', kind: 'shows', path: '/media/shows' }),
        ]}
      />,
    );

    await user.click(await screen.findByRole('button', { name: 'Actions for Films' }));

    expect(
      await screen.findByRole('menuitem', { name: /Generate missing previews/ }),
    ).toBeInTheDocument();
  });

  it('does not offer previews for music or books, which have none to generate', async () => {
    const user = userEvent.setup();

    render(
      <LibrariesPanel
        {...props}
        libraries={[
          library({ id: 'music-1', name: 'Music', kind: 'music', path: '/media/music' }),
          library({ id: 'books-1', name: 'Books', kind: 'books', path: '/media/books' }),
        ]}
      />,
    );

    await user.click(await screen.findByRole('button', { name: 'Actions for Music' }));
    await screen.findByRole('menuitem', { name: /Scan for changes/ });

    expect(
      screen.queryByRole('menuitem', { name: /Generate missing previews/ }),
    ).not.toBeInTheDocument();
  });

  it('labels a library with the type it was given rather than the kind it reads as', () => {
    render(
      <LibrariesPanel
        {...props}
        libraries={[library({ name: 'Cartoons', kind: 'shows', flavour: 'Anime' })]}
      />,
    );

    expect(screen.getByText(/^Anime/)).toBeInTheDocument();
    expect(screen.queryByText('shows')).not.toBeInTheDocument();
  });

  it('labels a library with the kind it is where it has no type of its own', () => {
    render(<LibrariesPanel {...props} libraries={[library({ name: 'Cinema', flavour: null })]} />);

    expect(screen.getByText('Films', { exact: false, selector: '.sr-only' })).toBeInTheDocument();
  });

  it('tells somebody not to add a library when the list simply could not be read', () => {
    render(<LibrariesPanel {...props} isUnreachable />);

    expect(screen.getByText(/Couldn’t load the libraries from the server/)).toBeInTheDocument();
    expect(screen.queryByText(/No libraries yet/)).not.toBeInTheDocument();
  });

  it('says what to do when there are none', () => {
    render(<LibrariesPanel {...props} />);

    expect(screen.getByText(/No libraries yet/)).toBeInTheDocument();
  });

  it('shows a library with where it reads from and how much is in it', () => {
    render(<LibrariesPanel {...props} libraries={[library({ name: 'Cinema' })]} />);

    expect(screen.getByText('Cinema')).toBeInTheDocument();
    expect(screen.getByText('/media/films')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '4 films' })).toBeInTheDocument();
  });

  it('scans one library on request', async () => {
    const onScan = vi.fn();
    const user = userEvent.setup();
    render(<LibrariesPanel {...props} libraries={[library()]} onScan={onScan} />);

    await choose(user, 'Films', /Scan for changes/);

    expect(onScan).toHaveBeenCalledWith(library().id);
  });

  it('scans a library from its own button, without opening its menu', async () => {
    const onScan = vi.fn();
    const user = userEvent.setup();
    render(<LibrariesPanel {...props} libraries={[library()]} onScan={onScan} />);

    await user.click(screen.getByRole('button', { name: 'Scan for changes' }));

    expect(onScan).toHaveBeenCalledWith(library().id);
  });

  it('says a library with nothing running is up to date, and how much it takes up', () => {
    render(<LibrariesPanel {...props} libraries={[{ ...library(), sizeBytes: 70 * 1024 ** 3 }]} />);

    expect(screen.getByText('Up to date')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '70 GB' })).toBeInTheDocument();
  });

  it('says a library is being read rather than offering to read it again', async () => {
    const user = userEvent.setup();

    render(
      <LibrariesPanel
        {...props}
        libraries={[library()]}
        progress={new Map([[library().id, scanning()]])}
      />,
    );

    expect(screen.getByText('Reading')).toBeInTheDocument();

    await user.click(await screen.findByRole('button', { name: 'Actions for Films' }));

    expect(await screen.findByRole('menuitem', { name: /Scan for changes/ })).toHaveAttribute(
      'data-disabled',
    );
  });

  it('forces the read when asked to read every file again', async () => {
    const onScan = vi.fn();
    const user = userEvent.setup();

    render(<LibrariesPanel {...props} libraries={[library()]} onScan={onScan} />);

    await choose(user, 'Films', /Rescan all files/);

    expect(onScan).not.toHaveBeenCalled();

    await user.click(await screen.findByRole('button', { name: 'Rescan all files' }));

    expect(onScan).toHaveBeenCalledWith(library().id, true);
  });

  it('leaves the library alone when reading every file again is cancelled', async () => {
    const onScan = vi.fn();
    const user = userEvent.setup();

    render(<LibrariesPanel {...props} libraries={[library()]} onScan={onScan} />);

    await choose(user, 'Films', /Rescan all files/);
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(onScan).not.toHaveBeenCalled();
  });

  it('generates missing previews for one library', async () => {
    const onRegeneratePreviews = vi.fn();
    const user = userEvent.setup();

    render(
      <LibrariesPanel
        {...props}
        libraries={[library()]}
        onRegeneratePreviews={onRegeneratePreviews}
      />,
    );

    await choose(user, 'Films', /Generate missing previews/);

    expect(onRegeneratePreviews).toHaveBeenCalledWith(library().id);
  });

  describe('acting on everything at once', () => {
    it('is refused when there are no libraries to act on', async () => {
      const user = userEvent.setup();
      render(<LibrariesPanel {...props} />);

      await user.click(screen.getByRole('button', { name: 'Library actions' }));

      expect(await screen.findByRole('menuitem', { name: /Scan all libraries/ })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(await screen.findByRole('menuitem', { name: /Reset and rebuild/ })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('is refused while any one library is already scanning', async () => {
      const user = userEvent.setup();
      render(
        <LibrariesPanel
          {...props}
          libraries={[library()]}
          progress={new Map([[library().id, scanning()]])}
        />,
      );

      await user.click(screen.getByRole('button', { name: 'Library actions' }));

      expect(await screen.findByRole('menuitem', { name: /Scan all libraries/ })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
      expect(await screen.findByRole('menuitem', { name: /Reset and rebuild/ })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('scans everything when nothing is in the way', async () => {
      const onScanAll = vi.fn();
      const user = userEvent.setup();
      render(<LibrariesPanel {...props} libraries={[library()]} onScanAll={onScanAll} />);

      await user.click(screen.getByRole('button', { name: 'Library actions' }));
      await user.click(await screen.findByRole('menuitem', { name: /Scan all libraries/ }));

      expect(onScanAll).toHaveBeenCalled();
    });

    it('asks before rebuilding, rather than doing it on the press', async () => {
      const onResetAll = vi.fn();
      const user = userEvent.setup();
      render(<LibrariesPanel {...props} libraries={[library()]} onResetAll={onResetAll} />);

      await user.click(screen.getByRole('button', { name: 'Library actions' }));
      await user.click(await screen.findByRole('menuitem', { name: /Reset and rebuild/ }));

      expect(onResetAll).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });

  describe('what the last scan changed', () => {
    it('says nothing for a library scanned before Valence kept count', () => {
      render(<LibrariesPanel {...props} libraries={[library()]} />);

      expect(screen.queryByText(/Nothing changed/)).not.toBeInTheDocument();
      expect(screen.queryByText(/−/)).not.toBeInTheDocument();
    });

    it('shows what a scan changed', () => {
      render(
        <LibrariesPanel
          {...props}
          libraries={[library({ lastScan: { added: 4, updated: 1, removed: 0, failed: 0 } })]}
        />,
      );

      expect(screen.getByText('4 added 1 changed')).toBeInTheDocument();
    });

    it('says so plainly when a scan changed nothing', () => {
      render(
        <LibrariesPanel
          {...props}
          libraries={[library({ lastScan: { added: 0, updated: 0, removed: 0, failed: 0 } })]}
        />,
      );

      expect(screen.getByText('Nothing changed')).toBeInTheDocument();
    });

    it('makes a scan that could not read files impossible to mistake for a quiet one', () => {
      render(
        <LibrariesPanel
          {...props}
          libraries={[library({ lastScan: { added: 0, updated: 0, removed: 0, failed: 3 } })]}
        />,
      );

      expect(screen.getByText(/3 unreadable/)).toHaveClass('text-danger');
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LibrariesPanel.displayName).toBe('LibrariesPanel');
  });

  it('asks before deleting a library, and says what goes with it', async () => {
    const user = userEvent.setup();

    render(<LibrariesPanel {...props} libraries={[library()]} />);

    await choose(user, 'Films', /Delete library/);

    expect(await screen.findByText(/Files on disk aren’t touched/)).toBeInTheDocument();
    expect(screen.getByText(/Any tasks running for it are stopped/)).toBeInTheDocument();
  });

  it('deletes the library once confirmed, and lets the list drop it', async () => {
    const onLibraryDeleted = vi.fn();
    const fetchMock = vi.fn(() => Promise.resolve({ ok: true, status: 204 }));
    const user = userEvent.setup();

    vi.stubGlobal('fetch', fetchMock);

    render(
      <LibrariesPanel {...props} libraries={[library()]} onLibraryDeleted={onLibraryDeleted} />,
    );

    await choose(user, 'Films', /Delete library/);
    await user.click(await screen.findByRole('button', { name: 'Delete library' }));

    await waitFor(() => {
      expect(onLibraryDeleted).toHaveBeenCalledWith(library().id);
    });
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/libraries/${library().id}`,
      expect.objectContaining({ method: 'DELETE' }),
    );
  });
});
