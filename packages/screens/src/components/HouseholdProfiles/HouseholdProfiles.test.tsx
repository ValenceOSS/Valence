import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderInAnAddress } from '@ValenceScreens/testing/renderInAnAddress';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { addProfile } from '@ValenceClient/profiles/addProfile';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { fetchProfileLibraries } from '@ValenceClient/profiles/fetchProfileLibraries';
import { fetchProfileTitles } from '@ValenceClient/profiles/fetchProfileTitles';
import { fetchProfileScreenTime } from '@ValenceClient/screenTime/fetchProfileScreenTime';
import { notify } from '@ValenceUI/notify';
import { PROFILE_COLOURS } from '@ValenceContracts/schemas/ViewerProfile';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type * as Notify from '@ValenceUI/notify';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { say } from '@ValenceI18n/say';
import { HouseholdProfiles } from './HouseholdProfiles';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';
import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';

vi.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: vi.fn() }));

vi.mock('@ValenceClient/profiles/addProfile', () => ({ addProfile: vi.fn() }));

vi.mock('@ValenceClient/profiles/fetchProfileTitles', () => ({ fetchProfileTitles: vi.fn() }));

vi.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: vi.fn() }));

vi.mock('@ValenceClient/profiles/fetchProfileLibraries', () => ({
  fetchProfileLibraries: vi.fn(),
}));

vi.mock('@ValenceClient/screenTime/fetchProfileScreenTime', () => ({
  fetchProfileScreenTime: vi.fn(),
}));

vi.mock('@ValenceUI/notify', async (importOriginal) => {
  const original = await importOriginal<typeof Notify>();

  return { ...original, notify: { ...original.notify, failed: vi.fn() } };
});

const changed = vi.mocked(changeProfiles);

const added = vi.mocked(addProfile);

const listed = vi.mocked(fetchProfileList);

const aProfile = (
  at: number,
  name: string,
  overrides: Partial<ViewerProfile> = {},
): ViewerProfile => ({
  id: `00000000-0000-4000-8000-${at.toString().padStart(12, '0')}`,
  name,
  colour: '#3a8ee8',
  avatar: { kind: 'initial', font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter: 4,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  language: null,
  isOwner: false,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

const DAN = aProfile(1, 'Dan', { isOwner: true, hasPin: true });

const SAM = aProfile(2, 'Sam', { colour: '#e8503a' });

const KID = aProfile(3, 'Kid', { hasPin: true, mayRequest: false });

const holding = (profiles: ViewerProfile[]) => {
  listed.mockResolvedValue({ profiles, chosenProfileId: DAN.id });
};

const draw = (accountId?: string) => {
  renderInAnAddress(
    accountId === undefined ? <HouseholdProfiles /> : <HouseholdProfiles accountId={accountId} />,
  );

  return userEvent.setup({ delay: null });
};

const openTheMenuOf = async (actor: ReturnType<typeof userEvent.setup>, name: string) => {
  await actor.click(await screen.findByRole('button', { name: `Change ${name}` }));
};

const offered = () => screen.getAllByRole('menuitem').map((item) => item.textContent);

beforeEach(() => {
  changed.mockReset().mockResolvedValue(null);
  added.mockReset().mockResolvedValue({ added: aProfile(4, 'Mum') });
  vi.mocked(fetchProfileTitles).mockReset().mockResolvedValue([]);
  listed.mockReset();
  holding([DAN, SAM, KID]);
  vi.mocked(fetchProfileLibraries).mockReset().mockResolvedValue([]);
  vi.mocked(fetchProfileScreenTime)
    .mockReset()
    .mockResolvedValue({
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
    });
  vi.mocked(notify.failed).mockReset();
});

describe('HouseholdProfiles', () => {
  it('offers no name or picture for the account apart from its owner’s profile', async () => {
    draw();

    await screen.findByText('Sam');

    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Choose a picture/ })).not.toBeInTheDocument();
  });

  it('lists every profile on the account', async () => {
    draw();

    expect(await screen.findByText('Dan')).toBeInTheDocument();
    expect(screen.getByText('Sam')).toBeInTheDocument();
    expect(screen.getByText('Kid')).toBeInTheDocument();
  });

  it('marks the owner, the profiles with a PIN, and those that may not ask for things', async () => {
    draw();

    const [dan, sam, kid] = await screen.findAllByRole('listitem');

    expect(dan).toHaveTextContent('Owner');
    expect(dan).toHaveTextContent('PIN');
    expect(sam).not.toHaveTextContent('PIN');
    expect(sam).not.toHaveTextContent('No requests');
    expect(kid).toHaveTextContent('No requests');
  });

  it('tells the owner what profiles are for', async () => {
    draw();

    expect(await screen.findByRole('button', { name: 'About Profiles' })).toBeInTheDocument();
  });

  it('says so where the profiles could not be read', async () => {
    listed.mockRejectedValue(new Error('offline'));

    draw();

    expect(
      await screen.findByText(/The profiles on this account couldn’t be read\./),
    ).toBeInTheDocument();
  });

  describe('the owner’s own profile', () => {
    it('can be renamed and given a PIN, but neither limited, removed nor handed on', async () => {
      const actor = draw();

      const row = within((await screen.findByText('Dan')).closest('li') ?? document.body);

      expect(row.getByRole('button', { name: 'Rename Dan' })).toBeEnabled();
      expect(row.getByRole('button', { name: /^PIN for / })).toBeEnabled();
      expect(row.getByRole('button', { name: /^Parental controls for / })).toBeDisabled();
      expect(row.getByRole('button', { name: /^Remove / })).toBeDisabled();

      await openTheMenuOf(actor, 'Dan');

      expect(offered()).toEqual(['Remove the PIN']);
    });
  });

  describe('anybody else’s profile', () => {
    it('can also be given screen time and made the owner from its menu', async () => {
      const actor = draw();

      await openTheMenuOf(actor, 'Sam');

      expect(offered()).toEqual(['Screen time', 'Make owner']);
    });

    it('is never offered as the owner while it is a child’s', async () => {
      holding([DAN, SAM, { ...KID, isKids: true }]);
      const actor = draw();

      await openTheMenuOf(actor, 'Kid');

      expect(offered()).not.toContain('Make owner');
    });
  });

  it('takes a PIN away, once the owner says so', async () => {
    const actor = draw();

    await openTheMenuOf(actor, 'Kid');
    await actor.click(screen.getByRole('menuitem', { name: 'Remove the PIN' }));

    const asked = await screen.findByRole('dialog', { name: 'Remove Kid’s PIN?' });

    expect(
      within(asked).getByText(
        'Anybody using a device signed in to this account can then choose Kid without a PIN.',
      ),
    ).toBeInTheDocument();
    expect(changed).not.toHaveBeenCalled();

    await actor.click(within(asked).getByRole('button', { name: 'Remove the PIN' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${KID.id}/pin`,
        method: 'PUT',
        body: { pin: null },
      });
    });
  });

  it('puts renaming, the PIN and parental controls a press away on their row', async () => {
    const actor = draw();
    const row = within((await screen.findByText('Sam')).closest('li') ?? document.body);

    await actor.click(row.getByRole('button', { name: 'Rename Sam' }));
    expect(await screen.findByRole('dialog', { name: 'Rename Sam' })).toBeInTheDocument();
    await actor.keyboard('{Escape}');

    await actor.click(row.getByRole('button', { name: 'PIN for Sam' }));
    expect(await screen.findByRole('dialog', { name: 'PIN for Sam' })).toBeInTheDocument();
    await actor.keyboard('{Escape}');

    await actor.click(row.getByRole('button', { name: 'Parental controls for Sam' }));
    expect(await screen.findByRole('dialog', { name: 'Parental controls' })).toBeInTheDocument();
  });

  it('renames a profile, keeping its colour', async () => {
    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Rename Sam' }));

    const dialog = await screen.findByRole('dialog', { name: 'Rename Sam' });
    const field = within(dialog).getByLabelText('Name');

    await actor.clear(field);
    await actor.type(field, 'Samantha');
    await actor.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${SAM.id}`,
        method: 'PATCH',
        body: { name: 'Samantha', colour: SAM.colour },
      });
    });
  });

  it('gives a profile a PIN', async () => {
    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'PIN for Sam' }));

    const dialog = await screen.findByRole('dialog', { name: 'PIN for Sam' });

    await actor.type(within(dialog).getByLabelText('New PIN'), '4321');
    await actor.type(within(dialog).getByLabelText('Type the PIN again'), '4321');
    await actor.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${SAM.id}/pin`,
        method: 'PUT',
        body: { pin: '4321' },
      });
    });
  });

  it('opens parental controls for an owner with no PIN, asking for one at the first change, then making it', async () => {
    holding([{ ...DAN, hasPin: false }, SAM]);

    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Parental controls for Sam' }));
    await actor.click(await screen.findByRole('switch', { name: 'Let Sam ask for things' }));

    const asking = await screen.findByRole('dialog', { name: 'PIN for Dan' });

    expect(
      within(asking).getByText(
        'Parental controls only hold if a child can’t get into your profile, so choose a PIN for it first.',
      ),
    ).toBeInTheDocument();
    expect(changed).not.toHaveBeenCalled();

    await actor.type(within(asking).getByLabelText('New PIN'), '4321');
    await actor.type(within(asking).getByLabelText('Type the PIN again'), '4321');
    await actor.click(within(asking).getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith(
        expect.objectContaining({ path: `/${SAM.id}/controls`, body: { mayRequest: false } }),
      );
    });
    expect(changed).toHaveBeenCalledWith({
      path: `/${DAN.id}/pin`,
      method: 'PUT',
      body: { pin: '4321' },
    });
  });

  it('makes a parental control change at once where the owner has a PIN', async () => {
    holding([DAN, SAM]);

    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Parental controls for Sam' }));
    await actor.click(await screen.findByRole('switch', { name: 'Let Sam ask for things' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith(
        expect.objectContaining({ path: `/${SAM.id}/controls`, body: { mayRequest: false } }),
      );
    });
    expect(screen.queryByRole('dialog', { name: 'PIN for Dan' })).not.toBeInTheDocument();
  });

  it('opens a profile’s parental controls', async () => {
    const actor = draw();

    await actor.click(
      within((await screen.findByText('Sam')).closest('li') ?? document.body).getByRole('button', {
        name: 'Parental controls for Sam',
      }),
    );

    const dialog = await screen.findByRole('dialog', { name: 'Parental controls' });

    expect(
      within(dialog).getByText(
        say('screens.householdProfiles.whatNameMayWatchAndDo', { name: 'Sam' }),
      ),
    ).toBeInTheDocument();
    expect(fetchProfileLibraries).toHaveBeenCalledWith(SAM.id, undefined);
  });

  it('shows a profile’s parental controls as they now stand, once one is changed', async () => {
    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Parental controls for Sam' }));

    const kids = await screen.findByRole('switch', { name: 'Make Sam a child profile' });

    expect(kids).not.toBeChecked();

    holding([DAN, { ...SAM, isKids: true }, KID]);
    await actor.click(kids);

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${SAM.id}/controls`,
        method: 'PATCH',
        body: { isKids: true },
      });
    });
    await waitFor(() => {
      expect(screen.getByRole('switch', { name: 'Make Sam a child profile' })).toBeChecked();
    });
  });

  it('goes from a profile’s parental controls to its screen time', async () => {
    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Parental controls for Sam' }));

    const dialog = await screen.findByRole('dialog', { name: 'Parental controls' });

    await actor.click(within(dialog).getByRole('button', { name: 'Set up' }));

    expect(await screen.findByRole('dialog', { name: 'Screen time for Sam' })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Parental controls' })).not.toBeInTheDocument();
    });
  });

  it('goes back to a profile’s parental controls once its screen time is done with', async () => {
    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Parental controls for Sam' }));
    await actor.click(
      within(await screen.findByRole('dialog', { name: 'Parental controls' })).getByRole('button', {
        name: 'Set up',
      }),
    );
    await actor.click(
      within(await screen.findByRole('dialog', { name: 'Screen time for Sam' })).getByRole(
        'button',
        { name: 'Done' },
      ),
    );

    expect(await screen.findByRole('dialog', { name: 'Parental controls' })).toBeInTheDocument();
  });

  it('goes from a profile’s parental controls to the titles it is blocked from', async () => {
    const actor = draw();
    const blocked = say('phone.theAccount.parentalControls.blockedTitles');

    await actor.click(await screen.findByRole('button', { name: 'Parental controls for Sam' }));

    const dialog = await screen.findByRole('dialog', { name: 'Parental controls' });

    await actor.click(
      await within(dialog).findByRole('button', { name: new RegExp(blocked, 'u') }),
    );

    expect(await screen.findByRole('dialog', { name: blocked })).toBeInTheDocument();
    expect(
      await screen.findByText(
        say('phone.theAccount.parentalControls.nothingIsBlockedForName', { name: 'Sam' }),
      ),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Parental controls' })).not.toBeInTheDocument();
    });
  });

  it('goes from a profile’s parental controls to the titles it is allowed', async () => {
    const actor = draw();
    const allowed = say('phone.theAccount.parentalControls.allowedTitles');

    await actor.click(await screen.findByRole('button', { name: 'Parental controls for Sam' }));
    await actor.click(
      await within(await screen.findByRole('dialog', { name: 'Parental controls' })).findByRole(
        'button',
        { name: new RegExp(allowed, 'u') },
      ),
    );

    expect(await screen.findByRole('dialog', { name: allowed })).toBeInTheDocument();
    expect(
      await screen.findByText(
        say('phone.theAccount.parentalControls.nothingIsAllowedForName', { name: 'Sam' }),
      ),
    ).toBeInTheDocument();
  });

  it.each([say('common.done'), say('common.back')])(
    'goes back to the same profile’s parental controls once its titles are put away with %s',
    async (way) => {
      const actor = draw();
      const blocked = say('phone.theAccount.parentalControls.blockedTitles');

      await actor.click(await screen.findByRole('button', { name: 'Parental controls for Sam' }));
      await actor.click(
        await within(await screen.findByRole('dialog', { name: 'Parental controls' })).findByRole(
          'button',
          { name: new RegExp(blocked, 'u') },
        ),
      );
      await actor.click(
        within(await screen.findByRole('dialog', { name: blocked })).getByRole('button', {
          name: way,
        }),
      );

      const controls = await screen.findByRole('dialog', { name: 'Parental controls' });

      expect(
        within(controls).getByText(
          say('screens.householdProfiles.whatNameMayWatchAndDo', { name: 'Sam' }),
        ),
      ).toBeInTheDocument();
      await waitFor(() => {
        expect(screen.queryByRole('dialog', { name: blocked })).not.toBeInTheDocument();
      });
    },
  );

  it('opens a profile’s screen time from its menu', async () => {
    const actor = draw();

    await openTheMenuOf(actor, 'Sam');
    await actor.click(screen.getByRole('menuitem', { name: 'Screen time' }));

    expect(await screen.findByRole('dialog', { name: 'Screen time for Sam' })).toBeInTheDocument();
    expect(fetchProfileScreenTime).toHaveBeenCalledWith(SAM.id, undefined);
  });

  it('closes a profile’s screen time opened from its menu without opening anything else', async () => {
    const actor = draw();

    await openTheMenuOf(actor, 'Sam');
    await actor.click(screen.getByRole('menuitem', { name: 'Screen time' }));
    await actor.click(
      within(await screen.findByRole('dialog', { name: 'Screen time for Sam' })).getByRole(
        'button',
        { name: 'Done' },
      ),
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('removes a profile only once it is confirmed', async () => {
    const actor = draw();

    await actor.click(
      within((await screen.findByText('Sam')).closest('li') ?? document.body).getByRole('button', {
        name: 'Remove Sam',
      }),
    );

    const dialog = await screen.findByRole('dialog', { name: 'Remove Sam?' });

    expect(changed).not.toHaveBeenCalled();

    await actor.click(within(dialog).getByRole('button', { name: 'Remove' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({ path: `/${SAM.id}`, method: 'DELETE' });
    });
  });

  it('warns that removing the owner’s PIN turns screen time off for everyone', async () => {
    const actor = draw();

    await openTheMenuOf(actor, 'Dan');
    await actor.click(screen.getByRole('menuitem', { name: 'Remove the PIN' }));

    const asked = await screen.findByRole('dialog', { name: 'Remove Dan’s PIN?' });

    expect(
      within(asked).getByText(
        'Anybody using a device signed in to this account can then choose Dan without a PIN. Screen time needs the owner’s PIN, so it’s turned off for every profile.',
      ),
    ).toBeInTheDocument();
  });

  it('hands the account to another profile only once it is confirmed', async () => {
    const actor = draw();

    await openTheMenuOf(actor, 'Sam');
    await actor.click(screen.getByRole('menuitem', { name: 'Make owner' }));

    const dialog = await screen.findByRole('dialog', { name: 'Make Sam the owner?' });

    expect(
      within(dialog).getByText(/Sam has no PIN, so screen time is turned off for every profile\./u),
    ).toBeInTheDocument();
    expect(changed).not.toHaveBeenCalled();

    await actor.click(within(dialog).getByRole('button', { name: 'Make owner' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({ path: `/${SAM.id}/owner`, method: 'POST' });
    });
  });

  it('adds a profile in the next colour along', async () => {
    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Add a profile' }));
    await actor.type(screen.getByRole('textbox', { name: 'Add a profile' }), '  Mum  ');
    await actor.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(added).toHaveBeenCalledWith({ name: 'Mum', colour: PROFILE_COLOURS[3] });
    });
    expect(await screen.findByRole('button', { name: 'Add a profile' })).toBeInTheDocument();
    expect(changed).not.toHaveBeenCalled();
  });

  it('adds a kids’ profile, making the new profile a kids’ one once it is there', async () => {
    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Add a profile' }));
    await actor.click(screen.getByRole('button', { name: 'Child' }));
    await actor.type(screen.getByRole('textbox', { name: 'Add a profile' }), 'Mum');
    await actor.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${aProfile(4, 'Mum').id}/controls`,
        method: 'PATCH',
        body: { isKids: true },
      });
    });
    expect(added).toHaveBeenCalledWith({ name: 'Mum', colour: PROFILE_COLOURS[3] });
  });

  it('asks an owner with no PIN for one before adding a kids’ profile, then adds it', async () => {
    holding([{ ...DAN, hasPin: false }, SAM]);

    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Add a profile' }));
    await actor.click(screen.getByRole('button', { name: 'Child' }));
    await actor.type(screen.getByRole('textbox', { name: 'Add a profile' }), 'Mia');
    await actor.click(screen.getByRole('button', { name: 'Add' }));

    const asking = await screen.findByRole('dialog', { name: 'PIN for Dan' });

    expect(added).not.toHaveBeenCalled();

    await actor.type(within(asking).getByLabelText('New PIN'), '4321');
    await actor.type(within(asking).getByLabelText('Type the PIN again'), '4321');
    await actor.click(within(asking).getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(changed).toHaveBeenCalledWith({
        path: `/${aProfile(4, 'Mum').id}/controls`,
        method: 'PATCH',
        body: { isKids: true },
      });
    });
    expect(added).toHaveBeenCalledWith({ name: 'Mia', colour: PROFILE_COLOURS[2] });
    expect(changed).toHaveBeenCalledWith({
      path: `/${DAN.id}/pin`,
      method: 'PUT',
      body: { pin: '4321' },
    });
  });

  it('adds no profile at all where the owner gives up choosing a PIN for a kids’ one', async () => {
    holding([{ ...DAN, hasPin: false }, SAM]);

    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Add a profile' }));
    await actor.click(screen.getByRole('button', { name: 'Child' }));
    await actor.type(screen.getByRole('textbox', { name: 'Add a profile' }), 'Mia');
    await actor.click(screen.getByRole('button', { name: 'Add' }));

    const asking = await screen.findByRole('dialog', { name: 'PIN for Dan' });

    await actor.click(within(asking).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'PIN for Dan' })).not.toBeInTheDocument();
    });
    expect(added).not.toHaveBeenCalled();
    expect(changed).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Add a profile' })).toHaveValue('Mia');
  });

  it('will not add a profile with no name', async () => {
    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Add a profile' }));

    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
  });

  it('keeps the name typed and says why where a profile could not be added', async () => {
    added.mockResolvedValue({ refused: 'An account can hold 6 profiles.' });

    const actor = draw();

    await actor.click(await screen.findByRole('button', { name: 'Add a profile' }));
    await actor.type(screen.getByRole('textbox', { name: 'Add a profile' }), 'Mum');
    await actor.click(screen.getByRole('button', { name: 'Add' }));

    await waitFor(() => {
      expect(notify.failed).toHaveBeenCalledWith('An account can hold 6 profiles.');
    });
    expect(screen.getByRole('textbox', { name: 'Add a profile' })).toHaveValue('Mum');
  });

  it('offers no more once the account holds six', async () => {
    holding([DAN, SAM, KID, aProfile(4, 'Four'), aProfile(5, 'Five'), aProfile(6, 'Six')]);

    draw();

    expect(await screen.findByText('An account can hold 6 profiles.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add a profile' })).not.toBeInTheDocument();
  });

  describe('for an administrator managing somebody else’s account', () => {
    const ACCOUNT = 'account-7';

    it('reads that account’s profiles, and says changes apply at once', async () => {
      const actor = draw(ACCOUNT);

      await actor.hover(await screen.findByRole('button', { name: 'About Profiles' }));

      expect(
        await screen.findByText(/The profiles on this account\. Changes here apply at once/),
      ).toBeInTheDocument();
      expect(listed).toHaveBeenCalledWith(ACCOUNT);
    });

    it('changes that account’s profiles, not their own', async () => {
      const actor = draw(ACCOUNT);

      await actor.click(await screen.findByRole('button', { name: 'Remove Sam' }));
      await actor.click(
        within(await screen.findByRole('dialog', { name: 'Remove Sam?' })).getByRole('button', {
          name: 'Remove',
        }),
      );

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${SAM.id}`,
          method: 'DELETE',
          accountId: ACCOUNT,
        });
      });
    });

    it('adds a kids’ profile to that account', async () => {
      const actor = draw(ACCOUNT);

      await actor.click(await screen.findByRole('button', { name: 'Add a profile' }));
      await actor.click(screen.getByRole('button', { name: 'Child' }));
      await actor.type(screen.getByRole('textbox', { name: 'Add a profile' }), 'Mum');
      await actor.click(screen.getByRole('button', { name: 'Add' }));

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith({
          path: `/${aProfile(4, 'Mum').id}/controls`,
          method: 'PATCH',
          body: { isKids: true },
          accountId: ACCOUNT,
        });
      });
      expect(added).toHaveBeenCalledWith({
        name: 'Mum',
        colour: PROFILE_COLOURS[3],
        accountId: ACCOUNT,
      });
    });

    it('never asks for the owner’s PIN, leaving that to the server', async () => {
      holding([{ ...DAN, hasPin: false }, SAM]);

      const actor = draw(ACCOUNT);

      await actor.click(await screen.findByRole('button', { name: 'Parental controls for Sam' }));
      await actor.click(await screen.findByRole('switch', { name: 'Let Sam ask for things' }));

      await waitFor(() => {
        expect(changed).toHaveBeenCalledWith(
          expect.objectContaining({
            path: `/${SAM.id}/controls`,
            body: { mayRequest: false },
            accountId: ACCOUNT,
          }),
        );
      });
      expect(screen.queryByRole('dialog', { name: 'PIN for Dan' })).not.toBeInTheDocument();
    });

    it('adds a kids’ profile without asking for the owner’s PIN', async () => {
      holding([{ ...DAN, hasPin: false }, SAM]);

      const actor = draw(ACCOUNT);

      await actor.click(await screen.findByRole('button', { name: 'Add a profile' }));
      await actor.click(screen.getByRole('button', { name: 'Child' }));
      await actor.type(screen.getByRole('textbox', { name: 'Add a profile' }), 'Mia');
      await actor.click(screen.getByRole('button', { name: 'Add' }));

      await waitFor(() => {
        expect(added).toHaveBeenCalledWith({
          name: 'Mia',
          colour: PROFILE_COLOURS[2],
          accountId: ACCOUNT,
        });
      });
      expect(screen.queryByRole('dialog', { name: 'PIN for Dan' })).not.toBeInTheDocument();
    });

    it('opens the parental controls of one of them on that account', async () => {
      const actor = draw(ACCOUNT);

      await actor.click(await screen.findByRole('button', { name: 'Parental controls for Sam' }));

      await screen.findByRole('dialog', { name: 'Parental controls' });

      await waitFor(() => {
        expect(fetchProfileLibraries).toHaveBeenCalledWith(SAM.id, ACCOUNT);
      });
      await waitFor(() => {
        expect(fetchProfileTitles).toHaveBeenCalledWith(SAM.id, ACCOUNT);
      });
    });

    it('opens the screen time of one of them on that account', async () => {
      const actor = draw(ACCOUNT);

      await openTheMenuOf(actor, 'Sam');
      await actor.click(screen.getByRole('menuitem', { name: 'Screen time' }));

      await screen.findByRole('dialog', { name: 'Screen time for Sam' });

      await waitFor(() => {
        expect(fetchProfileScreenTime).toHaveBeenCalledWith(SAM.id, ACCOUNT);
      });
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(HouseholdProfiles.displayName).toBe('HouseholdProfiles');
  });
});
