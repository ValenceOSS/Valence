import { Text } from 'react-native';
import { fireEvent, render, userEvent, waitFor } from '@testing-library/react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchProfiles } from '@ValenceClient/profiles/fetchProfiles';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { useProfileChange } from '@ValenceClient/profiles/useProfileChange';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { sendAPhoto } from '@ValenceMobile/platform/sendAPhoto';
import type {
  AFaceChoice,
  AFaceEditorProps,
} from '@ValenceMobile/components/AFaceEditor/AFaceEditor.types';
import { TheProfile } from './TheProfile';

const mockChoice: AFaceChoice = {
  avatar: { kind: 'photo', isVideo: false, frame: null, hasFramedPicture: false },
  colour: '#3a7be8',
  file: 'file:///photos/me.jpg',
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

const change = jest.fn<Promise<boolean>, Parameters<ReturnType<typeof useProfileChange>>>();

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

jest.mock('@ValenceClient/about/useServerHas');

jest.mock('@ValenceClient/profiles/useProfileChange');

jest.mock('@ValenceMobile/platform/sendAPhoto', () => ({ sendAPhoto: jest.fn() }));

jest.mock('@ValenceMobile/components/AFaceEditor/AFaceEditor', () => ({
  AFaceEditor: (props: AFaceEditorProps) => mockEditor(props),
}));

jest.mock('@ValenceClient/profiles/fetchProfiles', () => ({
  ...jest.requireActual<object>('@ValenceClient/profiles/fetchProfiles'),
  fetchProfiles: jest.fn(),
}));

beforeEach(() => {
  change.mockReset();
  change.mockResolvedValue(true);
  jest.mocked(useProfileChange).mockReturnValue(change);
  jest.mocked(sendAPhoto).mockReset();
  jest.mocked(sendAPhoto).mockResolvedValue(null);
  jest.mocked(useServerHas).mockReturnValue(true);
  installPlatform(aFakePlatform());
  jest.mocked(fetchProfiles).mockResolvedValue([aProfile()]);
  jest
    .mocked(fetchProfileList)
    .mockResolvedValue({ profiles: [aProfile()], chosenProfileId: aProfile().id });
});

describe('TheProfile', () => {
  it('keeps a new name once somebody is done typing it, with no Save to press', async () => {
    const drawn = await render(<TheProfile />, { wrapper: CacheScope });
    const name = await drawn.findByLabelText('Name');

    await fireEvent.changeText(name, 'Danie');
    await fireEvent.changeText(name, 'Daniel');

    expect(change).not.toHaveBeenCalled();

    await fireEvent(name, 'submitEditing');

    expect(change).toHaveBeenCalledWith({ name: 'Daniel' });
    expect(drawn.queryByText('Save')).toBeNull();
  });

  it('keeps a new name when somebody leaves the field, and only once', async () => {
    const drawn = await render(<TheProfile />, { wrapper: CacheScope });
    const name = await drawn.findByLabelText('Name');

    await fireEvent.changeText(name, '  Daniel  ');
    await fireEvent(name, 'submitEditing');
    await fireEvent(name, 'blur');

    expect(change).toHaveBeenCalledTimes(1);
    expect(change).toHaveBeenCalledWith({ name: 'Daniel' });
  });

  it('keeps the old name where the field is left empty', async () => {
    const drawn = await render(<TheProfile />, { wrapper: CacheScope });
    const name = await drawn.findByLabelText('Name');

    await fireEvent.changeText(name, '   ');
    await fireEvent(name, 'blur');

    expect(change).not.toHaveBeenCalled();
    expect(drawn.getByDisplayValue(aProfile().name)).toBeTruthy();
  });

  it('says a name was not kept, and leaves it in the field to try again', async () => {
    change.mockResolvedValue(false);

    const drawn = await render(<TheProfile />, { wrapper: CacheScope });
    const name = await drawn.findByLabelText('Name');

    await fireEvent.changeText(name, 'Daniel');
    await fireEvent(name, 'blur');

    expect(await drawn.findByText('Couldn’t save your changes.')).toBeTruthy();
    expect(drawn.getByDisplayValue('Daniel')).toBeTruthy();
  });

  it('sends a photo chosen in the editor, then keeps it as the picture with its colour', async () => {
    const drawn = await render(<TheProfile />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByText('Change picture'));
    await userEvent.press(drawn.getByText('use this face'));

    await waitFor(() => {
      expect(change).toHaveBeenCalledWith({ avatar: mockChoice.avatar, colour: mockChoice.colour });
    });
    expect(sendAPhoto).toHaveBeenCalledWith(
      `/api/profiles/${aProfile().id}/photo`,
      mockChoice.file,
    );
  });

  it('says why a photo was turned down, and keeps nothing', async () => {
    jest.mocked(sendAPhoto).mockResolvedValue('That photo is too large.');

    const drawn = await render(<TheProfile />, { wrapper: CacheScope });

    await userEvent.press(await drawn.findByText('Change picture'));
    await userEvent.press(drawn.getByText('use this face'));

    expect(await drawn.findByText('That photo is too large.')).toBeTruthy();
    expect(change).not.toHaveBeenCalled();
  });

  it('holds who the profile is and nothing about playback or the home page', async () => {
    const drawn = await render(<TheProfile />, { wrapper: CacheScope });

    await drawn.findByLabelText('Name');

    expect(drawn.queryByText('Playback')).toBeNull();
    expect(drawn.queryByLabelText('Seasonal rows')).toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(TheProfile.displayName).toBe('TheProfile');
  });
});
