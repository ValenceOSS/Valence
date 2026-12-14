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
    { id: '00000000-0000-4000-8000-0000000000b2', name: 'Music', kind: 'music' },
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

    await userEvent.click(await screen.findByRole('button', { name: 'Dark' }));

    await waitFor(() => {
      expect(changeWatchingProfile).toHaveBeenCalledWith(expect.anything(), {
        discordPresence: { ...DEFAULT_DISCORD_PRESENCE, logo: 'dark' },
      });
    });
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

  it('lists only film and TV libraries to keep off Discord, and keeps one off when asked', async () => {
    renderInAnAddress(<DiscordSettings />);

    const films = await screen.findByRole('switch', { name: 'Feature films' });

    expect(screen.queryAllByRole('switch', { name: 'Music' })).toHaveLength(1);

    await userEvent.click(films);

    await waitFor(() => {
      expect(changeWatchingProfile).toHaveBeenCalledWith(expect.anything(), {
        discordPresence: { ...DEFAULT_DISCORD_PRESENCE, hiddenLibraryIds: [FILMS] },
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
