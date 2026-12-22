import {
  fireEvent,
  render,
  screen,
  userEvent,
  waitFor,
  within,
} from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { aLinkedServerFace } from '@ValenceClient/testing/aLinkedServerFace';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchLinkedServerFaces } from '@ValenceClient/linking/fetchLinkedServerFaces';
import { fetchThisServerFace } from '@ValenceClient/linking/fetchThisServerFace';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { fetchProfileLibraries } from '@ValenceClient/profiles/fetchProfileLibraries';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { fetchProfilePlugins } from '@ValenceClient/profiles/fetchProfilePlugins';
import { fetchProfileTitles } from '@ValenceClient/profiles/fetchProfileTitles';
import { reachInWords } from '@ValenceClient/profiles/reachInWords';
import { fetchProfileScreenTime } from '@ValenceClient/screenTime/fetchProfileScreenTime';
import type { ProfileLibrary } from '@ValenceContracts/schemas/ProfileLibraries';
import type { ProfileScreenTime } from '@ValenceContracts/schemas/ScreenTime';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { say } from '@ValenceI18n/say';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { TheParentalControls } from './TheParentalControls';

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

jest.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: jest.fn() }));

jest.mock('@ValenceClient/profiles/fetchProfileLibraries', () => ({
  fetchProfileLibraries: jest.fn(),
}));

jest.mock('@ValenceClient/about/useServerHas', () => ({ useServerHas: () => true }));

jest.mock('@ValenceClient/profiles/fetchProfilePlugins', () => ({
  fetchProfilePlugins: jest.fn(),
}));

jest.mock('@ValenceClient/profiles/fetchProfileTitles', () => ({ fetchProfileTitles: jest.fn() }));

jest.mock('@ValenceClient/screenTime/fetchProfileScreenTime', () => ({
  fetchProfileScreenTime: jest.fn(),
}));

jest.mock('@ValenceClient/linking/fetchLinkedServerFaces', () => ({
  fetchLinkedServerFaces: jest.fn(),
}));

jest.mock('@ValenceClient/linking/fetchThisServerFace', () => ({
  fetchThisServerFace: jest.fn(),
}));

const MARQUES = '00000000-0000-4000-8000-00000000c0de';

const SAM = aProfile({
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Sam',
  colour: '#3a8ee8',
  isOwner: false,
  isKids: true,
});

const aShelf = (overrides: Partial<ProfileLibrary> = {}): ProfileLibrary => ({
  id: 'films',
  name: 'Films',
  kind: 'movies',
  mayView: true,
  maximumAge: null,
  allowsUnrated: false,
  accountMaximumAge: null,
  ...overrides,
});

const aStanding = (overrides: Partial<ProfileScreenTime> = {}): ProfileScreenTime => ({
  rules: null,
  today: {
    state: 'free',
    allowanceSeconds: null,
    usedSeconds: 0,
    leftSeconds: null,
    bedtime: null,
    secondsUntilChange: null,
    mayAskForMore: false,
  },
  days: [],
  ownerHasPin: true,
  ...overrides,
});

const aTitle = (effect: 'allow' | 'deny', at: number) => ({
  kind: 'item' as const,
  subjectId: `00000000-0000-4000-8000-00000000020${at}`,
  title: `Title ${at}`,
  effect,
  artworkMediaId: null,
});

const KIDS = say('screens.householdProfiles.makeNameAKidsProfile', { name: 'Sam' });

/**
 * Has the account hold an owner and Sam.
 *
 * @param owner - The owner's profile, as it stands.
 * @param sam - Sam's profile, as it stands.
 */
const holding = (owner: ViewerProfile, sam: ViewerProfile = SAM) => {
  jest
    .mocked(fetchProfileList)
    .mockResolvedValue({ profiles: [owner, sam], chosenProfileId: owner.id });
};

/**
 * Every word on the page, in the order it is drawn.
 *
 * @returns The words.
 */
const theWordsInOrder = (): string[] =>
  screen.container
    .queryAll((node) => node.type === 'Text')
    .map((node) => node.children.filter((child) => typeof child === 'string').join(''));

/**
 * Draws Sam's parental controls.
 *
 * @param onOpen - Told to open one of its pages.
 */
const drawing = async (
  onOpen: (part: 'blocked' | 'allowed' | 'screenTime') => void = jest.fn(),
) => {
  await render(<TheParentalControls profileId={SAM.id} onOpen={onOpen} />, {
    wrapper: CacheScope,
  });
  await screen.findByRole('switch', { name: KIDS });
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  holding(aProfile({ hasPin: true }));
  jest.mocked(changeProfiles).mockReset().mockResolvedValue(null);
  jest.mocked(fetchProfileLibraries).mockResolvedValue([aShelf()]);
  jest.mocked(fetchProfileTitles).mockResolvedValue([]);
  jest.mocked(fetchProfilePlugins).mockReset().mockResolvedValue([]);
  jest.mocked(fetchProfileScreenTime).mockResolvedValue(aStanding());
  jest.mocked(fetchLinkedServerFaces).mockResolvedValue([]);
  jest.mocked(fetchThisServerFace).mockResolvedValue({
    name: 'Home',
    colour: '#3a8ee8',
    pictureAt: null,
  });
});

describe('TheParentalControls', () => {
  it('says the profiles could not be read', async () => {
    jest.mocked(fetchProfileList).mockRejectedValue(new Error('offline'));

    await render(<TheParentalControls profileId={SAM.id} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(
      await screen.findByText(say('screens.householdProfiles.theProfilesCouldNotBeRead')),
    ).toBeTruthy();
  });

  it('shows whether the profile is a child’s, and keeps it switched off', async () => {
    await drawing();

    expect(screen.getByRole('switch', { name: KIDS, checked: true })).toBeTruthy();
    expect(
      screen.getByText(say('screens.householdProfiles.turningItOffLiftsEveryLimit')),
    ).toBeTruthy();

    await fireEvent(screen.getByRole('switch', { name: KIDS }), 'valueChange', false);

    expect(changeProfiles).toHaveBeenCalledWith({
      path: `/${SAM.id}/controls`,
      method: 'PATCH',
      body: { isKids: false },
    });
  });

  it('turns a plugin suitable for children off for the child', async () => {
    jest
      .mocked(fetchProfilePlugins)
      .mockResolvedValue([
        { id: 'gentle', name: 'Gentle picks', description: 'Calm things.', isAllowed: true },
      ]);

    await drawing();

    const toggle = await screen.findByRole('switch', {
      name: say('screens.householdProfiles.letNameUsePlugin', {
        name: 'Sam',
        plugin: 'Gentle picks',
      }),
      checked: true,
    });

    await fireEvent(toggle, 'valueChange', false);

    expect(changeProfiles).toHaveBeenCalledWith({
      path: `/${SAM.id}/plugins/gentle`,
      method: 'PUT',
      body: { isAllowed: false },
    });
  });

  it('asks about plugins only for a child', async () => {
    holding(aProfile({ hasPin: true }), { ...SAM, isKids: false });
    await drawing();

    expect(fetchProfilePlugins).not.toHaveBeenCalled();
    expect(screen.queryByText(say('common.plugins'))).toBeNull();
  });

  it('asks the owner for a PIN before changing anything, where the owner has none', async () => {
    holding(aProfile());

    await drawing();
    await fireEvent(screen.getByRole('switch', { name: KIDS }), 'valueChange', false);

    expect(
      await screen.findByText(say('screens.householdProfiles.chooseYourPinFirst')),
    ).toBeTruthy();
    expect(changeProfiles).not.toHaveBeenCalled();
  });

  it('says screen time is off where it has no rules, and opens it', async () => {
    const onOpen = jest.fn();

    await drawing(onOpen);

    const row = screen.getByRole('button', { name: say('screens.householdProfiles.screenTime') });

    expect(await within(row).findByText(say('common.off'))).toBeTruthy();

    await userEvent.press(row);

    expect(onOpen).toHaveBeenCalledWith('screenTime');
  });

  it('says screen time is on where it has rules', async () => {
    jest.mocked(fetchProfileScreenTime).mockResolvedValue(
      aStanding({
        rules: {
          weekdayMinutes: 60,
          weekendMinutes: 120,
          bedtime: null,
          counts: 'everything',
          whenTimeIsUp: 'stop',
        },
      }),
    );

    await drawing();

    expect(
      await within(
        screen.getByRole('button', { name: say('screens.householdProfiles.screenTime') }),
      ).findByText(say('common.on')),
    ).toBeTruthy();
  });

  it('lists each library with how far the profile may watch in it, under no server where none are linked', async () => {
    jest
      .mocked(fetchProfileLibraries)
      .mockResolvedValue([
        aShelf(),
        aShelf({ id: 'shows', name: 'Shows', kind: 'shows', maximumAge: 12 }),
      ]);

    await drawing();

    const shows = await screen.findByRole('button', { name: 'Shows' });

    expect(
      within(shows).getByText(reachInWords(aShelf({ kind: 'shows', maximumAge: 12 }))),
    ).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Films' })).toBeTruthy();
    expect(screen.queryByText(say('common.thisServer'))).toBeNull();
  });

  it('groups the libraries under the server each is on, where some come from linked servers', async () => {
    jest
      .mocked(fetchLinkedServerFaces)
      .mockResolvedValue([aLinkedServerFace({ id: MARQUES, name: 'Marques’s server' })]);
    jest
      .mocked(fetchProfileLibraries)
      .mockResolvedValue([
        aShelf({ id: 'anime', name: 'Anime', kind: 'anime', linkedServerId: MARQUES, from: 'Old' }),
        aShelf(),
      ]);

    await drawing();
    await screen.findByText('Marques’s server');

    const words = theWordsInOrder();
    const order = [say('common.thisServer'), 'Films', 'Marques’s server', 'Anime'].map((word) =>
      words.indexOf(word),
    );

    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((one, other) => one - other));
    expect(screen.queryByText('Old')).toBeNull();
  });

  it('names a linked server as its library says where the server cannot be read', async () => {
    jest.mocked(fetchProfileLibraries).mockResolvedValue([
      aShelf({
        id: 'anime',
        name: 'Anime',
        kind: 'anime',
        linkedServerId: MARQUES,
        from: 'Marques',
      }),
    ]);

    await drawing();

    expect(await screen.findByText('Marques')).toBeTruthy();
    expect(screen.queryByText(say('common.thisServer'))).toBeNull();
  });

  it('says there are no libraries yet', async () => {
    jest.mocked(fetchProfileLibraries).mockResolvedValue([]);

    await drawing();

    expect(await screen.findByText(say('common.thereAreNoLibrariesYet'))).toBeTruthy();
  });

  it('keeps the profile out of a library chosen in its sheet', async () => {
    await drawing();
    await userEvent.press(await screen.findByRole('button', { name: 'Films' }));
    await userEvent.press(
      screen.getByRole('button', { name: say('screens.libraryReachList.noAccess') }),
    );

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith({
        path: `/${SAM.id}/libraries/films`,
        method: 'DELETE',
      });
    });
    expect(changeProfiles).toHaveBeenCalledTimes(1);
  });

  it('lets the profile into a library up to an age, in that order', async () => {
    jest.mocked(fetchProfileLibraries).mockResolvedValue([aShelf({ mayView: false })]);

    await drawing();
    await userEvent.press(await screen.findByRole('button', { name: 'Films' }));
    await userEvent.press(
      screen.getByRole('button', { name: say('screens.adminArea.ageChoices.upTo12') }),
    );

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledTimes(2);
    });
    expect(changeProfiles).toHaveBeenNthCalledWith(1, {
      path: `/${SAM.id}/libraries/films`,
      method: 'PUT',
    });
    expect(changeProfiles).toHaveBeenNthCalledWith(2, {
      path: `/${SAM.id}/libraries/films/ceiling`,
      method: 'PUT',
      body: { maximumAge: 12, allowsUnrated: false },
    });
  });

  it('offers no way to hide explicit songs where the profile hears no music', async () => {
    await drawing();
    await screen.findByRole('button', { name: 'Films' });

    expect(
      screen.queryByRole('switch', {
        name: say('screens.householdProfiles.hideExplicitSongsFromName', { name: 'Sam' }),
      }),
    ).toBeNull();
  });

  it('offers to hide explicit songs where the profile hears a library of music', async () => {
    jest
      .mocked(fetchProfileLibraries)
      .mockResolvedValue([aShelf({ id: 'songs', name: 'Songs', kind: 'music' })]);

    await drawing();

    expect(
      await screen.findByRole('switch', {
        name: say('screens.householdProfiles.hideExplicitSongsFromName', { name: 'Sam' }),
      }),
    ).toBeTruthy();
  });

  it('counts the titles blocked and allowed, and opens each', async () => {
    const onOpen = jest.fn();

    jest
      .mocked(fetchProfileTitles)
      .mockResolvedValue([aTitle('deny', 1), aTitle('deny', 2), aTitle('allow', 3)]);

    await drawing(onOpen);

    const blocked = screen.getByRole('button', { name: say('common.blocked') });
    const allowed = screen.getByRole('button', { name: say('common.allowed') });

    expect(await within(blocked).findByText('2')).toBeTruthy();
    expect(within(allowed).getByText('1')).toBeTruthy();

    await userEvent.press(blocked);
    await userEvent.press(allowed);

    expect(onOpen).toHaveBeenNthCalledWith(1, 'blocked');
    expect(onOpen).toHaveBeenNthCalledWith(2, 'allowed');
  });

  it('keeps what the profile may do as each is switched', async () => {
    await drawing();
    await fireEvent(
      screen.getByRole('switch', {
        name: say('screens.householdProfiles.letNameJoinWatchParties', { name: 'Sam' }),
      }),
      'valueChange',
      false,
    );

    expect(changeProfiles).toHaveBeenCalledWith({
      path: `/${SAM.id}/controls`,
      method: 'PATCH',
      body: { mayJoinParties: false },
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheParentalControls.displayName).toBe('TheParentalControls');
  });
});
