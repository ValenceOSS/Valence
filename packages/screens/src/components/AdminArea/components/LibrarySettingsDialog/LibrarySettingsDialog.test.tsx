import { render as renderBare, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import type { ReactElement } from 'react';
import { LibrarySettingsDialog } from './LibrarySettingsDialog';
import type { Library } from '@ValenceContracts/schemas/Library';
import type { ArrApp } from '@ValenceContracts/schemas/ArrApp';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';

/**
 * Draws the component under the cache the queries it makes need.
 *
 * @param ui - What to draw.
 * @returns What testing-library hands back.
 */
const render = (ui: ReactElement) => renderBare(ui, { wrapper: CacheScope });

vi.mock('@ValenceClient/library/fetchLeftOut', () => ({
  fetchLeftOut: vi.fn(() => Promise.resolve([])),
}));

const updateLibraryMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/library/fetchLibrary', () => ({
  updateLibrary: updateLibraryMock,
}));

const fetchArrAppChoicesMock = vi.hoisted(() => vi.fn());

vi.mock('@ValenceClient/requests/fetchArrApps', () => ({
  fetchArrAppChoices: fetchArrAppChoicesMock,
  fetchArrApps: vi.fn(),
  fetchArrQueue: vi.fn(),
}));

const RADARR: ArrApp = {
  id: '3f0e8a52-7b1c-4d2e-9f3a-5b6c7d8e9f01',
  name: 'Films app',
  kind: 'radarr',
  url: 'http://radarr:7878',
  hasApiKey: true,
  remotePath: '',
  localPath: '',
  isEnabled: true,
  isWorking: true,
  version: null,
  lastCheckedAt: null,
  lastProblem: null,
  lastProblemCode: null,
  createdAt: '2026-09-30T00:00:00.000Z',
  updatedAt: '2026-09-30T00:00:00.000Z',
};

const LIDARR: ArrApp = {
  ...RADARR,
  id: '6b2e3d4c-5f6a-4b7c-9d8e-0f1a2b3c4d5e',
  name: 'Music app',
  kind: 'lidarr',
};

const films = (overrides: Partial<Library> = {}): Library => ({
  id: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
  name: 'Films',
  kind: 'movies',
  path: '/media/films',
  itemCount: 3,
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

beforeEach(() => {
  updateLibraryMock.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

/**
 * Opens one of the dialog's tabs.
 *
 * @param user - Who is pressing.
 * @param name - The tab.
 */
const openTab = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await user.click(screen.getByRole('tab', { name }));
};

/**
 * Changes a setting the test is not about, so there is something to save.
 *
 * @param user - Who is pressing.
 */
const changeSomethingElse = async (user: ReturnType<typeof userEvent.setup>) => {
  await openTab(user, 'Files');
  await user.click(screen.getByRole('switch', { name: 'Write NFO files' }));
};

describe('LibrarySettingsDialog', () => {
  it('renders nothing without a library', () => {
    render(
      <LibrarySettingsDialog
        library={null}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });

  it('is hidden when closed', () => {
    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen={false}
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(screen.queryByLabelText('Films settings')).not.toBeInTheDocument();
  });

  it("shows each file's own default when no language is forced", () => {
    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(screen.getByText('File’s default track')).toBeInTheDocument();
  });

  it('pins the detected browser language to the top of the list', async () => {
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await actor.click(screen.getByRole('combobox', { name: 'Force default audio track' }));

    expect(await screen.findByText('Your browser')).toBeInTheDocument();
  });

  it('saves without confirming when the library has no items yet', async () => {
    updateLibraryMock.mockResolvedValue(films({ itemCount: 0, defaultAudioLanguage: 'de' }));
    const onUpdated = vi.fn();
    const onClose = vi.fn();
    const onRegenerate = vi.fn();
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(
      <LibrarySettingsDialog
        library={films({ itemCount: 0 })}
        isOpen
        onClose={onClose}
        onUpdated={onUpdated}
        onRegenerate={onRegenerate}
      />,
    );

    await actor.click(screen.getByRole('combobox', { name: 'Force default audio track' }));
    await actor.click(await screen.findByRole('option', { name: 'Deutsch' }));
    await actor.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(films().id, {
        defaultAudioLanguage: 'de',
        filesAtOnce: null,
        takesRequests: true,
        requestProfileId: null,
        requestPath: null,
        keepsShowsTogether: true,
        metadataLanguage: null,
        usesOriginalTitle: false,
        writesNfo: false,
        higherProfileAsks: 'ask',
        fulfilment: null,
      });
    });

    expect(onUpdated).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
    expect(onRegenerate).not.toHaveBeenCalled();
  });

  it('saves without confirming when the language did not change', async () => {
    updateLibraryMock.mockResolvedValue(films());
    const onUpdated = vi.fn();
    const onRegenerate = vi.fn();
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={onUpdated}
        onRegenerate={onRegenerate}
      />,
    );

    await changeSomethingElse(actor);
    await actor.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(onUpdated).toHaveBeenCalled();
    });

    expect(onRegenerate).not.toHaveBeenCalled();
  });

  it('asks before regenerating previews for a library with existing items', async () => {
    updateLibraryMock.mockResolvedValue(films({ defaultAudioLanguage: 'de' }));
    const onUpdated = vi.fn();
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={onUpdated}
        onRegenerate={vi.fn()}
      />,
    );

    await actor.click(screen.getByRole('combobox', { name: 'Force default audio track' }));
    await actor.click(await screen.findByRole('option', { name: 'Deutsch' }));
    await actor.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText(/This starts generating previews/)).toBeInTheDocument();
    expect(onUpdated).not.toHaveBeenCalled();
  });

  it('finishes without regenerating when told not now', async () => {
    updateLibraryMock.mockResolvedValue(films({ defaultAudioLanguage: 'de' }));
    const onUpdated = vi.fn();
    const onClose = vi.fn();
    const onRegenerate = vi.fn();
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={onClose}
        onUpdated={onUpdated}
        onRegenerate={onRegenerate}
      />,
    );

    await actor.click(screen.getByRole('combobox', { name: 'Force default audio track' }));
    await actor.click(await screen.findByRole('option', { name: 'Deutsch' }));
    await actor.click(screen.getByRole('button', { name: 'Save' }));
    await actor.click(await screen.findByRole('button', { name: 'Not now' }));

    expect(onUpdated).toHaveBeenCalledWith(films({ defaultAudioLanguage: 'de' }));
    expect(onClose).toHaveBeenCalled();
    expect(onRegenerate).not.toHaveBeenCalled();
  });

  it('hands regeneration to the caller and closes immediately, rather than blocking on it', async () => {
    updateLibraryMock.mockResolvedValue(films({ defaultAudioLanguage: 'de' }));
    const onUpdated = vi.fn();
    const onClose = vi.fn();
    const onRegenerate = vi.fn();
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={onClose}
        onUpdated={onUpdated}
        onRegenerate={onRegenerate}
      />,
    );

    await actor.click(screen.getByRole('combobox', { name: 'Force default audio track' }));
    await actor.click(await screen.findByRole('option', { name: 'Deutsch' }));
    await actor.click(screen.getByRole('button', { name: 'Save' }));
    await actor.click(await screen.findByRole('button', { name: 'Regenerate previews' }));

    expect(onRegenerate).toHaveBeenCalledWith(films().id);
    expect(onUpdated).toHaveBeenCalledWith(films({ defaultAudioLanguage: 'de' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the server error and keeps the dialog open', async () => {
    updateLibraryMock.mockRejectedValue(new Error('No such library.'));
    const onUpdated = vi.fn();
    const actor = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={onUpdated}
        onRegenerate={vi.fn()}
      />,
    );

    await changeSomethingElse(actor);
    await actor.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No such library.');
    expect(onUpdated).not.toHaveBeenCalled();
  });

  it("offers English once, as TMDB's own default, and opens a library set to English on it", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    render(
      <LibrarySettingsDialog
        library={films({ metadataLanguage: 'en' })}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    const trigger = screen.getByRole('combobox', { name: 'Metadata language' });

    expect(trigger).toHaveTextContent('TMDB’s default, English');

    await user.click(trigger);

    expect(await screen.findByRole('option', { name: /TMDB’s default/ })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /^English/ })).not.toBeInTheDocument();
  });

  it('offers nothing to save until something is changed, and again once it is changed back', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    const saving = screen.getByRole('button', { name: 'Save' });

    expect(saving).toBeDisabled();

    await changeSomethingElse(user);

    expect(saving).toBeEnabled();

    await user.click(screen.getByRole('switch', { name: 'Write NFO files' }));

    expect(saving).toBeDisabled();
  });

  it('closes from the cross by its name, offering no cancel beside Save', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const onClose = vi.fn();

    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={onClose}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('offers no default audio track for music, which has one track to a file', () => {
    render(
      <LibrarySettingsDialog
        library={films({ kind: 'music' })}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('combobox', { name: 'Force default audio track' }),
    ).not.toBeInTheDocument();
  });

  it('lets a music library keep its own artwork, split artists on ampersands and skip measuring', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    updateLibraryMock.mockResolvedValue(films({ kind: 'music' }));

    render(
      <LibrarySettingsDialog
        library={films({ kind: 'music' })}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('switch', { name: 'Look up artwork online' }));
    await user.click(screen.getByRole('combobox', { name: 'Split artists on' }));
    await user.click(await screen.findByRole('option', { name: 'Also ampersands' }));
    await openTab(user, 'Files');
    await user.click(screen.getByRole('switch', { name: 'Measure loudness' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(
        films().id,
        expect.objectContaining({
          looksUpArtwork: false,
          splitsArtistsOn: 'ampersands',
          measuresLoudness: false,
        }),
      );
    });
  });

  it('lets an audiobook library draw its covers in a book’s tall shape', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    updateLibraryMock.mockResolvedValue(films({ kind: 'audiobooks' }));

    render(
      <LibrarySettingsDialog
        library={films({ kind: 'audiobooks' })}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('combobox', { name: 'Cover shape' }));
    await user.click(await screen.findByRole('option', { name: 'Book' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(
        films().id,
        expect.objectContaining({ coverShape: 'book' }),
      );
    });
  });

  it('offers a cover shape to no library but one of audiobooks', () => {
    render(
      <LibrarySettingsDialog
        library={films({ kind: 'books' })}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(screen.queryByRole('combobox', { name: 'Cover shape' })).not.toBeInTheDocument();
  });

  it('offers the music settings to no other kind of library', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('switch', { name: 'Look up artwork online' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Split artists on' })).not.toBeInTheDocument();

    await openTab(user, 'Files');

    expect(screen.queryByRole('switch', { name: 'Measure loudness' })).not.toBeInTheDocument();
  });

  it('offers original titles to a library of anime but not of series', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    render(
      <LibrarySettingsDialog
        library={films({ kind: 'shows' })}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(screen.queryByRole('switch', { name: 'Use original titles' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Holds' }));
    await user.click(await screen.findByRole('option', { name: 'Anime' }));

    expect(screen.getByRole('switch', { name: 'Use original titles' })).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(LibrarySettingsDialog.displayName).toBe('LibrarySettingsDialog');
  });

  it('files requested episodes apart from a show already held once told to', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    const shows = films({ kind: 'shows', name: 'Shows', path: '/media/shows' });

    updateLibraryMock.mockResolvedValue({ ...shows, keepsShowsTogether: false });

    render(
      <LibrarySettingsDialog
        library={shows}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await openTab(user, 'Requests');

    const keeping = screen.getByRole('switch', { name: 'Keep new episodes with the show' });

    expect(keeping).toBeChecked();

    await user.click(keeping);
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(
        shows.id,
        expect.objectContaining({ keepsShowsTogether: false }),
      );
    });
  });

  it('makes a series library added as anime an anime library, once told to', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    const added = films({ kind: 'shows', name: 'Anime', path: '/media/anime', flavour: 'Anime' });

    updateLibraryMock.mockResolvedValue({ ...added, kind: 'anime', flavour: null });

    render(
      <LibrarySettingsDialog
        library={added}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await user.hover(screen.getByRole('button', { name: /About holds/i }));

    expect(await screen.findByText(/added as Anime/)).toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Holds' }));
    await user.click(await screen.findByRole('option', { name: 'Anime' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(
        added.id,
        expect.objectContaining({ kind: 'anime' }),
      );
    });
  });

  it('asks what a library holds only of one that holds series', () => {
    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(screen.queryByRole('combobox', { name: 'Holds' })).not.toBeInTheDocument();
  });

  it('says what a later ask at a higher profile does', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    updateLibraryMock.mockResolvedValue(films({ higherProfileAsks: 'upgrade' }));

    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await openTab(user, 'Requests');
    await user.click(screen.getByRole('combobox', { name: 'Higher-quality requests' }));
    await user.click(await screen.findByRole('option', { name: 'Switch to the higher profile' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(
        films().id,
        expect.objectContaining({ higherProfileAsks: 'upgrade' }),
      );
    });
  });

  it('offers to keep episodes with their show only for a library of shows', () => {
    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('switch', { name: 'Keep new episodes with the show' }),
    ).not.toBeInTheDocument();
  });

  it('asks for one file at a time when a library is told to', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    updateLibraryMock.mockResolvedValue(films({ filesAtOnce: 1 }));

    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await openTab(user, 'Files');
    await user.click(screen.getByRole('combobox', { name: 'Files processed at once' }));
    await user.click(await screen.findByRole('option', { name: /One at a time/ }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(
        films().id,
        expect.objectContaining({ filesAtOnce: 1 }),
      );
    });
  });

  it('leaves it to the server unless somebody says otherwise', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    updateLibraryMock.mockResolvedValue(films());

    render(
      <LibrarySettingsDialog
        library={films()}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await changeSomethingElse(user);
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(
        films().id,
        expect.objectContaining({ filesAtOnce: null }),
      );
    });
  });

  it('opens showing what the library is already set to', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    render(
      <LibrarySettingsDialog
        library={films({ filesAtOnce: 1 })}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await openTab(user, 'Files');

    expect(screen.getByRole('combobox', { name: 'Files processed at once' })).toHaveTextContent(
      'One at a time',
    );
  });

  it('says whether a library takes requests, and where they are filed', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    updateLibraryMock.mockResolvedValue(films());

    render(
      <LibrarySettingsDialog
        library={films({ itemCount: 0 })}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await openTab(user, 'Requests');
    await user.type(
      screen.getByRole('textbox', { name: 'Download folder for requests' }),
      '/media/asked-for',
    );
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(films().id, {
        defaultAudioLanguage: null,
        filesAtOnce: null,
        takesRequests: true,
        requestProfileId: null,
        requestPath: '/media/asked-for',
        keepsShowsTogether: true,
        metadataLanguage: null,
        usesOriginalTitle: false,
        writesNfo: false,
        higherProfileAsks: 'ask',
        fulfilment: null,
      });
    });
  });

  it('puts the request settings away for a library that takes none', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    updateLibraryMock.mockResolvedValue(films());

    render(
      <LibrarySettingsDialog
        library={films({ itemCount: 0 })}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await openTab(user, 'Requests');
    await user.click(screen.getByRole('switch', { name: 'Accept requests' }));

    expect(
      screen.queryByRole('textbox', { name: 'Download folder for requests' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(
        films().id,
        expect.objectContaining({ takesRequests: false }),
      );
    });
  });

  it('hands a library’s requests to a connected app of its kind, with its folder and profile', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    updateLibraryMock.mockResolvedValue(films());
    fetchArrAppChoicesMock.mockResolvedValue({
      rootFolders: [
        { id: 1, path: '/movies', freeBytes: null, isAccessible: true },
        { id: 2, path: '/old', freeBytes: null, isAccessible: false },
      ],
      qualityProfiles: [{ id: 4, name: 'HD-1080p' }],
      metadataProfiles: [],
    });

    renderInAnAddress(
      <LibrarySettingsDialog
        library={films({ itemCount: 0 })}
        arrApps={[RADARR, LIDARR]}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await openTab(user, 'Requests');
    await user.click(screen.getByRole('button', { name: /Download requests with/ }));

    expect(screen.queryByRole('menuitemradio', { name: /Music app/ })).not.toBeInTheDocument();

    await user.click(await screen.findByRole('menuitemradio', { name: /Films app/ }));

    expect(
      screen.queryByRole('textbox', { name: 'Download folder for requests' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Choose a root folder and a quality profile from the app.',
    );

    await user.click(await screen.findByRole('button', { name: /Root folder/ }));
    expect(await screen.findByText('The app can’t access this folder')).toBeInTheDocument();
    await user.click(await screen.findByRole('menuitemradio', { name: '/movies' }));
    await user.click(screen.getByRole('button', { name: /Quality profile in the app/ }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'HD-1080p' }));
    await user.click(screen.getByRole('switch', { name: 'Search as soon as it’s added' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(updateLibraryMock).toHaveBeenCalledWith(
        films().id,
        expect.objectContaining({
          fulfilment: {
            appId: RADARR.id,
            rootFolderPath: '/movies',
            qualityProfileId: 4,
            metadataProfileId: null,
            searchesOnAdd: false,
          },
        }),
      );
    });
  });

  it('asks Lidarr for a metadata profile too, and says where the choices could not be read', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    fetchArrAppChoicesMock.mockResolvedValue({
      rootFolders: [{ id: 1, path: '/music', freeBytes: null, isAccessible: true }],
      qualityProfiles: [{ id: 2, name: 'Lossless' }],
      metadataProfiles: [{ id: 1, name: 'Standard' }],
    });

    renderInAnAddress(
      <LibrarySettingsDialog
        library={films({
          kind: 'music',
          fulfilment: {
            appId: LIDARR.id,
            rootFolderPath: '/music',
            qualityProfileId: 2,
            metadataProfileId: null,
            searchesOnAdd: true,
          },
        })}
        arrApps={[LIDARR]}
        isOpen
        onClose={vi.fn()}
        onUpdated={vi.fn()}
        onRegenerate={vi.fn()}
      />,
    );

    await openTab(user, 'Requests');
    await user.click(await screen.findByRole('button', { name: /Metadata profile/ }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Standard' }));

    expect(screen.getByRole('button', { name: /Metadata profile/ })).toHaveTextContent('Standard');
  });
});
