import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { ProfilesPanel } from './ProfilesPanel';
import type { Library } from '@ValenceContracts/schemas/Library';
import type { QualityProfile } from '@ValenceContracts/schemas/QualityProfile';
import type * as Profiles from '@ValenceClient/requests/fetchProfiles';
import { aQualityProfile } from '@ValenceScreens/testing/aQualityProfile';

const fetchProfiles = vi.fn<typeof Profiles.fetchProfiles>();
const removeProfile = vi.fn<typeof Profiles.removeProfile>();
const reorderProfiles = vi.fn<typeof Profiles.reorderProfiles>();
const fetchLibraries = vi.fn<() => Promise<Library[]>>();

vi.mock('@ValenceClient/requests/fetchProfiles', () => ({
  fetchProfiles: () => fetchProfiles(),
  removeProfile: (id: string) => removeProfile(id),
  reorderProfiles: (ids: readonly string[]) => reorderProfiles(ids),
  addProfile: vi.fn(),
  changeProfile: vi.fn(),
}));

vi.mock('@ValenceClient/library/fetchLibrary', async (actual) => ({
  ...(await actual<object>()),
  fetchLibraries: () => fetchLibraries(),
}));

const HD = aQualityProfile({
  qualities: ['bluray-1080p'],
  libraryIds: ['films', 'gone'],
});

const LOSSLESS: QualityProfile = {
  ...HD,
  id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  name: 'Lossless',
  kind: 'music',
  musicQualities: ['flac'],
  libraryIds: [],
};

beforeEach(() => {
  fetchProfiles.mockReset().mockResolvedValue([HD, LOSSLESS]);
  removeProfile.mockReset().mockResolvedValue(null);
  reorderProfiles.mockReset().mockResolvedValue({ value: [], refusal: null });
  fetchLibraries.mockReset().mockResolvedValue([
    {
      id: 'films',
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
    },
  ]);
});

/**
 * The row naming a profile.
 */
const rowOf = (name: string) =>
  screen.getAllByRole('row').find((row) => row.textContent.includes(name)) ?? document.body;

describe('ProfilesPanel', () => {
  it('lists each profile, what it takes, and the libraries it is for', async () => {
    renderInAnAddress(<ProfilesPanel />);

    await screen.findByText('HD');

    await waitFor(() => {
      expect(within(rowOf('HD')).getByText('Films, A deleted library')).toBeInTheDocument();
    });
    expect(within(rowOf('HD')).getByText('Blu-ray 1080p')).toBeInTheDocument();
  });

  it('says which profile is used when no quality is chosen', async () => {
    fetchProfiles.mockResolvedValue([{ ...HD, isFallback: true }, LOSSLESS]);
    renderInAnAddress(<ProfilesPanel />);

    await screen.findByText('HD');

    expect(within(rowOf('HD')).getByText('Used when no quality is chosen')).toBeInTheDocument();
    expect(within(rowOf('Lossless')).queryByText('Used when no quality is chosen')).toBeNull();
  });

  it('shows every kind at first, and one kind behind its own choice', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<ProfilesPanel />);

    expect(await screen.findByText('HD')).toBeInTheDocument();
    expect(screen.getByText('Lossless')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Which profiles to show' }));
    await user.click(await screen.findByRole('menuitemradio', { name: 'Music' }));

    expect(await screen.findByText('Lossless')).toBeInTheDocument();
    expect(within(rowOf('Lossless')).queryByText('Every library')).not.toBeInTheDocument();
    expect(screen.queryByText('HD')).not.toBeInTheDocument();
  });

  it('shows music as the one profile every music request uses, to change but not move or forget', async () => {
    const user = userEvent.setup();

    fetchProfiles.mockResolvedValue([
      HD,
      { ...LOSSLESS, id: '00000000-0000-4000-8000-0000000000a1', name: 'MP3 320' },
      { ...LOSSLESS, isFallback: true },
    ]);
    renderInAnAddress(<ProfilesPanel />);

    expect(await screen.findByText('Lossless')).toBeInTheDocument();
    expect(screen.queryByText('MP3 320')).not.toBeInTheDocument();
    expect(within(rowOf('Lossless')).queryByText('Used when no quality is chosen')).toBeNull();

    await user.click(await screen.findByRole('button', { name: 'Actions for Lossless' }));

    expect(await screen.findByRole('menuitem', { name: /Change/ })).toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Forget/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('menuitem', { name: /Move/ })).not.toBeInTheDocument();
  });

  it('opens the dialog to add a profile, and to change one', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<ProfilesPanel />);

    await user.click(screen.getByRole('button', { name: 'Add quality profile' }));

    expect(await screen.findByText(/Every release a search finds is checked/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await user.click(await screen.findByRole('button', { name: 'Actions for HD' }));
    await user.click(await screen.findByRole('menuitem', { name: /Change/ }));

    expect(await screen.findByRole('dialog', { name: 'HD' })).toBeInTheDocument();
  });

  it('moves a profile up among those of its kind, and offers no move past the end', async () => {
    const user = userEvent.setup();
    const UHD: QualityProfile = { ...HD, id: '7c9e6679-7425-40de-944b-e07fc1f90ae8', name: 'UHD' };

    fetchProfiles.mockResolvedValue([HD, LOSSLESS, UHD]);
    renderInAnAddress(<ProfilesPanel />);

    await user.click(await screen.findByRole('button', { name: 'Actions for HD' }));

    expect(screen.queryByRole('menuitem', { name: /Move up/ })).toBeNull();

    await user.keyboard('{Escape}');
    await user.click(await screen.findByRole('button', { name: 'Actions for UHD' }));
    await user.click(await screen.findByRole('menuitem', { name: /Move up/ }));

    await waitFor(() => {
      expect(reorderProfiles).toHaveBeenCalledWith([UHD.id, LOSSLESS.id, HD.id]);
    });
  });

  it('says no request is judged by these profiles where every library hands off', async () => {
    fetchLibraries.mockResolvedValue([
      {
        id: 'films',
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
        fulfilment: {
          appId: '3fa85f64-5717-4562-b3fc-2c963f66afa6',
          rootFolderPath: '/movies',
          qualityProfileId: 1,
          metadataProfileId: null,
          searchesOnAdd: true,
        },
      },
    ]);

    renderInAnAddress(<ProfilesPanel />);

    expect(await screen.findByText(/hands them to a connected app/)).toBeInTheDocument();
  });

  it('tries a profile on a search of the indexers', async () => {
    const user = userEvent.setup();

    renderInAnAddress(<ProfilesPanel />);

    await user.click(await screen.findByRole('button', { name: 'Actions for HD' }));
    await user.click(await screen.findByRole('menuitem', { name: /Try it/ }));

    expect(await screen.findByRole('dialog', { name: 'Try HD' })).toBeInTheDocument();
  });

  it('removes a profile once that is confirmed, saying why where it could not', async () => {
    removeProfile.mockResolvedValueOnce({ message: 'Requests are turned off.' });

    const user = userEvent.setup();

    renderInAnAddress(<ProfilesPanel />);

    await user.click(await screen.findByRole('button', { name: 'Actions for HD' }));
    await user.click(await screen.findByRole('menuitem', { name: /Remove/ }));
    await user.click(await screen.findByRole('button', { name: 'Remove' }));

    expect(removeProfile).toHaveBeenCalledWith(HD.id);
    expect(await screen.findByRole('alert')).toHaveTextContent('Requests are turned off.');

    await user.click(screen.getByRole('button', { name: 'Actions for HD' }));
    await user.click(await screen.findByRole('menuitem', { name: /Remove/ }));
    await user.click(await screen.findByRole('button', { name: 'Cancel' }));

    expect(removeProfile).toHaveBeenCalledTimes(1);
  });

  it('says it could not read the profiles, and tries again', async () => {
    fetchProfiles.mockRejectedValue(new Error('offline'));

    const user = userEvent.setup();

    renderInAnAddress(<ProfilesPanel />);

    await user.click(await screen.findByRole('button', { name: /try again/i }));

    expect(fetchProfiles).toHaveBeenCalledTimes(2);
  });

  it('says it is reading, and what to do while there are none', async () => {
    let answer: (profiles: QualityProfile[]) => void = () => undefined;

    fetchProfiles.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    renderInAnAddress(<ProfilesPanel />);

    expect(screen.getByRole('status', { name: 'Loading profiles' })).toBeInTheDocument();

    answer([]);

    expect(await screen.findByText('No profiles yet.')).toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ProfilesPanel.displayName).toBe('ProfilesPanel');
  });
});
