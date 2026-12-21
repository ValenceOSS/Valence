import * as Haptics from 'expo-haptics';
import { act, render, userEvent, waitFor } from '@testing-library/react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { forgetPlatform, installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { chooseProfile } from '@ValenceClient/profiles/chooseProfile';
import type { ProfileChoice } from '@ValenceClient/profiles/chooseProfile';
import { checkThePassword } from '@ValenceClient/profiles/checkThePassword';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { THE_CARRIED } from '@ValenceMobile/carrying/THE_CARRIED';
import { MARK_TAG } from '@ValenceMobile/carrying/MARK_TAG';
import { faceTag } from '@ValenceMobile/carrying/faceTag';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { typeOnThePad } from '@ValenceMobile/testing/typeOnThePad';
import { AWhoIsWatching } from './AWhoIsWatching';

jest.mock('@ValenceClient/profiles/chooseProfile', () => ({ chooseProfile: jest.fn() }));

jest.mock('@ValenceClient/profiles/checkThePassword', () => ({ checkThePassword: jest.fn() }));

const chosen = jest.mocked(chooseProfile);

const checked = jest.mocked(checkThePassword);

const DAN = aProfile({ hasPin: true });

const OPEN_DAN = aProfile({ hasPin: false });

const SAM = aProfile({
  id: '00000000-0000-4000-8000-000000000002',
  name: 'Sam',
  isOwner: false,
});

const TITLE = 'Dan’s profiles';

const draw = (
  onChosen = jest.fn(),
  onSignOut = jest.fn(),
  profiles: ViewerProfile[] = [DAN, SAM],
) =>
  render(<AWhoIsWatching profiles={profiles} onChosen={onChosen} onSignOut={onSignOut} />, {
    wrapper: CacheScope,
  });

type Drawn = Awaited<ReturnType<typeof draw>>;

const toThePin = async (drawn: Drawn) => {
  await userEvent.press(drawn.getByRole('button', { name: 'Dan' }));
};

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => 'http://one.local:8420' }));
  chosen.mockReset();
  checked.mockReset();
  jest.mocked(Haptics.notificationAsync).mockClear();
  jest.spyOn(THE_CARRIED, 'carry').mockImplementation(() => undefined);
});

afterEach(() => {
  forgetPlatform();
  jest.restoreAllMocks();
});

describe('AWhoIsWatching', () => {
  it('asks whose profile is watching and shows a face for everybody on the account', async () => {
    const drawn = await draw();

    expect(drawn.getByText(TITLE)).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Dan' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Sam' })).toBeTruthy();
  });

  it('names only the face in the middle, the owner’s to begin with', async () => {
    const drawn = await draw();

    expect(drawn.getAllByText('Dan')).toHaveLength(1);
    expect(drawn.queryByText('Sam')).toBeNull();
  });

  it('says beneath the face in the middle that it needs a PIN where it does', async () => {
    const drawn = await draw(jest.fn(), jest.fn(), [{ ...OPEN_DAN, needsAPin: true }, SAM]);

    expect(drawn.getByText('PIN setup required')).toBeTruthy();
  });

  it('says nothing of a PIN beneath a face in the middle that needs none', async () => {
    const drawn = await draw();

    expect(drawn.queryByText('PIN setup required')).toBeNull();
  });

  it('chooses the face in the middle without a PIN straight away', async () => {
    chosen.mockResolvedValue({ kind: 'chosen', profile: OPEN_DAN });

    const onChosen = jest.fn();
    const drawn = await draw(onChosen, jest.fn(), [OPEN_DAN, SAM]);

    await userEvent.press(drawn.getByRole('button', { name: 'Dan' }));

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalled();
    });
    expect(chosen).toHaveBeenCalledWith(OPEN_DAN.id, {});
  });

  it('chooses the face in the middle when somebody presses continue', async () => {
    chosen.mockResolvedValue({ kind: 'chosen', profile: OPEN_DAN });

    const onChosen = jest.fn();
    const drawn = await draw(onChosen, jest.fn(), [OPEN_DAN, SAM]);

    await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalled();
    });
    expect(chosen).toHaveBeenCalledWith(OPEN_DAN.id, {});
  });

  it('carries both the mark and the face on to the next screen once a profile is chosen', async () => {
    chosen.mockResolvedValue({ kind: 'chosen', profile: OPEN_DAN });

    const onChosen = jest.fn();
    const drawn = await draw(onChosen, jest.fn(), [OPEN_DAN, SAM]);

    await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalled();
    });
    expect(THE_CARRIED.carry).toHaveBeenCalledWith([MARK_TAG, faceTag(OPEN_DAN.id)]);
  });

  it('brings a face to the middle when it is pressed beside it, rather than choosing it', async () => {
    const drawn = await draw(jest.fn(), jest.fn(), [OPEN_DAN, SAM]);

    await userEvent.press(drawn.getByRole('button', { name: 'Sam' }));

    expect(chosen).not.toHaveBeenCalled();
    expect(drawn.getByText(TITLE)).toBeTruthy();
  });

  it('asks for the PIN of a face that has one before asking the server anything', async () => {
    const drawn = await draw();

    await toThePin(drawn);

    expect(drawn.getByText('PIN')).toBeTruthy();
    expect(drawn.getByText('Dan')).toBeTruthy();
    expect(drawn.getByRole('button', { name: '1' })).toBeTruthy();
    expect(chosen).not.toHaveBeenCalled();
    expect(THE_CARRIED.carry).toHaveBeenCalledWith([faceTag(DAN.id)]);
  });

  it('will not send a PIN shorter than four digits', async () => {
    const drawn = await draw();

    await toThePin(drawn);
    await typeOnThePad('123');
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, 300);
      });
    });

    expect(chosen).not.toHaveBeenCalled();
  });

  it('sends the PIN once its fourth digit is in, and lets the profile in once it is right', async () => {
    chosen.mockResolvedValue({ kind: 'chosen', profile: DAN });

    const onChosen = jest.fn();
    const drawn = await draw(onChosen);

    await toThePin(drawn);
    await typeOnThePad('1234');

    await waitFor(() => {
      expect(onChosen).toHaveBeenCalled();
    });
    expect(chosen).toHaveBeenCalledWith(DAN.id, { pin: '1234' });
  });

  it('says the PIN was wrong with a buzz, and empties it for another go', async () => {
    chosen.mockResolvedValue({ kind: 'needsPin', reason: 'That PIN isn’t right.' });

    const onChosen = jest.fn();
    const drawn = await draw(onChosen);

    await toThePin(drawn);
    await typeOnThePad('9999');

    expect(await drawn.findByText('That PIN isn’t right.')).toBeTruthy();
    expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);

    await typeOnThePad('5678');

    await waitFor(() => {
      expect(chosen).toHaveBeenLastCalledWith(DAN.id, { pin: '5678' });
    });
    expect(onChosen).not.toHaveBeenCalled();
  });

  it('marks a child profile on the row of faces', async () => {
    const drawn = await draw(jest.fn(), jest.fn(), [DAN, { ...SAM, isKids: true }]);

    expect(drawn.getAllByLabelText('Child profile', { includeHiddenElements: true })).toHaveLength(
      1,
    );
  });

  it('names a child profile as one to a screen reader', async () => {
    const drawn = await draw(jest.fn(), jest.fn(), [DAN, { ...SAM, name: 'Mia', isKids: true }]);

    expect(drawn.getByRole('button', { name: 'Mia, child profile' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Dan' })).toBeTruthy();
  });

  it('says why a face was refused beneath the row of faces', async () => {
    chosen.mockResolvedValue({ kind: 'refused', reason: 'Valence couldn’t be reached.' });

    const drawn = await draw(jest.fn(), jest.fn(), [OPEN_DAN, SAM]);

    await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));

    expect(await drawn.findByText('Valence couldn’t be reached.')).toBeTruthy();
    expect(drawn.getByText(TITLE)).toBeTruthy();
  });

  it('asks for the account’s password where the profile needs a PIN, saying why', async () => {
    chosen.mockResolvedValueOnce({ kind: 'needsPassword', reason: 'This profile needs a PIN.' });

    const drawn = await draw(jest.fn(), jest.fn(), [OPEN_DAN, SAM]);

    await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));

    expect(await drawn.findByText('This profile needs a PIN.')).toBeTruthy();
    expect(drawn.getByLabelText('Password')).toBeTruthy();
    expect(drawn.queryByText('New PIN')).toBeNull();
  });

  describe('a PIN the owner must choose', () => {
    const toTheNewPin = async (onChosen = jest.fn()) => {
      chosen.mockResolvedValueOnce({
        kind: 'needsNewPin',
        reason: 'Others share this account, so your profile needs a PIN.',
      });

      const drawn = await draw(onChosen, jest.fn(), [OPEN_DAN, SAM]);

      await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));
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

    it('asks for it again once it is typed in full', async () => {
      const drawn = await toTheNewPin();

      await typeOnThePad('2468');

      expect(await drawn.findByText('Type the PIN again')).toBeTruthy();
      expect(chosen).toHaveBeenCalledTimes(1);
    });

    it('says when the two do not match, and will not send them', async () => {
      const drawn = await toTheNewPin();

      await typeOnThePad('1234');
      await drawn.findByText('Type the PIN again');
      await typeOnThePad('1235');

      expect(await drawn.findByText('Those PINs don’t match.')).toBeTruthy();
      expect(drawn.getByText('New PIN')).toBeTruthy();
      expect(chosen).toHaveBeenCalledTimes(1);
    });

    it('sends the new PIN once both match', async () => {
      const onChosen = jest.fn();
      const drawn = await toTheNewPin(onChosen);

      chosen.mockResolvedValueOnce({ kind: 'chosen', profile: OPEN_DAN });

      await typeOnThePad('2468');
      await drawn.findByText('Type the PIN again');
      await typeOnThePad('2468');

      await waitFor(() => {
        expect(onChosen).toHaveBeenCalled();
      });
      expect(chosen).toHaveBeenLastCalledWith(OPEN_DAN.id, { newPin: '2468' });
    });
  });

  describe('a forgotten PIN', () => {
    const toForgotten = async (onChosen = jest.fn()) => {
      const drawn = await draw(onChosen);

      await toThePin(drawn);
      await userEvent.press(drawn.getByRole('button', { name: 'Forgot PIN?' }));

      return drawn;
    };

    const givingThePassword = async (drawn: Drawn) => {
      await userEvent.type(drawn.getByLabelText('Password'), 'hunter2');
      await userEvent.press(drawn.getByRole('button', { name: 'Continue' }));
    };

    it('asks for the account’s password first', async () => {
      const drawn = await toForgotten();

      expect(
        drawn.getByText('Enter the account’s password, then choose a new PIN for Dan.'),
      ).toBeTruthy();
      expect(drawn.getByLabelText('Password')).toBeTruthy();
      expect(drawn.queryByText('New PIN')).toBeNull();
    });

    it('will not check an empty password', async () => {
      const drawn = await toForgotten();

      expect(drawn.getByRole('button', { name: 'Continue' })).toBeDisabled();
      expect(checked).not.toHaveBeenCalled();
    });

    it('checks the password, and only then asks for a new PIN', async () => {
      checked.mockResolvedValue(null);

      const drawn = await toForgotten();

      await givingThePassword(drawn);

      expect(await drawn.findByText('New PIN')).toBeTruthy();
      expect(checked).toHaveBeenCalledWith(DAN.id, 'hunter2');
      expect(chosen).not.toHaveBeenCalled();
    });

    it('says why a wrong password was refused under the field, and asks for no new PIN', async () => {
      checked.mockResolvedValue('That password isn’t right.');

      const drawn = await toForgotten();

      await givingThePassword(drawn);

      expect(await drawn.findByText('That password isn’t right.')).toBeTruthy();
      expect(drawn.getByLabelText('Password')).toBeTruthy();
      expect(drawn.queryByText('New PIN')).toBeNull();
      expect(Haptics.notificationAsync).toHaveBeenCalledWith(
        Haptics.NotificationFeedbackType.Error,
      );
    });

    it('sends the password and the new PIN together', async () => {
      checked.mockResolvedValue(null);
      chosen.mockResolvedValue({ kind: 'chosen', profile: DAN });

      const onChosen = jest.fn();
      const drawn = await toForgotten(onChosen);

      await givingThePassword(drawn);
      await drawn.findByText('New PIN');
      await typeOnThePad('5678');
      await drawn.findByText('Type the PIN again');
      await typeOnThePad('5678');

      await waitFor(() => {
        expect(onChosen).toHaveBeenCalled();
      });
      expect(chosen).toHaveBeenCalledWith(DAN.id, { password: 'hunter2', newPin: '5678' });
    });
  });

  it('goes back to the faces when somebody picked the wrong person', async () => {
    const drawn = await draw();

    await toThePin(drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Someone else' }));

    expect(drawn.getByText(TITLE)).toBeTruthy();
    expect(drawn.queryByText('PIN')).toBeNull();
  });

  it('ignores an answer that comes after somebody went back to the faces', async () => {
    let answer: (choice: ProfileChoice) => void = () => undefined;

    chosen.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const onChosen = jest.fn();
    const drawn = await draw(onChosen);

    await toThePin(drawn);
    await typeOnThePad('1234');
    await waitFor(() => {
      expect(chosen).toHaveBeenCalled();
    });
    await userEvent.press(drawn.getByRole('button', { name: 'Someone else' }));
    await act(async () => {
      answer({ kind: 'chosen', profile: DAN });
      await Promise.resolve();
    });

    expect(onChosen).not.toHaveBeenCalled();
    expect(drawn.getByText(TITLE)).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AWhoIsWatching.displayName).toBe('AWhoIsWatching');
  });

  it('lets whoever holds the phone sign out without choosing anybody', async () => {
    const onSignOut = jest.fn();
    const drawn = await draw(jest.fn(), onSignOut);

    await userEvent.press(drawn.getByRole('button', { name: 'Sign out' }));

    expect(onSignOut).toHaveBeenCalled();
    expect(chosen).not.toHaveBeenCalled();
  });
});
