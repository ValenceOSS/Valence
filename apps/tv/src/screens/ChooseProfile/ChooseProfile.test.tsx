import { NO_PROFILE_CONTROLS } from '@ValenceContracts/constants/NO_PROFILE_CONTROLS';
import { act, render, userEvent, waitFor } from '@testing-library/react-native';
import { chooseProfile } from '@ValenceClient/profiles/chooseProfile';
import { checkThePassword } from '@ValenceClient/profiles/checkThePassword';
import { ChooseProfile } from '@ValenceTv/screens/ChooseProfile/ChooseProfile';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import type { Spot } from '@ValenceTv/components/Flight/Flight.types';
import { DEFAULT_DISCORD_PRESENCE } from '@ValenceContracts/schemas/DiscordPresence';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';
import { pressThePin } from '@ValenceTv/testing/pressThePin';

jest.mock('@ValenceClient/profiles/chooseProfile', () => ({ chooseProfile: jest.fn() }));

jest.mock('@ValenceClient/profiles/checkThePassword', () => ({ checkThePassword: jest.fn() }));

jest.mock('@ValenceTv/layout/whereOnScreen', () => ({
  whereOnScreen: () => Promise.resolve({ x: 10, y: 20, width: 200, height: 200 }),
}));

const chosen = jest.mocked(chooseProfile);

const checked = jest.mocked(checkThePassword);

const aProfile = (
  id: string,
  name: string,
  overrides: Partial<ViewerProfile> = {},
): ViewerProfile => ({
  id,
  name,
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
  mayRequest: true,
  createdAt: '2026-09-19T00:00:00.000Z',
  updatedAt: '2026-09-19T00:00:00.000Z',
  ...overrides,
});

const JO = aProfile('00000000-0000-4000-8000-000000000001', 'Jo', { isOwner: true, hasPin: true });

const SAM = aProfile('00000000-0000-4000-8000-000000000002', 'Sam');

const draw = (onChosen = jest.fn(), onSignOut = jest.fn(), profiles = [JO, SAM]) =>
  render(
    <ChooseProfile
      profiles={profiles}
      onChosen={onChosen}
      onLitBy={jest.fn()}
      onSignOut={onSignOut}
      isArriving={false}
      isMarkArriving={false}
      onFaceAt={jest.fn()}
      onPicked={jest.fn()}
      onMarkAt={jest.fn()}
    />,
  );

type Drawn = Awaited<ReturnType<typeof draw>>;

const typeInto = async (field: string, words: string, drawn: Drawn) => {
  const [, box] = drawn.getAllByLabelText(field);

  if (box !== undefined) {
    await userEvent.type(box, words);
  }
};

const toThePin = async (drawn: Drawn) => {
  await userEvent.press(drawn.getByRole('button', { name: 'Jo' }));
  await drawn.findByRole('button', { name: '1' });
};

const aMomentPasses = async () => {
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 300);
    });
  });
};

beforeEach(() => {
  chosen.mockReset();
  checked.mockReset();
});

describe('ChooseProfile', () => {
  it('titles the faces by whose account it is, and shows a face for everybody on it', async () => {
    const drawn = await draw();

    expect(drawn.getByText('Jo’s profiles')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Jo' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Sam' })).toBeTruthy();
  });

  it('asks who is watching where nobody on it owns the account', async () => {
    const drawn = await draw(jest.fn(), jest.fn(), [SAM]);

    expect(drawn.getByText('Who’s watching?')).toBeTruthy();
  });

  it('says under a face that it needs a PIN before it can be used', async () => {
    const drawn = await draw(jest.fn(), jest.fn(), [JO, { ...SAM, needsAPin: true }]);

    expect(drawn.getByText('PIN setup required')).toBeTruthy();
  });

  it('asks for the account’s password and a new PIN where the profile needs a PIN, saying why', async () => {
    chosen.mockResolvedValue({ kind: 'needsPassword', reason: 'This profile needs a PIN.' });

    const drawn = await draw();

    await userEvent.press(drawn.getByRole('button', { name: 'Sam' }));

    expect(await drawn.findByText('This profile needs a PIN.')).toBeTruthy();
    expect(drawn.getAllByLabelText('Password').length).toBeGreaterThan(0);
  });

  it('chooses a face without a PIN straight away', async () => {
    chosen.mockResolvedValue({ kind: 'chosen', profile: SAM });

    const onChosen = jest.fn();
    const drawn = await draw(onChosen);

    await userEvent.press(drawn.getByRole('button', { name: 'Sam' }));

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalled();
    });
    expect(chosen).toHaveBeenCalledWith(SAM.id, {});
  });

  it('ignores a second face pressed while the first is being chosen', async () => {
    chosen.mockReturnValue(new Promise(() => undefined));

    const drawn = await draw();

    await userEvent.press(drawn.getByRole('button', { name: 'Sam' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Sam' }));
    await userEvent.press(drawn.getByRole('button', { name: 'Jo' }));

    expect(chosen).toHaveBeenCalledTimes(1);
    expect(drawn.queryByRole('button', { name: '1' })).toBeNull();
  });

  it('asks for the PIN of a face that has one before asking the server anything', async () => {
    const drawn = await draw();

    await toThePin(drawn);

    expect(drawn.getByText('Jo')).toBeTruthy();
    expect(drawn.getByText('PIN')).toBeTruthy();
    expect(drawn.getByRole('button', { name: '1' })).toHaveProp('hasTVPreferredFocus', true);
    expect(chosen).not.toHaveBeenCalled();
  });

  it('tells where the face picked was, for it to fly from onto the PIN screen', async () => {
    const onPicked = jest.fn<void, [ViewerProfile, Spot]>();
    const drawn = await render(
      <ChooseProfile
        profiles={[JO, SAM]}
        onChosen={jest.fn()}
        onLitBy={jest.fn()}
        onSignOut={jest.fn()}
        isArriving={false}
        isMarkArriving={false}
        onFaceAt={jest.fn()}
        onPicked={onPicked}
        onMarkAt={jest.fn()}
      />,
    );

    await toThePin(drawn);

    await waitFor(() => {
      expect(onPicked).toHaveBeenCalledTimes(1);
    });

    const [picked, from] = onPicked.mock.calls[0] ?? [];

    expect(picked).toBe(JO);
    expect(from?.width).toBeGreaterThan(0);
    expect(from?.height).toBeGreaterThan(0);
  });

  it('will not send a PIN shorter than four digits', async () => {
    const drawn = await draw();

    await toThePin(drawn);
    await pressThePin(drawn, '123');
    await aMomentPasses();

    expect(chosen).not.toHaveBeenCalled();
  });

  it('sends the PIN the moment its last digit is in, and lets the profile in once it is right', async () => {
    chosen.mockResolvedValue({ kind: 'chosen', profile: JO });

    const onChosen = jest.fn();
    const drawn = await draw(onChosen);

    await toThePin(drawn);
    await pressThePin(drawn, '1234');

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalled();
    });
    expect(chosen).toHaveBeenCalledWith(JO.id, { pin: '1234' });
  });

  it('keeps the pad where it is while a PIN is checked, ignoring what is pressed meanwhile', async () => {
    chosen.mockReturnValue(new Promise(() => undefined));

    const drawn = await draw();

    await toThePin(drawn);
    await pressThePin(drawn, '1234');

    await waitFor(() => {
      expect(chosen).toHaveBeenCalledTimes(1);
    });

    await userEvent.press(drawn.getByRole('button', { name: 'Delete' }));
    await pressThePin(drawn, '5');
    await aMomentPasses();

    expect(drawn.getByRole('button', { name: '5' })).not.toBeDisabled();
    expect(chosen).toHaveBeenCalledTimes(1);
  });

  it('says the PIN was wrong and holds the profile in for another go', async () => {
    chosen.mockResolvedValue({ kind: 'needsPin', reason: 'That PIN isn’t right.' });

    const onChosen = jest.fn();
    const drawn = await draw(onChosen);

    await toThePin(drawn);
    await pressThePin(drawn, '9999');

    expect(await drawn.findByText('That PIN isn’t right.')).toBeTruthy();
    expect(drawn.getByRole('button', { name: '1' })).toBeTruthy();
    expect(onChosen).not.toHaveBeenCalled();
  });

  it('starts the PIN afresh after a wrong one, rather than adding to it', async () => {
    chosen
      .mockResolvedValueOnce({ kind: 'needsPin', reason: 'That PIN isn’t right.' })
      .mockResolvedValueOnce({ kind: 'chosen', profile: JO });

    const drawn = await draw();

    await toThePin(drawn);
    await pressThePin(drawn, '9999');
    await drawn.findByText('That PIN isn’t right.');
    await pressThePin(drawn, '1234');

    await waitFor(() => {
      expect(chosen).toHaveBeenLastCalledWith(JO.id, { pin: '1234' });
    });
  });

  it('says why a face was refused on the row of faces', async () => {
    chosen.mockResolvedValue({ kind: 'refused', reason: 'Valence couldn’t be reached.' });

    const drawn = await draw();

    await userEvent.press(drawn.getByRole('button', { name: 'Sam' }));

    expect(await drawn.findByText('Valence couldn’t be reached.')).toBeTruthy();
    expect(drawn.getByText('Jo’s profiles')).toBeTruthy();
  });

  describe('a PIN the owner must choose', () => {
    const toTheNewPin = async (onChosen = jest.fn()) => {
      chosen.mockResolvedValueOnce({
        kind: 'needsNewPin',
        reason: 'Others share this account, so your profile needs a PIN.',
      });

      const drawn = await draw(onChosen);

      await userEvent.press(drawn.getByRole('button', { name: 'Sam' }));
      await drawn.findByText('Choose a PIN');

      return drawn;
    };

    it('asks for one, saying why', async () => {
      const drawn = await toTheNewPin();

      expect(
        drawn.getByText('Others share this account, so your profile needs a PIN.'),
      ).toBeTruthy();
      expect(drawn.getByText('New PIN')).toBeTruthy();
    });

    it('asks for it again once it is typed', async () => {
      const drawn = await toTheNewPin();

      await pressThePin(drawn, '2468');

      expect(await drawn.findByText('Type the PIN again')).toBeTruthy();
      expect(chosen).toHaveBeenCalledTimes(1);
    });

    it('says when the two do not match, and will not send them', async () => {
      const drawn = await toTheNewPin();

      await pressThePin(drawn, '1234');
      await drawn.findByText('Type the PIN again');
      await pressThePin(drawn, '1235');

      expect(await drawn.findByText('Those PINs don’t match.')).toBeTruthy();
      expect(chosen).toHaveBeenCalledTimes(1);
    });

    it('sends the new PIN once both match', async () => {
      const onChosen = jest.fn();
      const drawn = await toTheNewPin(onChosen);

      chosen.mockResolvedValueOnce({ kind: 'chosen', profile: SAM });

      await pressThePin(drawn, '2468');
      await drawn.findByText('Type the PIN again');
      await pressThePin(drawn, '2468');

      await waitFor(() => {
        expect(onChosen).toHaveBeenCalled();
      });
      expect(chosen).toHaveBeenLastCalledWith(SAM.id, { newPin: '2468' });
    });
  });

  describe('a forgotten PIN', () => {
    const toForgotten = async (onChosen = jest.fn()) => {
      const drawn = await draw(onChosen);

      await toThePin(drawn);
      await userEvent.press(drawn.getByRole('button', { name: 'Forgot PIN?' }));

      return drawn;
    };

    it('asks for the account’s password first', async () => {
      const drawn = await toForgotten();

      expect(
        drawn.getByText('Enter the account’s password, then choose a new PIN for Jo.'),
      ).toBeTruthy();
      expect(drawn.getByRole('button', { name: 'Password' })).toBeTruthy();
      expect(drawn.getByRole('button', { name: 'Continue' })).toBeDisabled();
      expect(drawn.queryByText('New PIN')).toBeNull();
    });

    it('checks the password before asking for a new PIN', async () => {
      checked.mockResolvedValue(null);

      const drawn = await toForgotten();

      await typeInto('Password', 'hunter2', drawn);
      await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));

      expect(await drawn.findByText('New PIN')).toBeTruthy();
      expect(checked).toHaveBeenCalledWith(JO.id, 'hunter2');
      expect(chosen).not.toHaveBeenCalled();
    });

    it('says why the password was refused, and asks for it again', async () => {
      checked.mockResolvedValue('That password isn’t right.');

      const drawn = await toForgotten();

      await typeInto('Password', 'hunter3', drawn);
      await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));

      expect(await drawn.findByText('That password isn’t right.')).toBeTruthy();
      expect(drawn.getByRole('button', { name: 'Password' })).toBeTruthy();
      expect(drawn.queryByText('New PIN')).toBeNull();
    });

    it('ignores Continue pressed again while the password is checked', async () => {
      checked.mockReturnValue(new Promise(() => undefined));

      const drawn = await toForgotten();

      await typeInto('Password', 'hunter2', drawn);
      await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));
      await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));

      expect(checked).toHaveBeenCalledTimes(1);
      expect(drawn.getByRole('button', { name: 'Continue' })).not.toBeDisabled();
    });

    it('sends the password and the new PIN together once both are typed twice alike', async () => {
      checked.mockResolvedValue(null);
      chosen.mockResolvedValue({ kind: 'chosen', profile: JO });

      const onChosen = jest.fn();
      const drawn = await toForgotten(onChosen);

      await typeInto('Password', 'hunter2', drawn);
      await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));
      await drawn.findByText('New PIN');
      await pressThePin(drawn, '5678');
      await drawn.findByText('Type the PIN again');
      await pressThePin(drawn, '5678');

      await waitFor(() => {
        expect(onChosen).toHaveBeenCalled();
      });
      expect(chosen).toHaveBeenCalledWith(JO.id, { password: 'hunter2', newPin: '5678' });
    });

    it('asks for the password again where the server refuses it with the new PIN', async () => {
      checked.mockResolvedValue(null);
      chosen.mockResolvedValue({ kind: 'refused', reason: 'That password isn’t right.' });

      const drawn = await toForgotten();

      await typeInto('Password', 'hunter2', drawn);
      await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));
      await drawn.findByText('New PIN');
      await pressThePin(drawn, '5678');
      await drawn.findByText('Type the PIN again');
      await pressThePin(drawn, '5678');

      expect(await drawn.findByText('That password isn’t right.')).toBeTruthy();
      expect(drawn.getByRole('button', { name: 'Password' })).toBeTruthy();
    });
  });

  it('goes back to the faces when somebody picked the wrong person', async () => {
    const drawn = await draw();

    await toThePin(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Someone else' }));

    expect(drawn.getByText('Jo’s profiles')).toBeTruthy();
    expect(drawn.queryByRole('button', { name: '1' })).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ChooseProfile.displayName).toBe('ChooseProfile');
  });

  it('lets whoever holds the remote sign out without choosing anybody', async () => {
    const onSignOut = jest.fn();
    const drawn = await draw(jest.fn(), onSignOut);

    await userEvent.press(drawn.getByRole('button', { name: 'Sign out' }));

    expect(onSignOut).toHaveBeenCalled();
    expect(chosen).not.toHaveBeenCalled();
  });
});
