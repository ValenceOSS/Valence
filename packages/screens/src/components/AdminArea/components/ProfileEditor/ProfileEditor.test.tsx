import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { ProfileEditor } from './ProfileEditor';
import type { Library } from '@ValenceContracts/schemas/Library';
import type { QualityProfile } from '@ValenceContracts/schemas/QualityProfile';
import type * as Profiles from '@ValenceClient/requests/fetchProfiles';
import { aQualityProfile } from '@ValenceScreens/testing/aQualityProfile';

const addProfile = vi.fn<typeof Profiles.addProfile>();
const changeProfile = vi.fn<typeof Profiles.changeProfile>();
const fetchProfiles = vi.fn<typeof Profiles.fetchProfiles>(() => Promise.resolve([]));
const fetchLibraries = vi.fn<() => Promise<Library[]>>();

vi.mock('@ValenceClient/requests/fetchProfiles', () => ({
  addProfile: (...given: Parameters<typeof Profiles.addProfile>) => addProfile(...given),
  changeProfile: (...given: Parameters<typeof Profiles.changeProfile>) => changeProfile(...given),
  fetchProfiles: () => fetchProfiles(),
}));

vi.mock('@ValenceClient/admin/fetchRoles', async (actual) => ({
  ...(await actual<object>()),
  fetchRoles: () =>
    Promise.resolve({
      roles: [
        { id: 'trusted', name: 'Trusted', position: 200, permissions: [], color: null },
        { id: 'household', name: 'Household', position: 100, permissions: [], color: null },
      ],
      outOfReach: [],
    }),
}));

vi.mock('@ValenceClient/admin/fetchAccounts', () => ({
  fetchAccounts: () =>
    Promise.resolve([
      { id: 'dan', name: 'Dan', email: 'dan@example.com', roles: [], face: null, profile: null },
    ]),
}));

vi.mock('@ValenceClient/library/fetchLibrary', async (actual) => ({
  ...(await actual<object>()),
  fetchLibraries: () => fetchLibraries(),
}));

const KEPT = aQualityProfile({
  musicQualities: ['flac'],
  largestMb: 8000,
  preferredWords: ['HDR'],
  bannedWords: ['cam'],
});

/**
 * A library of the kind given.
 */
const aLibrary = (id: string, name: string, kind: Library['kind']): Library => ({
  id,
  name,
  kind,
  path: `/media/${id}`,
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
});

beforeEach(() => {
  addProfile.mockReset().mockResolvedValue({ value: KEPT, refusal: null });
  changeProfile.mockReset().mockResolvedValue({ value: KEPT, refusal: null });
  fetchLibraries
    .mockReset()
    .mockResolvedValue([
      aLibrary('films', 'Films', 'movies'),
      aLibrary('tv', 'Television', 'shows'),
      aLibrary('albums', 'Albums', 'music'),
    ]);
});

/**
 * Opens the dialog on a profile, or on a new one.
 */
const open = (profile: QualityProfile | null = null, kind: string | null = 'Films and series') => {
  const handlers = { onClose: vi.fn(), onSaved: vi.fn() };
  const shown = renderInAnAddress(<ProfileEditor isOpen profile={profile} {...handlers} />);

  if (profile === null && kind !== null) {
    fireEvent.click(screen.getByRole('button', { name: kind }));
  }

  return { ...handlers, ...shown };
};

/**
 * Moves to one of the dialog's tabs, since only the one showing is rendered.
 */
const goTo = async (user: ReturnType<typeof userEvent.setup>, tab: string) => {
  await user.click(screen.getByRole('tab', { name: tab }));
};

describe('ProfileEditor', () => {
  it('opens as a dialog over the profiles rather than replacing them', () => {
    open();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('adds a video profile, ranking what it takes and sizing each quality, for the libraries chosen', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });
    const { onSaved, onClose } = open();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'UHD');
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await user.click(await screen.findByRole('menuitem', { name: 'WEB-DL 2160p' }));
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Move WEB-DL 2160p up' }));
    await user.type(screen.getByRole('spinbutton', { name: 'Largest for WEB-DL 2160p' }), '40');
    await user.tab();

    await goTo(user, 'Matching');

    await user.click(screen.getByRole('combobox', { name: 'Search for films once they’re out' }));
    await user.click(await screen.findByRole('option', { name: 'On disc' }));
    await user.type(screen.getByRole('textbox', { name: 'Preferred words' }), 'HDR, Atmos');

    await goTo(user, 'Access');

    await user.click(await screen.findByRole('switch', { name: 'Television' }));
    await user.click(screen.getByRole('button', { name: 'Add profile' }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledWith(KEPT);
    });
    expect(onClose).toHaveBeenCalled();
    expect(addProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'UHD',
        kind: 'video',
        qualities: [
          'remux-1080p',
          'bluray-1080p',
          'webdl-1080p',
          'webrip-1080p',
          'hdtv-1080p',
          'bluray-720p',
          'webdl-720p',
          'webrip-720p',
          'webdl-2160p',
          'hdtv-720p',
        ],
        smallestMb: null,
        largestMb: null,
        releaseWait: 'physical',
        preferredWords: ['HDR', 'Atmos'],
        libraryIds: ['films'],
      }),
    );
    expect(screen.queryByRole('checkbox', { name: /Albums/ })).not.toBeInTheDocument();
    expect(addProfile.mock.calls[0]?.[0].sizes).toContainEqual({
      source: 'webdl',
      resolution: '2160p',
      minMb: 1500,
      maxMb: 40_960,
    });
  });

  it('searches films from the day they open in cinemas, where it is told to', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Early');
    await goTo(user, 'Matching');
    await user.click(screen.getByRole('combobox', { name: 'Search for films once they’re out' }));
    await user.click(await screen.findByRole('option', { name: 'In cinemas' }));
    await user.click(screen.getByRole('button', { name: 'Add profile' }));

    await waitFor(() => {
      expect(addProfile).toHaveBeenCalledWith(expect.objectContaining({ releaseWait: 'cinemas' }));
    });
  });

  it('says what each wait for a film means behind the setting’s information button', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await goTo(user, 'Matching');
    await user.hover(
      screen.getByRole('button', { name: 'About Search for films once they’re out' }),
    );

    expect(
      await screen.findByText(/so recordings made in a cinema aren’t downloaded/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Leave cam and telesync out of the qualities/)).toBeInTheDocument();
  });

  it('prefers releases in the language chosen, and takes the library’s otherwise', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'UHD');

    await goTo(user, 'Matching');

    await user.click(screen.getByRole('combobox', { name: 'Preferred language' }));
    await user.click(await screen.findByRole('option', { name: 'Deutsch' }));
    await user.click(screen.getByRole('button', { name: 'Add profile' }));

    await waitFor(() => {
      expect(addProfile).toHaveBeenCalledWith(expect.objectContaining({ preferredLanguage: 'de' }));
    });
  });

  it('says how anime is fetched, with subtitles until it is told otherwise', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Anime');

    await goTo(user, 'Matching');

    await user.click(screen.getByRole('combobox', { name: 'Speech' }));
    await user.click(await screen.findByRole('option', { name: 'Dual audio' }));
    await user.click(screen.getByRole('button', { name: 'Add profile' }));

    await waitFor(() => {
      expect(addProfile).toHaveBeenCalledWith(expect.objectContaining({ animeAudio: 'dual' }));
    });
  });

  it('leaves a profile naming no library, which offers it for all of them', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'UHD');

    await goTo(user, 'Access');

    expect(await screen.findByRole('switch', { name: 'Films' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Television' })).toBeChecked();
    expect(screen.getByText('Every library')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add profile' }));

    await waitFor(() => {
      expect(addProfile).toHaveBeenCalledWith(expect.objectContaining({ libraryIds: [] }));
    });
  });

  it('keeps a profile to the roles and people named on it', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'UHD');

    await goTo(user, 'Access');

    expect(screen.queryByRole('switch', { name: 'Trusted' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('combobox', { name: 'Who can use it' }));
    await user.click(await screen.findByRole('option', { name: 'Only some roles and people' }));
    await user.click(await screen.findByRole('switch', { name: 'Trusted' }));
    await user.click(await screen.findByRole('switch', { name: /Dan/ }));
    await user.click(screen.getByRole('button', { name: 'Add profile' }));

    await waitFor(() => {
      expect(addProfile).toHaveBeenCalledWith(
        expect.objectContaining({ roleIds: ['trusted'], accountIds: ['dan'], isDefault: false }),
      );
    });
  });

  it('stops asking who a profile is for once everything goes through it', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'UHD');

    await goTo(user, 'Access');

    await user.click(screen.getByRole('combobox', { name: 'Who can use it' }));
    await user.click(await screen.findByRole('option', { name: 'Only some roles and people' }));
    await user.click(await screen.findByRole('switch', { name: 'Trusted' }));
    await user.click(screen.getByRole('switch', { name: 'Always use this profile' }));

    expect(screen.queryByRole('switch', { name: 'Trusted' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add profile' }));

    await waitFor(() => {
      expect(addProfile).toHaveBeenCalledWith(
        expect.objectContaining({ isDefault: true, roleIds: [], accountIds: [] }),
      );
    });
  });

  it('asks a music profile for formats and sizes an album, with nothing to say about who it is for', () => {
    open(null, 'Music');
    expect(screen.getByRole('list', { name: 'Formats' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Resolutions' })).not.toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Maximum (MB per album)' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Access' })).not.toBeInTheDocument();
  });

  it('says there are no libraries of the kind yet', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    fetchLibraries.mockResolvedValue([]);

    open();

    await goTo(user, 'Access');

    expect(
      await screen.findByText('There are no film or series libraries yet.'),
    ).toBeInTheDocument();
  });

  it('asks how far to upgrade, from what the profile takes', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open(KEPT);

    await goTo(user, 'Matching');

    await user.click(screen.getByRole('switch', { name: 'Upgrade to a better release later' }));
    await user.click(screen.getByRole('combobox', { name: 'Until the quality is' }));
    await user.click(await screen.findByRole('option', { name: 'WEB-DL 1080p' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changeProfile).toHaveBeenCalledWith(
        KEPT.id,
        expect.objectContaining({
          isUpgrading: true,
          cutoff: 'webdl-1080p',
          bannedWords: ['cam'],
        }),
      );
    });
  });

  it('asks a music profile how far to upgrade by format', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open({ ...KEPT, kind: 'music', isUpgrading: true });

    await goTo(user, 'Matching');

    await user.click(screen.getByRole('combobox', { name: 'Until the format is' }));
    await user.click(await screen.findByRole('option', { name: 'FLAC' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changeProfile).toHaveBeenCalledWith(
        KEPT.id,
        expect.objectContaining({ upgradeUntilMusicQuality: 'flac' }),
      );
    });
  });

  it('offers nothing to add until the profile would go through', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    expect(screen.getByRole('button', { name: 'Add profile' })).toBeDisabled();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'HD');

    expect(screen.getByRole('button', { name: 'Add profile' })).toBeEnabled();
  });

  it('says what is wrong, or why it could not be saved', async () => {
    addProfile.mockResolvedValueOnce({
      value: null,
      refusal: { message: 'Requests are turned off.' },
    });
    addProfile.mockResolvedValueOnce({ value: null, refusal: null });

    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open();

    await user.click(screen.getByRole('textbox', { name: 'Name' }));
    await user.tab();

    expect(await screen.findByText('Enter a name for the profile.')).toBeInTheDocument();

    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'HD');

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add profile' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Requests are turned off.');

    await user.click(screen.getByRole('button', { name: 'Add profile' }));

    expect(await screen.findByText('Couldn’t save that.')).toBeInTheDocument();
  });

  it('opens afresh on another profile', () => {
    const { rerender, onClose, onSaved } = open(KEPT);

    rerender(
      <ProfileEditor
        isOpen
        profile={{ ...KEPT, id: 'b', name: 'Other' }}
        onClose={onClose}
        onSaved={onSaved}
      />,
    );

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Other');
  });

  it('names the profile always used now, which switching it on here takes it from', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    fetchProfiles.mockResolvedValueOnce([
      aQualityProfile({ id: 'hd', name: 'HD', kind: 'video', isDefault: true, isFallback: true }),
      aQualityProfile({ id: 'flac', name: 'Lossless', kind: 'music', isDefault: true }),
    ]);
    open();
    await goTo(user, 'Access');

    expect(
      await screen.findAllByText('HD has this now. Switching it on here moves it from HD.'),
    ).toHaveLength(2);
    expect(screen.queryByText(/Lossless has this now/)).not.toBeInTheDocument();

    await user.click(screen.getByRole('switch', { name: 'Always use this profile' }));

    expect(screen.queryByText(/HD has this now/)).not.toBeInTheDocument();
  });

  it('asks first what a new profile is for, and goes back to the choice', async () => {
    const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

    open(null, null);

    expect(screen.getByRole('group', { name: 'Which kind of profile to add' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Quality' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add profile' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Music' }));

    expect(screen.getByRole('list', { name: 'Formats' })).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'For' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.getByRole('group', { name: 'Which kind of profile to add' })).toBeInTheDocument();
  });

  it('opens a kept profile on its tabs, where what it is for can still be changed', () => {
    open(KEPT);

    expect(
      screen.queryByRole('group', { name: 'Which kind of profile to add' }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'For' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ProfileEditor.displayName).toBe('ProfileEditor');
  });
});
