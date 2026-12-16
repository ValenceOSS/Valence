import { Alert, Text } from 'react-native';
import { act, fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import type { ViewerProfile } from '@ValenceContracts/schemas/ViewerProfile';
import { say } from '@ValenceI18n/say';
import type {
  AFaceChoice,
  AFaceEditorProps,
} from '@ValenceMobile/components/AFaceEditor/AFaceEditor.types';
import { sendAPhoto } from '@ValenceMobile/platform/sendAPhoto';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { TheManagedProfile } from './TheManagedProfile';

const mockChoice: AFaceChoice = {
  avatar: { kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false },
  colour: '#8b5ce8',
  file: 'file:///photos/sam.jpg',
};

const mockEditor = ({ isOpen, onUse }: AFaceEditorProps) =>
  isOpen ? (
    <Text
      onPress={() => {
        onUse(mockChoice);
      }}
    >
      use this face
    </Text>
  ) : null;

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

jest.mock('@ValenceClient/profiles/changeProfiles', () => ({ changeProfiles: jest.fn() }));

jest.mock('@ValenceMobile/platform/sendAPhoto', () => ({ sendAPhoto: jest.fn() }));

jest.mock('@ValenceMobile/components/AFaceEditor/AFaceEditor', () => ({
  AFaceEditor: (props: AFaceEditorProps) => mockEditor(props),
}));

const OWNER = aProfile({ hasPin: true });

const SAM = aProfile({
  id: '00000000-0000-4000-8000-000000000003',
  name: 'Sam',
  colour: '#3a8ee8',
  isOwner: false,
});

/**
 * Has the account hold the owner and one other profile.
 *
 * @param sam - The other profile, as it stands.
 */
const holding = (sam: ViewerProfile) => {
  jest
    .mocked(fetchProfileList)
    .mockResolvedValue({ profiles: [OWNER, sam], chosenProfileId: OWNER.id });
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
 * Answers the question last asked with the choice of that name.
 *
 * @param choice - The choice pressed.
 */
const answer = async (choice: string) => {
  await act(() => {
    jest
      .spyOn(Alert, 'alert')
      .mock.calls.at(-1)?.[2]
      ?.find((button) => button.text === choice)
      ?.onPress?.();
  });
};

beforeEach(() => {
  jest.mocked(useServerHas).mockReturnValue(true);
  installPlatform(aFakePlatform());
  jest.mocked(changeProfiles).mockReset().mockResolvedValue(null);
  jest.mocked(sendAPhoto).mockReset().mockResolvedValue(null);
  holding(SAM);
});

describe('TheManagedProfile', () => {
  it('says the profiles could not be read', async () => {
    jest.mocked(fetchProfileList).mockRejectedValue(new Error('offline'));

    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(
      await screen.findByText(say('screens.householdProfiles.theProfilesCouldNotBeRead')),
    ).toBeTruthy();
  });

  it('shows its picture, then its name, its colour, what it may reach, and last making it the owner or removing it', async () => {
    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    await screen.findByDisplayValue('Sam');

    const words = theWordsInOrder();
    const order = [
      say('common.changePicture'),
      say('common.name'),
      say('common.colour'),
      say('common.access'),
      say('screens.householdProfiles.parentalControls'),
      say('screens.householdProfiles.setAPin'),
      say('screens.householdProfiles.makeOwner'),
      say('common.forgetName', { name: 'Sam' }),
    ].map((word) => words.indexOf(word));

    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((one, other) => one - other));
    expect(
      screen.queryByRole('button', { name: say('screens.householdProfiles.removeThePin') }),
    ).toBeNull();
  });

  it('opens its parental controls', async () => {
    const onOpen = jest.fn();

    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={onOpen} />, {
      wrapper: CacheScope,
    });
    await userEvent.press(
      await screen.findByRole('button', {
        name: say('screens.householdProfiles.parentalControls'),
      }),
    );

    expect(onOpen).toHaveBeenCalledWith('controls');
  });

  it('offers the owner’s own profile no parental controls, and no way to hand it over or remove it', async () => {
    await render(<TheManagedProfile profileId={OWNER.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    await screen.findByDisplayValue(OWNER.name);

    expect(
      screen.queryByRole('button', { name: say('screens.householdProfiles.parentalControls') }),
    ).toBeNull();
    expect(
      screen.queryByRole('button', { name: say('screens.householdProfiles.makeOwner') }),
    ).toBeNull();
    expect(
      screen.queryByRole('button', { name: say('common.forgetName', { name: OWNER.name }) }),
    ).toBeNull();
  });

  it('offers no parental controls on a server too old to keep them', async () => {
    jest.mocked(useServerHas).mockReturnValue(false);
    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    await screen.findByDisplayValue(SAM.name);

    expect(
      screen.queryByRole('button', { name: say('screens.householdProfiles.parentalControls') }),
    ).toBeNull();
  });

  it('never makes a child’s profile the owner, though it can be removed', async () => {
    holding({ ...SAM, isKids: true });

    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(
      await screen.findByRole('button', { name: say('common.forgetName', { name: 'Sam' }) }),
    ).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: say('screens.householdProfiles.makeOwner') }),
    ).toBeNull();
  });

  it('keeps a new name once somebody leaves the field', async () => {
    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    const name = await screen.findByLabelText(say('common.name'));

    await fireEvent.changeText(name, '  Samuel  ');
    await fireEvent(name, 'blur');

    expect(changeProfiles).toHaveBeenCalledWith({
      path: `/${SAM.id}`,
      method: 'PATCH',
      body: { name: 'Samuel', colour: SAM.colour },
    });
  });

  it('keeps the old name where the field is left empty or unchanged', async () => {
    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    const name = await screen.findByLabelText(say('common.name'));

    await fireEvent.changeText(name, '   ');
    await fireEvent(name, 'blur');
    await fireEvent.changeText(name, 'Sam');
    await fireEvent(name, 'submitEditing');

    expect(changeProfiles).not.toHaveBeenCalled();
    expect(screen.getByDisplayValue('Sam')).toBeTruthy();
  });

  it('sends a photo chosen in the editor, then keeps it as the picture with its colour', async () => {
    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    await userEvent.press(await screen.findByText(say('common.changePicture')));
    await userEvent.press(screen.getByText('use this face'));

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith({
        path: `/${SAM.id}`,
        method: 'PATCH',
        body: { name: 'Sam', colour: mockChoice.colour, avatar: mockChoice.avatar },
      });
    });
    expect(sendAPhoto).toHaveBeenCalledWith(`/api/profiles/${SAM.id}/photo`, mockChoice.file);
  });

  it('says why a photo was turned down, and keeps nothing', async () => {
    jest.mocked(sendAPhoto).mockResolvedValue('That photo is too large.');

    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    await userEvent.press(await screen.findByText(say('common.changePicture')));
    await userEvent.press(screen.getByText('use this face'));

    expect(await screen.findByText('That photo is too large.')).toBeTruthy();
    expect(changeProfiles).not.toHaveBeenCalled();
  });

  it('sets a PIN for the profile', async () => {
    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    await userEvent.press(
      await screen.findByRole('button', { name: say('screens.householdProfiles.setAPin') }),
    );

    expect(
      screen.getByText(say('screens.householdProfiles.pinForName', { name: 'Sam' })),
    ).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText(say('screens.whoIsWatching.newPin')), '1357');
    await fireEvent.changeText(
      screen.getByLabelText(say('screens.whoIsWatching.typeThePinAgain')),
      '1357',
    );
    await userEvent.press(screen.getByRole('button', { name: say('common.save') }));

    await waitFor(() => {
      expect(changeProfiles).toHaveBeenCalledWith({
        path: `/${SAM.id}/pin`,
        method: 'PUT',
        body: { pin: '1357' },
      });
    });
  });

  it('changes a PIN the profile has, or takes it off once asked', async () => {
    holding({ ...SAM, hasPin: true });
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });

    expect(
      await screen.findByRole('button', { name: say('screens.householdProfiles.changeThePin') }),
    ).toBeTruthy();

    await userEvent.press(
      screen.getByRole('button', { name: say('screens.householdProfiles.removeThePin') }),
    );

    expect(changeProfiles).not.toHaveBeenCalled();

    await answer(say('screens.householdProfiles.removeThePin'));

    expect(changeProfiles).toHaveBeenCalledWith({
      path: `/${SAM.id}/pin`,
      method: 'PUT',
      body: { pin: null },
    });
  });

  it('makes the profile the owner once asked', async () => {
    const asking = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);

    await render(<TheManagedProfile profileId={SAM.id} onGone={jest.fn()} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    await userEvent.press(
      await screen.findByRole('button', { name: say('screens.householdProfiles.makeOwner') }),
    );

    expect(asking).toHaveBeenLastCalledWith(
      say('screens.householdProfiles.makeNameTheOwner', { name: 'Sam' }),
      say('screens.householdProfiles.nameBecomesTheOwnerWithoutAPin', { name: 'Sam' }),
      expect.any(Array),
    );

    await answer(say('screens.householdProfiles.makeOwner'));

    expect(changeProfiles).toHaveBeenCalledWith({ path: `/${SAM.id}/owner`, method: 'POST' });
  });

  it('removes the profile once asked, and goes back to the rest', async () => {
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const onGone = jest.fn();

    await render(<TheManagedProfile profileId={SAM.id} onGone={onGone} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    await userEvent.press(
      await screen.findByRole('button', { name: say('common.forgetName', { name: 'Sam' }) }),
    );

    expect(onGone).not.toHaveBeenCalled();

    await answer(say('common.forget'));

    expect(changeProfiles).toHaveBeenCalledWith({ path: `/${SAM.id}`, method: 'DELETE' });
    await waitFor(() => {
      expect(onGone).toHaveBeenCalled();
    });
  });

  it('stays, saying why, where the profile could not be removed', async () => {
    jest.mocked(changeProfiles).mockResolvedValue('Valence could not be reached.');
    jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const onGone = jest.fn();

    await render(<TheManagedProfile profileId={SAM.id} onGone={onGone} onOpen={jest.fn()} />, {
      wrapper: CacheScope,
    });
    await userEvent.press(
      await screen.findByRole('button', { name: say('common.forgetName', { name: 'Sam' }) }),
    );
    await answer(say('common.forget'));

    expect(await screen.findByText('Valence could not be reached.')).toBeTruthy();
    expect(onGone).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheManagedProfile.displayName).toBe('TheManagedProfile');
  });
});
