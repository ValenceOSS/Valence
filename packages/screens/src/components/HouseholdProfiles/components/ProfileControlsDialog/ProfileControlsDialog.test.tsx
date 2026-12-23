import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { fetchProfileLibraries } from '@ValenceClient/profiles/fetchProfileLibraries';
import { fetchProfileTitles } from '@ValenceClient/profiles/fetchProfileTitles';
import { fetchProfileScreenTime } from '@ValenceClient/screenTime/fetchProfileScreenTime';
import type { ProfileScreenTime } from '@ValenceContracts/schemas/ScreenTime';
import type * as FetchLibrary from '@ValenceClient/library/fetchLibrary';
import { notify } from '@ValenceUI/notify';
import type { ProfileLibrary } from '@ValenceContracts/schemas/ProfileLibraries';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type * as Notify from '@ValenceUI/notify';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';
import { describeCeiling } from '@ValenceContracts/schemas/LibraryAccess';
import { clockTimeOf } from '@ValenceClient/screenTime/clockTimeOf';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { say } from '@ValenceI18n/say';
import { sayCount } from '@ValenceI18n/sayCount';
import { ProfileControlsDialog } from './ProfileControlsDialog';

vi.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: vi.fn() }));

vi.mock('@ValenceClient/profiles/fetchProfileLibraries', () => ({
  fetchProfileLibraries: vi.fn(),
}));

vi.mock('@ValenceClient/profiles/fetchProfileTitles', () => ({ fetchProfileTitles: vi.fn() }));

vi.mock('@ValenceClient/linking/fetchLinkedServerFaces', () => ({
  fetchLinkedServerFaces: vi.fn(() =>
    Promise.resolve([
      {
        id: '00000000-0000-4000-8000-00000000c0de',
        name: 'Marques’s server',
        colour: '#e8503a',
        isReachable: true,
        takesRequests: false,
        pictureAt: null,
      },
    ]),
  ),
}));

vi.mock('@ValenceClient/library/fetchLibrary', async (importOriginal) => ({
  ...(await importOriginal<typeof FetchLibrary>()),
  fetchLibraries: vi.fn(),
}));

vi.mock('@ValenceClient/screenTime/fetchProfileScreenTime', () => ({
  fetchProfileScreenTime: vi.fn(),
}));

vi.mock('@ValenceUI/notify', async (importOriginal) => {
  const original = await importOriginal<typeof Notify>();

  return { ...original, notify: { ...original.notify, failed: vi.fn(), worked: vi.fn() } };
});

const changed = vi.mocked(changeProfiles);

const shelves = vi.mocked(fetchProfileLibraries);

const timed = vi.mocked(fetchProfileScreenTime);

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

const KID: ViewerProfile = {
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Kid',
  colour: '#3a8ee8',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: false,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const KIDS_ONE: ViewerProfile = { ...KID, isKids: true };

const TITLE = say('screens.householdProfiles.parentalControls');

const BLOCKED = say('phone.theAccount.parentalControls.blockedTitles');

const ALLOWED = say('phone.theAccount.parentalControls.allowedTitles');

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

/**
 * What the row of one library is called.
 *
 * @param library - The library's name.
 * @returns Its accessible name.
 */
const rowOf = (library: string) =>
  say('screens.libraryReachList.whatNameCanWatchInLibrary', { name: 'Kid', library });

/**
 * Matches a menu choice by the start of its name, since its detail follows.
 *
 * @param label - The choice's label.
 * @returns A pattern for its name.
 */
const choice = (label: string) => new RegExp(`^${label}`, 'u');

const draw = (profile: ViewerProfile | null = KID, accountId?: string) => {
  const onClose = vi.fn();
  const onScreenTime = vi.fn();
  const onTitles = vi.fn();

  renderInAnAddress(
    accountId === undefined ? (
      <ProfileControlsDialog
        profile={profile}
        onScreenTime={onScreenTime}
        onTitles={onTitles}
        onClose={onClose}
      />
    ) : (
      <ProfileControlsDialog
        profile={profile}
        accountId={accountId}
        onScreenTime={onScreenTime}
        onTitles={onTitles}
        onClose={onClose}
      />
    ),
  );

  return { onClose, onScreenTime, onTitles, actor: userEvent.setup() };
};

const openTheAgesOf = async (actor: ReturnType<typeof userEvent.setup>, library: string) => {
  await actor.click(await screen.findByRole('button', { name: rowOf(library) }));
};

/**
 * Picks one choice from the menu of the films library.
 *
 * @param actor - Who is choosing.
 * @param label - The choice's label.
 */
const pickForFilms = async (actor: ReturnType<typeof userEvent.setup>, label: string) => {
  await openTheAgesOf(actor, 'Films');
  await actor.click(await screen.findByRole('menuitemradio', { name: choice(label) }));
};

beforeEach(() => {
  changed.mockReset().mockResolvedValue(null);
  shelves.mockReset().mockResolvedValue([aShelf()]);
  vi.mocked(fetchProfileTitles).mockReset().mockResolvedValue([]);
  timed.mockReset().mockResolvedValue(aStanding());
  vi.mocked(notify.failed).mockReset();
  vi.mocked(notify.worked).mockReset();
});

describe('ProfileControlsDialog', () => {
  it('says whose controls these are, with a note on the account’s own limits beside what they can watch', async () => {
    draw();

    const dialog = await screen.findByRole('dialog', { name: TITLE });

    expect(
      within(dialog).getByText(
        say('screens.householdProfiles.whatNameMayWatchAndDo', { name: 'Kid' }),
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', {
        name: say('common.aboutName', {
          name: say('screens.householdProfiles.whatNameCanWatch', { name: 'Kid' }),
        }),
      }),
    ).toBeInTheDocument();
  });

  describe('the kids’ profile switch', () => {
    const KIDS_SWITCH = say('screens.householdProfiles.makeNameAKidsProfile', { name: 'Kid' });

    it('makes the profile a kids’ one', async () => {
      const { actor } = draw();

      const kids = await screen.findByRole('switch', { name: KIDS_SWITCH });

      expect(kids).not.toBeChecked();

      await actor.click(kids);

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/controls`,
          method: 'PATCH',
          body: { isKids: true },
        });
      });
    });

    it('says in a line what turning it on does, the limits themselves showing below', async () => {
      draw();

      expect(
        await screen.findByText(say('screens.householdProfiles.aSimplerHomeForChildren')),
      ).toBeInTheDocument();
    });

    it('says turning it off lifts every limit, once it is on', async () => {
      draw(KIDS_ONE);

      expect(
        await screen.findByText(say('screens.householdProfiles.turningItOffLiftsEveryLimit')),
      ).toBeInTheDocument();
    });

    it('says the profile is now a kids’ one once it is', async () => {
      const { actor } = draw();

      await actor.click(await screen.findByRole('switch', { name: KIDS_SWITCH }));

      await waitFor(() => {
        expect(notify.worked).toHaveBeenCalledWith(
          say('screens.householdProfiles.nameIsNowAKidsProfile', { name: 'Kid' }),
        );
      });
    });

    it('makes a kids’ profile an ordinary one again', async () => {
      const { actor } = draw(KIDS_ONE);

      const kids = await screen.findByRole('switch', { name: KIDS_SWITCH });

      expect(kids).toBeChecked();

      await actor.click(kids);

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/controls`,
          method: 'PATCH',
          body: { isKids: false },
        });
      });
    });

    it('moves the moment it is pressed, and takes no second press while that change is kept', async () => {
      changed.mockReturnValue(new Promise<string | null>(() => undefined));

      const { actor } = draw();
      const kids = await screen.findByRole('switch', { name: KIDS_SWITCH });

      await actor.click(kids);

      expect(kids).toBeChecked();
      expect(kids).toBeEnabled();

      await actor.click(kids);

      expect(kids).toBeChecked();
      expect(changed).toHaveBeenCalledTimes(1);
      expect(
        screen.getByRole('switch', {
          name: say('screens.householdProfiles.letNameAskForThings', { name: 'Kid' }),
        }),
      ).toBeEnabled();
    });
  });

  describe('what the profile can watch', () => {
    it('sets a linked server’s libraries apart under its name', async () => {
      shelves.mockResolvedValue([
        aShelf(),
        aShelf({
          id: 'theirs',
          name: 'Shows',
          kind: 'shows',
          linkedServerId: '00000000-0000-4000-8000-00000000c0de',
        }),
      ]);

      draw();

      const linked = await screen.findByRole('region', {
        name: say('common.fromName', { name: 'Marques’s server' }),
      });

      expect(within(linked).getByRole('button', { name: rowOf('Shows') })).toBeInTheDocument();
      expect(
        within(linked).queryByRole('button', { name: rowOf('Films') }),
      ).not.toBeInTheDocument();
      expect(
        within(screen.getByRole('region', { name: say('common.thisServer') })).getByRole('button', {
          name: rowOf('Films'),
        }),
      ).toBeInTheDocument();
    });

    it('lists every library the account reaches, each row saying how far the profile may watch', async () => {
      shelves.mockResolvedValue([
        aShelf(),
        aShelf({ id: 'shows', name: 'Shows', kind: 'shows', mayView: false }),
        aShelf({ id: 'music', name: 'Music', kind: 'music' }),
      ]);

      draw();

      expect(await screen.findByRole('button', { name: rowOf('Films') })).toHaveTextContent(
        describeCeiling(null),
      );
      expect(screen.getByRole('button', { name: rowOf('Shows') })).toHaveTextContent(
        say('screens.libraryReachList.noAccess'),
      );
      expect(screen.getByRole('button', { name: rowOf('Music') })).toHaveTextContent(
        say('common.allowed'),
      );
    });

    it('tells two libraries of the same name apart by how much each holds', async () => {
      shelves.mockResolvedValue([
        aShelf({ id: 'shows-1', name: 'Shows', kind: 'shows', itemCount: 120 }),
        aShelf({ id: 'shows-2', name: 'Shows', kind: 'shows', itemCount: 8 }),
        aShelf({ itemCount: 40 }),
      ]);

      draw();

      expect(await screen.findByText(sayCount('common.count.items', 120))).toBeInTheDocument();
      expect(screen.getByText(sayCount('common.count.items', 8))).toBeInTheDocument();
      expect(screen.queryByText(sayCount('common.count.items', 40))).not.toBeInTheDocument();
    });

    it('says so where there are no libraries yet', async () => {
      shelves.mockResolvedValue([]);

      draw();

      expect(await screen.findByText(say('common.thereAreNoLibrariesYet'))).toBeInTheDocument();
    });

    it('hides a library from the profile', async () => {
      const { actor } = draw();

      await pickForFilms(actor, say('screens.libraryReachList.noAccess'));

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/libraries/films`,
          method: 'DELETE',
        });
      });
    });

    it('gives the profile a library back', async () => {
      shelves.mockResolvedValue([aShelf({ mayView: false })]);

      const { actor } = draw();

      await pickForFilms(actor, say('common.noCeiling'));

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/libraries/films`,
          method: 'PUT',
        });
      });
    });

    it('gives a hidden library back at the age chosen for it', async () => {
      shelves.mockResolvedValue([aShelf({ mayView: false })]);

      const { actor } = draw();

      await pickForFilms(actor, say('screens.adminArea.ageChoices.upTo12'));

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/libraries/films/ceiling`,
          method: 'PUT',
          body: { maximumAge: 12, allowsUnrated: false },
        });
      });
      expect(changed).toHaveBeenCalledWith({ path: `/${KID.id}/libraries/films`, method: 'PUT' });
    });

    it('holds the profile to an age in a library', async () => {
      const { actor } = draw();

      await pickForFilms(actor, say('screens.adminArea.ageChoices.upTo12'));

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/libraries/films/ceiling`,
          method: 'PUT',
          body: { maximumAge: 12, allowsUnrated: false },
        });
      });
    });

    it('lets go of an age limit', async () => {
      shelves.mockResolvedValue([aShelf({ maximumAge: 12 })]);

      const { actor } = draw();

      await pickForFilms(actor, say('common.noCeiling'));

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/libraries/films/ceiling`,
          method: 'DELETE',
        });
      });
    });

    it('offers only the ages at or below the account’s own', async () => {
      shelves.mockResolvedValue([aShelf({ accountMaximumAge: 12 })]);

      const { actor } = draw();

      await openTheAgesOf(actor, 'Films');

      expect(
        await screen.findByRole('menuitemradio', {
          name: choice(say('screens.adminArea.ageChoices.upTo12')),
        }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('menuitemradio', {
          name: choice(say('screens.adminArea.ageChoices.upTo15')),
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('menuitemradio', {
          name: choice(say('screens.adminArea.ageChoices.upTo18')),
        }),
      ).not.toBeInTheDocument();
    });

    it('offers a kids’ profile films and shows up to 12 at most, and never no limit', async () => {
      shelves.mockResolvedValue([aShelf({ maximumAge: 12 })]);

      const { actor } = draw(KIDS_ONE);

      await openTheAgesOf(actor, 'Films');

      expect(
        await screen.findByRole('menuitemradio', {
          name: choice(say('screens.adminArea.ageChoices.upTo12')),
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('menuitemradio', {
          name: choice(say('screens.adminArea.ageChoices.upTo8')),
        }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('menuitemradio', {
          name: choice(say('screens.adminArea.ageChoices.upTo15')),
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('menuitemradio', { name: choice(say('common.noCeiling')) }),
      ).not.toBeInTheDocument();
    });

    it('caps a kids’ profile below the account’s own limit where that is lower', async () => {
      shelves.mockResolvedValue([aShelf({ maximumAge: 8, accountMaximumAge: 8 })]);

      const { actor } = draw(KIDS_ONE);

      await openTheAgesOf(actor, 'Films');

      expect(
        await screen.findByRole('menuitemradio', {
          name: choice(say('screens.adminArea.ageChoices.upTo8')),
        }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('menuitemradio', {
          name: choice(say('screens.adminArea.ageChoices.upTo12')),
        }),
      ).not.toBeInTheDocument();
    });

    it('offers a library with no ratings only as let in or not, child or not', async () => {
      shelves.mockResolvedValue([aShelf({ id: 'music', name: 'Music', kind: 'music' })]);

      const { actor } = draw(KIDS_ONE);

      await openTheAgesOf(actor, 'Music');

      const choices = await screen.findAllByRole('menuitemradio');

      expect(choices).toHaveLength(2);
      expect(choices[0]).toHaveAccessibleName(choice(say('screens.libraryReachList.noAccess')));
      expect(choices[1]).toHaveAccessibleName(choice(say('common.allowed')));
      expect(
        screen.queryByRole('menuitemradio', {
          name: choice(say('screens.adminArea.ageChoices.upTo18')),
        }),
      ).not.toBeInTheDocument();
    });

    it('lets unrated titles in under an age limit', async () => {
      shelves.mockResolvedValue([
        aShelf({ maximumAge: 12 }),
        aShelf({ id: 'shows', name: 'Shows', kind: 'shows', maximumAge: null }),
      ]);

      const { actor } = draw();

      await openTheAgesOf(actor, 'Films');
      await actor.click(
        await screen.findByRole('menuitemcheckbox', { name: say('common.allowUnrated') }),
      );

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/libraries/films/ceiling`,
          method: 'PUT',
          body: { maximumAge: 12, allowsUnrated: true },
        });
      });
    });

    it('hides explicit songs from the profile', async () => {
      const { actor } = draw();

      await actor.click(
        await screen.findByRole('switch', {
          name: say('screens.householdProfiles.hideExplicitSongsFromName', { name: 'Kid' }),
        }),
      );

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/controls`,
          method: 'PATCH',
          body: { hidesExplicitMusic: true },
        });
      });
    });
  });

  describe('single titles', () => {
    it('counts the titles blocked and allowed, a row each', async () => {
      vi.mocked(fetchProfileTitles).mockResolvedValue([
        {
          kind: 'item',
          subjectId: '00000000-0000-4000-8000-0000000000f1',
          title: 'A war film',
          effect: 'deny',
          artworkMediaId: '00000000-0000-4000-8000-0000000000f1',
        },
        {
          kind: 'item',
          subjectId: '00000000-0000-4000-8000-0000000000f2',
          title: 'Another war film',
          effect: 'deny',
          artworkMediaId: null,
        },
        {
          kind: 'series',
          subjectId: '00000000-0000-4000-8000-0000000000c1',
          title: 'A crime drama',
          effect: 'allow',
          artworkMediaId: '00000000-0000-4000-8000-0000000000e1',
        },
      ]);

      draw();

      const blocked = await screen.findByRole('button', { name: new RegExp(BLOCKED, 'u') });
      const allowed = screen.getByRole('button', { name: new RegExp(ALLOWED, 'u') });

      await waitFor(() => {
        expect(blocked).toHaveTextContent(sayCount('common.count.titles', 2));
      });
      expect(allowed).toHaveTextContent(sayCount('common.count.titles', 1));
      expect(screen.queryByText('A war film')).not.toBeInTheDocument();
      expect(fetchProfileTitles).toHaveBeenCalledWith(KID.id, undefined);
    });

    it('says none where nothing is blocked or allowed', async () => {
      draw();

      const blocked = await screen.findByRole('button', { name: new RegExp(BLOCKED, 'u') });

      await waitFor(() => {
        expect(blocked).toHaveTextContent(sayCount('common.count.titles', 0));
      });
      expect(screen.getByRole('button', { name: new RegExp(ALLOWED, 'u') })).toHaveTextContent(
        sayCount('common.count.titles', 0),
      );
    });

    it('opens the blocked titles', async () => {
      const { actor, onTitles } = draw();

      await actor.click(await screen.findByRole('button', { name: new RegExp(BLOCKED, 'u') }));

      expect(onTitles).toHaveBeenCalledWith(KID, 'deny');
    });

    it('opens the allowed titles', async () => {
      const { actor, onTitles } = draw();

      await actor.click(await screen.findByRole('button', { name: new RegExp(ALLOWED, 'u') }));

      expect(onTitles).toHaveBeenCalledWith(KID, 'allow');
    });
  });

  describe('what the profile can do', () => {
    it('stops the profile asking for things', async () => {
      const { actor } = draw();

      const asking = await screen.findByRole('switch', {
        name: say('screens.householdProfiles.letNameAskForThings', { name: 'Kid' }),
      });

      expect(asking).toBeChecked();

      await actor.click(asking);

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/controls`,
          method: 'PATCH',
          body: { mayRequest: false },
        });
      });
    });

    it('keeps the profile out of watch parties', async () => {
      const { actor } = draw();

      await actor.click(
        await screen.findByRole('switch', {
          name: say('screens.householdProfiles.letNameJoinWatchParties', { name: 'Kid' }),
        }),
      );

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/controls`,
          method: 'PATCH',
          body: { mayJoinParties: false },
        });
      });
    });

    it('stops the profile changing its own settings', async () => {
      const { actor } = draw();

      await actor.click(
        await screen.findByRole('switch', {
          name: say('screens.householdProfiles.letNameChangeTheirOwnSettings', { name: 'Kid' }),
        }),
      );

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${KID.id}/controls`,
          method: 'PATCH',
          body: { mayChangeSettings: false },
        });
      });
    });

    it('says the profile has no screen time, offering to set it up', async () => {
      draw();

      expect(
        await screen.findByText(say('screens.householdProfiles.noDailyLimitOrBedtime')),
      ).toBeInTheDocument();
      expect(screen.getByRole('button', { name: choice(say('common.setUp')) })).toBeInTheDocument();
    });

    it('lays out the profile’s screen time a row each, offering to change it', async () => {
      timed.mockResolvedValue(
        aStanding({
          rules: {
            weekdayMinutes: 60,
            weekendMinutes: null,
            bedtime: { from: 1200, until: 420 },
            counts: 'everything',
            whenTimeIsUp: 'finish',
          },
        }),
      );

      draw();

      expect(await screen.findByText(hoursInWords(1))).toBeInTheDocument();
      expect(screen.getByText(say('common.noLimit'))).toBeInTheDocument();
      expect(
        screen.getByText(
          say('screens.householdProfiles.bedtimeFromUntil', {
            from: clockTimeOf(1200),
            until: clockTimeOf(420),
          }),
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: choice(say('common.change')) }),
      ).toBeInTheDocument();
    });

    it('opens the profile’s screen time', async () => {
      const { actor, onScreenTime } = draw();

      const dialog = await screen.findByRole('dialog', { name: TITLE });

      await actor.click(
        await within(dialog).findByRole('button', { name: choice(say('common.setUp')) }),
      );

      expect(onScreenTime).toHaveBeenCalledWith(KID);
    });

    it('offers neither to set up nor to change screen time until it is read', async () => {
      timed.mockReturnValue(new Promise(() => undefined));

      draw();

      const dialog = await screen.findByRole('dialog', { name: TITLE });

      expect(
        within(dialog).queryByRole('button', { name: say('common.change') }),
      ).not.toBeInTheDocument();
      expect(
        within(dialog).queryByRole('button', { name: say('common.setUp') }),
      ).not.toBeInTheDocument();
    });
  });

  it('says why a change was refused', async () => {
    changed.mockResolvedValue('That library is not on this account.');

    const { actor } = draw();

    await pickForFilms(actor, say('screens.libraryReachList.noAccess'));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('That library is not on this account.');
    });
  });

  it('says why a control was refused, puts it back, and lets it be tried again', async () => {
    changed.mockResolvedValue('Only the owner can change this.');

    const { actor } = draw();
    const asking = say('screens.householdProfiles.letNameAskForThings', { name: 'Kid' });

    await actor.click(await screen.findByRole('switch', { name: asking }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('Only the owner can change this.');
    });
    expect(screen.getByRole('switch', { name: asking })).toBeChecked();
    expect(screen.getByRole('switch', { name: asking })).toBeEnabled();
  });

  it('changes another account’s profile for an administrator', async () => {
    const { actor } = draw(KID, 'account-7');

    await pickForFilms(actor, say('screens.libraryReachList.noAccess'));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${KID.id}/libraries/films`,
        method: 'DELETE',
        accountId: 'account-7',
      });
    });
    expect(shelves).toHaveBeenCalledWith(KID.id, 'account-7');
    expect(fetchProfileTitles).toHaveBeenCalledWith(KID.id, 'account-7');

    await actor.click(
      screen.getByRole('switch', {
        name: say('screens.householdProfiles.makeNameAKidsProfile', { name: 'Kid' }),
      }),
    );

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${KID.id}/controls`,
        method: 'PATCH',
        body: { isKids: true },
        accountId: 'account-7',
      });
    });
  });

  it('reads nothing and draws nothing while it is shut', () => {
    draw(null);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(shelves).not.toHaveBeenCalled();
    expect(fetchProfileTitles).not.toHaveBeenCalled();
  });

  it('closes on Done', async () => {
    const { onClose, actor } = draw();

    const dialog = await screen.findByRole('dialog', { name: TITLE });

    await actor.click(within(dialog).getByRole('button', { name: say('common.done') }));

    expect(onClose).toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ProfileControlsDialog.displayName).toBe('ProfileControlsDialog');
  });
});
