import { render, userEvent, waitFor } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchSession } from '@ValenceClient/session/auth';
import { aSessionUser } from '@ValenceMobile/testing/aSessionUser';
import { fetchPluginContributions } from '@ValenceClient/plugins/fetchPluginContributions';
import { somePluginContributions } from '@ValenceClient/testing/somePluginContributions';
import { fetchProfiles } from '@ValenceClient/profiles/fetchProfiles';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { fetchMyPermissions } from '@ValenceClient/session/fetchMyPermissions';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { TheAccount } from './TheAccount';

jest.mock('@ValenceClient/session/auth', () => ({
  ...jest.requireActual<object>('@ValenceClient/session/auth'),
  fetchSession: jest.fn(),
}));

jest.mock('@ValenceClient/session/fetchMyPermissions');

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/plugins/fetchPluginContributions', () => ({
  fetchPluginContributions: jest.fn(),
}));

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

jest.mock('@ValenceClient/profiles/fetchProfiles', () => ({
  ...jest.requireActual<object>('@ValenceClient/profiles/fetchProfiles'),
  fetchProfiles: jest.fn(),
}));

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(fetchSession).mockResolvedValue(aSessionUser({ username: 'dan' }));
  jest.mocked(fetchPluginContributions).mockResolvedValue(somePluginContributions());
  jest.mocked(fetchProfiles).mockResolvedValue([aProfile({ name: 'Dan' })]);
  jest
    .mocked(fetchProfileList)
    .mockResolvedValue({ profiles: [aProfile({ name: 'Dan' })], chosenProfileId: aProfile().id });
  jest.mocked(fetchMyPermissions).mockResolvedValue({ permissions: [], isAdministrator: false });
  jest.mocked(useServerHas).mockReturnValue(null);
});

/**
 * Draws the account card with nothing listening but what the test hands it.
 *
 * @param handlers - What to tell when somebody leaves or opens a page.
 * @returns What was drawn.
 */
const theAccount = async (
  handlers: Partial<{
    onOut: () => void;
    onElsewhere: () => void;
    onRequests: () => void;
    onBack: () => void;
  }> = {},
) =>
  render(
    <TheAccount
      onOut={handlers.onOut ?? jest.fn()}
      onElsewhere={handlers.onElsewhere ?? jest.fn()}
      onWatch={jest.fn()}
      onRead={jest.fn()}
      onWatchHeld={jest.fn()}
      onPlaying={jest.fn()}
      {...(handlers.onRequests === undefined ? {} : { onAsk: jest.fn() })}
      onOpenPage={jest.fn()}
      onJoin={jest.fn()}
      onBack={handlers.onBack ?? jest.fn()}
    />,
    { wrapper: CacheScope },
  );

describe('TheAccount', () => {
  it('names whose account it is, without the username or the email address', async () => {
    const drawn = await theAccount();

    expect(await drawn.findByText('Dan')).toBeTruthy();
    expect(drawn.getByText('Edit profile')).toBeTruthy();
    expect(drawn.queryByText('@dan')).toBeNull();
    expect(drawn.queryByText('dan@example.com')).toBeNull();
  });

  it('opens each part of the account in the card itself, and goes back to the account', async () => {
    const drawn = await theAccount();

    await userEvent.press(await drawn.findByText('Security'));

    expect(await drawn.findByText('Password, passkeys and two-factor authentication')).toBeTruthy();
    await waitFor(() => {
      expect(drawn.queryByText('Edit profile')).toBeNull();
    });

    const [back] = drawn.getAllByLabelText('Back');

    if (back === undefined) {
      throw new Error('There is no way back.');
    }

    await userEvent.press(back);

    expect(await drawn.findByText('Edit profile')).toBeTruthy();
  });

  it('opens what has been asked for and the notifications in the card too', async () => {
    const drawn = await theAccount({ onRequests: jest.fn() });

    await userEvent.press(await drawn.findByText('Requests'));

    await waitFor(() => {
      expect(drawn.queryByText('Edit profile')).toBeNull();
    });
    expect(drawn.getByText('Requests')).toBeTruthy();
  });

  it('calls the inbox notifications', async () => {
    const drawn = await theAccount();

    expect(await drawn.findByText('Notifications')).toBeTruthy();
    expect(drawn.queryByText('Inbox')).toBeNull();
  });

  it('leaves out what has been asked for where this account may not ask', async () => {
    const drawn = await theAccount();

    expect(await drawn.findByText('Downloads')).toBeTruthy();
    expect(drawn.queryByText('Requests')).toBeNull();
  });

  it('offers the pages plugins add, and opens them in the card', async () => {
    const drawn = await theAccount();

    await userEvent.press(await drawn.findByText('Anime tracking'));

    await waitFor(() => {
      expect(drawn.queryByText('Edit profile')).toBeNull();
    });
    expect(drawn.getByText('Anime tracking')).toBeTruthy();
  });

  it('offers what shows on the home page where the server can leave things off it', async () => {
    jest.mocked(useServerHas).mockImplementation((feature) => feature === 'home.leavesOut');

    const drawn = await theAccount();

    expect(await drawn.findByText('Home page')).toBeTruthy();
  });

  it('offers the home page where the server has seasonal rows to switch, even with nothing to leave off', async () => {
    jest.mocked(useServerHas).mockImplementation((feature) => feature === 'library.seasonalFilms');

    const drawn = await theAccount();

    expect(await drawn.findByText('Home page')).toBeTruthy();
  });

  it('gathers how the app looks and behaves under Preferences, each said once', async () => {
    jest.mocked(useServerHas).mockImplementation((feature) => feature === 'home.leavesOut');

    const drawn = await theAccount();

    expect(await drawn.findByText('Preferences')).toBeTruthy();
    expect(drawn.getAllByText('Appearance')).toHaveLength(1);
    expect(drawn.getAllByText('Playback')).toHaveLength(1);
    expect(drawn.getAllByText('Home page')).toHaveLength(1);
    expect(drawn.queryByText('Theme')).toBeNull();
    expect(drawn.queryByText('Language')).toBeNull();
  });

  it('opens the theme and the language under Appearance, named at its head', async () => {
    const drawn = await theAccount();

    await userEvent.press(await drawn.findByText('Appearance'));

    expect(await drawn.findByText('Theme')).toBeTruthy();
    expect(drawn.getAllByText('Language').length).toBeGreaterThan(0);
    await waitFor(() => {
      expect(drawn.queryByText('Edit profile')).toBeNull();
    });
    expect(drawn.getAllByText('Appearance').length).toBeGreaterThan(0);
  });

  it('leaves out what shows on the home page where the server cannot leave things off it', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);

    const drawn = await theAccount();

    expect(await drawn.findByText('Hidden')).toBeTruthy();
    expect(drawn.queryByText('Home page')).toBeNull();
  });

  it('keeps a profile the owner keeps from its settings to what it watched and was sent', async () => {
    jest.mocked(useServerHas).mockImplementation((feature) => feature === 'home.leavesOut');

    const kept = aProfile({ name: 'Sam', isOwner: false, mayChangeSettings: false });

    jest.mocked(fetchProfileList).mockResolvedValue({ profiles: [kept], chosenProfileId: kept.id });

    const drawn = await theAccount();

    expect(await drawn.findByText('Sam')).toBeTruthy();
    expect(await drawn.findByText('History')).toBeTruthy();
    expect(drawn.getByText('Share links')).toBeTruthy();
    expect(drawn.queryByText('Edit profile')).toBeNull();
    expect(drawn.queryByText('Preferences')).toBeNull();
    expect(drawn.queryByText('Appearance')).toBeNull();
    expect(drawn.queryByText('Playback')).toBeNull();
    expect(drawn.queryByText('Home page')).toBeNull();
    expect(drawn.queryByText('Hidden')).toBeNull();
    expect(drawn.queryByLabelText('Pick your face')).toBeNull();
  });

  it('marks a kids’ profile once, over the ring around its face', async () => {
    const kid = aProfile({ name: 'Kiddo', isKids: true });

    jest.mocked(fetchProfileList).mockResolvedValue({ profiles: [kid], chosenProfileId: kid.id });

    const drawn = await theAccount();

    expect(await drawn.findByText('Kiddo')).toBeTruthy();
    expect(drawn.getAllByLabelText('Child profile')).toHaveLength(1);
  });

  it('opens the face chooser from the face for a profile that may change its settings', async () => {
    const drawn = await theAccount();

    expect(await drawn.findByText('Dan')).toBeTruthy();
    expect(drawn.getByLabelText('Pick your face')).toBeTruthy();
  });

  it('signs out, or moves to a different server', async () => {
    const onOut = jest.fn();
    const onElsewhere = jest.fn();
    const drawn = await theAccount({ onOut, onElsewhere });

    await userEvent.press(await drawn.findByText('Use a different server'));
    await userEvent.press(drawn.getByText('Sign out'));

    expect(onElsewhere).toHaveBeenCalled();
    expect(onOut).toHaveBeenCalled();
  });

  it('tells whoever is on a shared demo account that it is one', async () => {
    jest
      .mocked(fetchMyPermissions)
      .mockResolvedValue({ permissions: [], isAdministrator: false, isDemo: true });

    const drawn = await theAccount();

    expect(
      await drawn.findByText(
        'This is a shared demo account. Some settings are switched off, and anything you change is reset regularly.',
      ),
    ).toBeTruthy();
  });

  it('says nothing of a demo to any other account', async () => {
    const drawn = await theAccount();

    expect(await drawn.findByText('Dan')).toBeTruthy();
    await waitFor(() => {
      expect(fetchMyPermissions).toHaveBeenCalled();
    });

    expect(drawn.queryByText(/shared demo account/)).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheAccount.displayName).toBe('TheAccount');
  });
});
