import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { addProfile } from '@ValenceClient/profiles/addProfile';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { MOST_PROFILES } from '@ValenceContracts/constants/MOST_PROFILES';
import { colourOfTheNextProfile } from '@ValenceContracts/functions/colourOfTheNextProfile';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { say } from '@ValenceI18n/say';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { Alert } from 'react-native';
import { TheProfiles } from './TheProfiles';

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

jest.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: jest.fn() }));

jest.mock('@ValenceClient/profiles/addProfile', () => ({ addProfile: jest.fn() }));

const SAM = aProfile({
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Sam',
  colour: '#3a8ee8',
  isOwner: false,
});

const ADD_SOMEBODY = say('screens.setupWizard.householdStep.addSomebody');

const SHEET_GONE_MS = 3000;

/**
 * Has the account hold these profiles.
 *
 * @param profiles - The profiles.
 */
const holding = (profiles: ViewerProfile[]) => {
  jest
    .mocked(fetchProfileList)
    .mockResolvedValue({ profiles, chosenProfileId: profiles[0]?.id ?? null });
};

/**
 * Opens the sheet that adds somebody, names them and says whether they are a child.
 *
 * @param name - What to call them.
 * @param isChild - Whether they are a child.
 */
const adding = async (name: string, isChild: boolean) => {
  await userEvent.press(await screen.findByRole('button', { name: ADD_SOMEBODY }));
  await fireEvent.changeText(screen.getByLabelText(say('common.name')), name);

  if (isChild) {
    await userEvent.press(
      screen.getByRole('button', { name: say('screens.householdProfiles.child') }),
    );
  }

  await userEvent.press(screen.getByRole('button', { name: say('common.add') }));
};

beforeEach(() => {
  installPlatform(aFakePlatform());
  jest.mocked(changeProfiles).mockReset().mockResolvedValue(null);
  jest.mocked(addProfile).mockReset();
  holding([aProfile({ hasPin: true }), SAM]);
});

describe('TheProfiles', () => {
  it('lists every profile, and opens the one pressed', async () => {
    const onOpen = jest.fn();

    await render(<TheProfiles onOpen={onOpen} />, { wrapper: CacheScope });

    expect(await screen.findByRole('button', { name: aProfile().name })).toBeTruthy();

    await userEvent.press(screen.getByRole('button', { name: 'Sam' }));

    expect(onOpen).toHaveBeenCalledWith(SAM.id);
  });

  it('says the profiles could not be read', async () => {
    jest.mocked(fetchProfileList).mockRejectedValue(new Error('offline'));

    await render(<TheProfiles onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(
      await screen.findByText(say('screens.householdProfiles.theProfilesCouldNotBeRead')),
    ).toBeTruthy();
  });

  it('says the account is full rather than offering to add somebody once it is', async () => {
    holding(
      Array.from({ length: MOST_PROFILES }, (_, at) =>
        aProfile({ id: `00000000-0000-4000-8000-00000000010${at}`, name: `Person ${at}` }),
      ),
    );

    await render(<TheProfiles onOpen={jest.fn()} />, { wrapper: CacheScope });

    expect(
      await screen.findByText(say('screens.householdProfiles.anAccountHoldsSixProfiles')),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: ADD_SOMEBODY })).toBeNull();
  });

  it('adds nobody until they are named', async () => {
    await render(<TheProfiles onOpen={jest.fn()} />, { wrapper: CacheScope });
    await userEvent.press(await screen.findByRole('button', { name: ADD_SOMEBODY }));

    expect(screen.getByRole('button', { name: say('common.add') })).toBeDisabled();

    await fireEvent.changeText(screen.getByLabelText(say('common.name')), '   ');

    expect(screen.getByRole('button', { name: say('common.add') })).toBeDisabled();
  });

  it('adds somebody by name, in the next colour, as a grown-up unless told otherwise', async () => {
    jest.mocked(addProfile).mockResolvedValue({
      added: aProfile({ id: '00000000-0000-4000-8000-000000000004', name: 'Alex', isOwner: false }),
    });

    await render(<TheProfiles onOpen={jest.fn()} />, { wrapper: CacheScope });
    await adding('  Alex  ', false);

    await waitFor(() => {
      expect(addProfile).toHaveBeenCalledWith({ name: 'Alex', colour: colourOfTheNextProfile(2) });
    });
    expect(changeProfiles).not.toHaveBeenCalled();
  });

  it('says why somebody could not be added, and keeps the sheet open', async () => {
    jest.mocked(addProfile).mockResolvedValue({ refused: 'That name is taken.' });

    await render(<TheProfiles onOpen={jest.fn()} />, { wrapper: CacheScope });
    await adding('Sam', false);

    expect(await screen.findByText('That name is taken.')).toBeTruthy();
    expect(screen.getByDisplayValue('Sam')).toBeTruthy();
  });

  it('makes somebody added as a child a child’s profile, where the owner has a PIN', async () => {
    jest.mocked(addProfile).mockResolvedValue({
      added: aProfile({ id: '00000000-0000-4000-8000-000000000004', name: 'Alex', isOwner: false }),
    });

    await render(<TheProfiles onOpen={jest.fn()} />, { wrapper: CacheScope });
    await adding('Alex', true);

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith({
        path: '/00000000-0000-4000-8000-000000000004/controls',
        method: 'PATCH',
        body: { isKids: true },
      });
    });
  });

  it('asks the owner for a PIN first, before adding somebody as a child', async () => {
    const owner = aProfile();

    holding([owner, SAM]);
    jest.mocked(addProfile).mockResolvedValue({
      added: aProfile({ id: '00000000-0000-4000-8000-000000000004', name: 'Alex', isOwner: false }),
    });

    await render(<TheProfiles onOpen={jest.fn()} />, { wrapper: CacheScope });
    await adding('Alex', true);

    expect(
      await screen.findByText(
        say('screens.householdProfiles.chooseYourPinFirst'),
        {},
        { timeout: SHEET_GONE_MS },
      ),
    ).toBeTruthy();
    expect(changeProfiles).not.toHaveBeenCalled();
    expect(addProfile).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByLabelText(say('screens.whoIsWatching.newPin')), '2468');
    await fireEvent.changeText(
      screen.getByLabelText(say('screens.whoIsWatching.typeThePinAgain')),
      '2468',
    );
    await userEvent.press(screen.getByRole('button', { name: say('common.save') }));

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith({
        path: '/00000000-0000-4000-8000-000000000004/controls',
        method: 'PATCH',
        body: { isKids: true },
      });
    });
    expect(changeProfiles).toHaveBeenNthCalledWith(1, {
      path: `/${owner.id}/pin`,
      method: 'PUT',
      body: { pin: '2468' },
    });
  });

  it('adds nobody as a child where the owner puts the PIN sheet away', async () => {
    holding([aProfile(), SAM]);

    await render(<TheProfiles onOpen={jest.fn()} />, { wrapper: CacheScope });
    await adding('Alex', true);

    expect(
      await screen.findByText(
        say('screens.householdProfiles.chooseYourPinFirst'),
        {},
        { timeout: SHEET_GONE_MS },
      ),
    ).toBeTruthy();

    const close = screen
      .getAllByRole('button', { name: say('common.close'), includeHiddenElements: true })
      .at(-1);

    if (close === undefined) {
      throw new Error('There is no way to put the sheet away.');
    }

    await userEvent.press(close);

    await waitFor(() => {
      expect(screen.queryByText(say('screens.householdProfiles.chooseYourPinFirst'))).toBeNull();
    });
    expect(addProfile).not.toHaveBeenCalled();
    expect(changeProfiles).not.toHaveBeenCalled();
  });

  it('says why somebody added could not be made a child’s profile', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    jest.mocked(addProfile).mockResolvedValue({
      added: aProfile({ id: '00000000-0000-4000-8000-000000000004', name: 'Alex', isOwner: false }),
    });
    jest.mocked(changeProfiles).mockResolvedValue('Only the owner can change that.');

    await render(<TheProfiles onOpen={jest.fn()} />, { wrapper: CacheScope });
    await adding('Alex', true);

    await waitFor(
      () => {
        expect(alert).toHaveBeenCalledWith('Only the owner can change that.');
      },
      { timeout: SHEET_GONE_MS },
    );
    alert.mockRestore();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheProfiles.displayName).toBe('TheProfiles');
  });
});
