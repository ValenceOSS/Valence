import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AddLibraryDialog } from './AddLibraryDialog';
import type { Library } from '@ValenceContracts/schemas/Library';

const createLibraryMock = vi.hoisted(() => vi.fn());
const fetchFoldersMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/admin/fetchFolders', () => ({ fetchFolders: fetchFoldersMock }));

vi.mock('@ValenceClient/library/fetchLibrary', () => ({
  createLibrary: createLibraryMock,
}));

const films: Library = {
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Films',
  kind: 'movies',
  path: '/media/films',
  itemCount: 0,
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

beforeEach(() => {
  createLibraryMock.mockReset();
  createLibraryMock.mockResolvedValue(films);
});

afterEach(() => {
  vi.restoreAllMocks();
});

const fillForm = async (actor: ReturnType<typeof userEvent.setup>) => {
  await actor.clear(screen.getByLabelText('Name'));
  await actor.type(screen.getByLabelText('Name'), 'Films');
  await actor.type(screen.getByLabelText('Path'), '/media/films');
};

/**
 * Chooses a type of library from the list the dialog opens on.
 *
 * @param actor - Who is pressing.
 * @param name - The type.
 */
const chooseType = async (actor: ReturnType<typeof userEvent.setup>, name: string) => {
  await actor.click(screen.getByRole('button', { name }));
};

describe('AddLibraryDialog', () => {
  it('fills the path with a folder found by browsing the server', async () => {
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    fetchFoldersMock.mockImplementation((path: string | null) =>
      Promise.resolve(
        path === null
          ? {
              path: null,
              parent: null,
              folders: [{ name: '/media', path: '/media' }],
              isTruncated: false,
            }
          : { path, parent: '/', folders: [], isTruncated: false },
      ),
    );

    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } })
        }
      >
        <AddLibraryDialog isOpen onClose={vi.fn()} onCreated={vi.fn()} />
      </QueryClientProvider>,
    );

    await chooseType(actor, 'Movies');
    await actor.click(screen.getByRole('button', { name: 'Browse' }));
    await actor.click(await screen.findByRole('button', { name: '/media' }));
    await screen.findByText('This folder has no subfolders.');
    await actor.click(screen.getByRole('button', { name: 'Use this folder' }));

    expect(screen.getByLabelText('Path')).toHaveValue('/media');
    expect(screen.queryByRole('button', { name: 'Use this folder' })).not.toBeInTheDocument();
  });

  it('is hidden when closed', () => {
    render(<AddLibraryDialog isOpen={false} onClose={vi.fn()} onCreated={vi.fn()} />);

    expect(screen.queryByLabelText('Add a library')).not.toBeInTheDocument();
  });

  it('opens on every type of library, saying what each is for, and nothing to add yet', () => {
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={vi.fn()} />);

    const types = screen.getByRole('group', { name: 'Which type of library to add' });

    for (const name of [
      'Movies',
      'Shows',
      'Anime',
      'Music',
      'Books',
      'Audiobooks',
      'Manga',
      'Custom',
    ]) {
      expect(screen.getByRole('button', { name })).toBeInTheDocument();
    }

    expect(types).toHaveTextContent('Albums and songs, read from their tags.');
    expect(screen.queryByRole('button', { name: 'Add library' })).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
  });

  it('names the library after the type chosen, until somebody names it themselves', async () => {
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={vi.fn()} />);

    await chooseType(actor, 'Music');

    expect(screen.getByLabelText('Name')).toHaveValue('Music');

    await actor.click(screen.getByRole('button', { name: 'Back' }));
    await chooseType(actor, 'Shows');

    expect(screen.getByLabelText('Name')).toHaveValue('Shows');

    await fillForm(actor);
    await actor.click(screen.getByRole('button', { name: 'Back' }));
    await chooseType(actor, 'Anime');

    expect(screen.getByLabelText('Name')).toHaveValue('Films');
  });

  it('offers nothing to add until the folder is given, and says so once it is left empty', async () => {
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={vi.fn()} />);

    await chooseType(actor, 'Movies');

    expect(screen.getByRole('button', { name: 'Add library' })).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await actor.click(screen.getByLabelText('Path'));
    await actor.tab();

    expect(
      await screen.findByText('Enter the path to this library on the server running Valence.'),
    ).toBeInTheDocument();

    await actor.type(screen.getByLabelText('Path'), '/media/films');

    expect(screen.getByRole('button', { name: 'Add library' })).toBeEnabled();
    expect(createLibraryMock).not.toHaveBeenCalled();
  });

  it('does not flag the name a custom type starts without until it is left empty', async () => {
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={vi.fn()} />);

    await chooseType(actor, 'Custom');

    expect(screen.getByLabelText('Name')).toHaveValue('');
    expect(screen.queryByText('Enter a name for this library.')).not.toBeInTheDocument();

    await actor.tab();

    expect(await screen.findByText('Enter a name for this library.')).toBeInTheDocument();
  });

  it('creates the library and reports it', async () => {
    const onCreated = vi.fn();
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={onCreated} />);

    await chooseType(actor, 'Movies');
    await fillForm(actor);
    await actor.click(screen.getByRole('button', { name: 'Add library' }));

    await waitFor(() => {
      expect(createLibraryMock).toHaveBeenCalledWith({
        name: 'Films',
        kind: 'movies',
        path: '/media/films',
      });
    });

    expect(onCreated).toHaveBeenCalledWith(films);
  });

  it('adds anime as a library of its own kind', async () => {
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={vi.fn()} />);

    await chooseType(actor, 'Anime');
    await fillForm(actor);
    await actor.click(screen.getByRole('button', { name: 'Add library' }));

    await waitFor(() => {
      expect(createLibraryMock).toHaveBeenCalledWith({
        name: 'Films',
        kind: 'anime',
        path: '/media/films',
      });
    });
  });

  it('adds manga as a library of books under its own name', async () => {
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={vi.fn()} />);

    await chooseType(actor, 'Manga');
    await fillForm(actor);
    await actor.click(screen.getByRole('button', { name: 'Add library' }));

    await waitFor(() => {
      expect(createLibraryMock).toHaveBeenCalledWith({
        name: 'Films',
        kind: 'books',
        flavour: 'Manga',
        path: '/media/films',
      });
    });
  });

  it('adds a custom type, read like one of the built-in kinds', async () => {
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={vi.fn()} />);

    await chooseType(actor, 'Custom');

    expect(screen.getByLabelText('Name')).toHaveValue('');

    await actor.type(screen.getByLabelText('Media type'), '  Documentaries ');
    await actor.click(screen.getByRole('combobox', { name: 'Based on' }));
    await actor.click(await screen.findByRole('option', { name: 'Films' }));
    await fillForm(actor);
    await actor.click(screen.getByRole('button', { name: 'Add library' }));

    await waitFor(() => {
      expect(createLibraryMock).toHaveBeenCalledWith({
        name: 'Films',
        kind: 'movies',
        flavour: 'Documentaries',
        path: '/media/films',
      });
    });
  });

  it('asks for a media type before a custom library can be added', async () => {
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={vi.fn()} />);

    await chooseType(actor, 'Custom');
    await fillForm(actor);

    expect(screen.getByRole('button', { name: 'Add library' })).toBeDisabled();

    await actor.click(screen.getByLabelText('Media type'));
    await actor.tab();

    expect(await screen.findByText('Enter a media type.')).toBeInTheDocument();
    expect(createLibraryMock).not.toHaveBeenCalled();
  });

  it('offers no type name until the type is custom', async () => {
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={vi.fn()} />);

    await chooseType(actor, 'Shows');

    expect(screen.queryByLabelText('Media type')).not.toBeInTheDocument();
  });

  it('shows the server error and keeps the dialog open', async () => {
    createLibraryMock.mockRejectedValue(new Error('The path is not a readable directory.'));
    const onCreated = vi.fn();
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={vi.fn()} onCreated={onCreated} />);

    await chooseType(actor, 'Movies');
    await fillForm(actor);
    await actor.click(screen.getByRole('button', { name: 'Add library' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('not a readable directory');
    expect(onCreated).not.toHaveBeenCalled();
  });

  it('closes from the cross, starting again from the types next time, with no cancel', async () => {
    const onClose = vi.fn();
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(<AddLibraryDialog isOpen onClose={onClose} onCreated={vi.fn()} />);

    await chooseType(actor, 'Movies');
    await fillForm(actor);

    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();

    await actor.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.getByRole('group', { name: 'Which type of library to add' })).toBeInTheDocument();

    await chooseType(actor, 'Movies');

    expect(screen.getByLabelText('Path')).toHaveValue('');
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AddLibraryDialog.displayName).toBe('AddLibraryDialog');
  });
});
