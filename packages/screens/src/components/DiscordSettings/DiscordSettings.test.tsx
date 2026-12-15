import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { aViewerProfile } from '@ValenceClient/testing/aViewerProfile';
import { notify } from '@ValenceUI/notify';
import { DiscordSettings } from './DiscordSettings';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { ProfileChange } from '@ValenceClient/profiles/ProfileChange';
import type * as Notify from '@ValenceUI/notify';

type ProfileList = { profiles: ViewerProfile[]; chosenProfileId: string | null };

const fetchLibraries = vi.hoisted(() => vi.fn());
const fetchProfileList = vi.hoisted(() => vi.fn<() => Promise<ProfileList>>());
const changeWatchingProfile = vi.hoisted(() =>
  vi.fn<(profile: ViewerProfile, change: ProfileChange) => Promise<boolean>>(),
);

vi.mock('@ValenceClient/library/fetchLibrary', () => ({ fetchLibraries }));

vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList }));

vi.mock('@ValenceClient/profiles/changeWatchingProfile', () => ({ changeWatchingProfile }));

const buildInfo = vi.hoisted(() =>
  vi.fn<() => { version: string; isADevBuild: boolean } | null>(() => null),
);

vi.mock('@ValenceClient/about/theBuildInfo', () => ({ theBuildInfo: buildInfo }));

vi.mock('@ValenceUI/notify', async (importOriginal) => {
  const original = await importOriginal<typeof Notify>();

  return { ...original, notify: { ...original.notify, failed: vi.fn() } };
});

vi.mock(
  '@ValenceScreens/components/DiscordSettings/components/DiscordPreview/useDiscordSamples',
  () => ({
    useDiscordSamples: () => ({ film: null, episode: null, track: null, pickAgain: vi.fn() }),
  }),
);

const FILMS = '00000000-0000-4000-8000-0000000000b1';

const ANIME = '00000000-0000-4000-8000-0000000000b5';

const SHOWN = aViewerProfile({ name: 'Dan', showsWhatIamWatching: true });

/**
 * Makes a profile the one watching.
 *
 * @param profile - The profile.
 */
const watching = (profile: ViewerProfile) => {
  fetchProfileList.mockResolvedValue({ profiles: [profile], chosenProfileId: profile.id });
};

beforeEach(() => {
  fetchLibraries.mockReset().mockResolvedValue([
    { id: FILMS, name: 'Feature films', kind: 'movies' },
    { id: '00000000-0000-4000-8000-0000000000b3', name: 'Short films', kind: 'movies' },
    { id: '00000000-0000-4000-8000-0000000000b4', name: 'Television', kind: 'shows' },
    { id: ANIME, name: 'Cartoons', kind: 'anime' },
    { id: '00000000-0000-4000-8000-0000000000b2', name: 'Songs', kind: 'music' },
  ]);
  fetchProfileList.mockReset();
  watching(SHOWN);
  changeWatchingProfile.mockReset().mockResolvedValue(true);
  vi.mocked(notify.failed).mockReset();
});

describe('DiscordSettings', () => {
  it('offers only the one switch while the profile watching shows nothing on Discord', async () => {
    watching({ ...SHOWN, showsWhatIamWatching: false });

    renderInAnAddress(<DiscordSettings />);

    const shown = screen.getByRole('switch', { name: 'Show what I’m playing on Discord' });

    await waitFor(() => {
      expect(shown).toBeEnabled();
    });

    expect(shown).not.toBeChecked();
    expect(screen.queryByText('Status')).not.toBeInTheDocument();
    expect(screen.queryByText('Preview')).not.toBeInTheDocument();
  });

  it('cannot be switched on until the profile watching has been read', () => {
    fetchProfileList.mockReturnValue(new Promise<ProfileList>(() => {}));

    renderInAnAddress(<DiscordSettings />);

    expect(screen.getByRole('switch', { name: 'Show what I’m playing on Discord' })).toBeDisabled();
  });

  it('shows the preview and every setting once the profile watching shows on Discord', async () => {
    renderInAnAddress(<DiscordSettings />);

    expect(await screen.findByText('Preview')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('While paused')).toBeInTheDocument();
  });

  it('keeps turning it on the moment the switch is pressed', async () => {
    watching({ ...SHOWN, showsWhatIamWatching: false });

    renderInAnAddress(<DiscordSettings />);

    const shown = screen.getByRole('switch', { name: 'Show what I’m playing on Discord' });

    await waitFor(() => {
      expect(shown).toBeEnabled();
    });
    await userEvent.click(shown);

    await waitFor(() => {
      expect(changeWatchingProfile).toHaveBeenCalledWith(
        expect.objectContaining({ id: SHOWN.id, showsWhatIamWatching: true }),
        { showsWhatIamWatching: true },
      );
    });
  });

  it('keeps each choice of how it looks the moment it is made', async () => {
    renderInAnAddress(<DiscordSettings />);

    await userEvent.click(await screen.findByRole('radio', { name: 'Dark' }));

    await waitFor(() => {
      expect(changeWatchingProfile).toHaveBeenCalledWith(expect.anything(), {
        discordPresence: { ...DEFAULT_DISCORD_PRESENCE, logo: 'dark' },
      });
    });
  });

  it('offers only the release logos outside a dev build', async () => {
    renderInAnAddress(<DiscordSettings />);

    expect(await screen.findByRole('radio', { name: 'Dark' })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: 'Dev dark' })).not.toBeInTheDocument();
  });

  it('offers the dev logos besides in a dev build, and keeps the choice of a release one', async () => {
    buildInfo.mockReturnValue({ version: '1.0.0-dev', isADevBuild: true });

    renderInAnAddress(<DiscordSettings />);

    expect(await screen.findByRole('radio', { name: 'Dev light' })).toBeChecked();

    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));

    await waitFor(() => {
      expect(changeWatchingProfile).toHaveBeenCalledWith(expect.anything(), {
        discordPresence: { ...DEFAULT_DISCORD_PRESENCE, logo: 'dark', showsDevLogo: false },
      });
    });

    buildInfo.mockReturnValue(null);
  });

  it('keeps a switch of how it looks the moment it is pressed', async () => {
    renderInAnAddress(<DiscordSettings />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Artwork' }));

    await waitFor(() => {
      expect(changeWatchingProfile).toHaveBeenCalledWith(expect.anything(), {
        discordPresence: { ...DEFAULT_DISCORD_PRESENCE, showsArtwork: false },
      });
    });
  });

  it('has a switch for each kind of library there is, and no library of its own', async () => {
    renderInAnAddress(<DiscordSettings />);

    for (const kind of ['Films', 'Shows', 'Anime', 'Music']) {
      expect(await screen.findByRole('switch', { name: kind })).toBeChecked();
    }

    expect(screen.queryByRole('switch', { name: 'Feature films' })).not.toBeInTheDocument();
  });

  it('leaves out a kind there is no library of', async () => {
    fetchLibraries.mockResolvedValue([{ id: FILMS, name: 'Feature films', kind: 'movies' }]);

    renderInAnAddress(<DiscordSettings />);

    expect(await screen.findByRole('switch', { name: 'Films' })).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Shows' })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Anime' })).not.toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: 'Music' })).not.toBeInTheDocument();
  });

  it('keeps anime with shows until it is set, then sets it on its own', async () => {
    watching({
      ...SHOWN,
      discordPresence: { ...DEFAULT_DISCORD_PRESENCE, sharesShows: false },
    });

    renderInAnAddress(<DiscordSettings />);

    const anime = await screen.findByRole('switch', { name: 'Anime' });

    expect(anime).not.toBeChecked();

    await userEvent.click(anime);

    await waitFor(() => {
      expect(changeWatchingProfile).toHaveBeenCalledWith(expect.anything(), {
        discordPresence: { ...DEFAULT_DISCORD_PRESENCE, sharesShows: false, sharesAnime: true },
      });
    });
  });

  it('lists a library kept private before, so it can be let back on', async () => {
    watching({
      ...SHOWN,
      discordPresence: { ...DEFAULT_DISCORD_PRESENCE, hiddenLibraryIds: [FILMS] },
    });

    renderInAnAddress(<DiscordSettings />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Feature films' }));

    await waitFor(() => {
      expect(changeWatchingProfile).toHaveBeenCalledWith(expect.anything(), {
        discordPresence: DEFAULT_DISCORD_PRESENCE,
      });
    });
  });

  it('says so where the change was not kept', async () => {
    changeWatchingProfile.mockResolvedValue(false);

    renderInAnAddress(<DiscordSettings />);

    await userEvent.click(await screen.findByRole('switch', { name: 'Artwork' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('Couldn’t save your changes.');
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(DiscordSettings.displayName).toBe('DiscordSettings');
  });
});
