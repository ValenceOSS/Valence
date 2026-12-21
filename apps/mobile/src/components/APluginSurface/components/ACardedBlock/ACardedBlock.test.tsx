import { render, userEvent, within } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import type { SurfaceBlock } from '@ValenceSDK/surface/SurfaceBlockSchema';
import { ACardedBlock } from './ACardedBlock';

const SYNC = { id: 'sync' };

const FORGET = { id: 'forget' };

const TWO_BUTTONS: SurfaceBlock = {
  type: 'section',
  title: 'Your account',
  children: [
    { type: 'button', label: 'Sync now', action: SYNC },
    { type: 'button', label: 'Forget me', tone: 'danger', action: FORGET },
  ],
};

const MAY = {
  pluginId: 'anilist',
  fields: {},
  onField: jest.fn(),
  onAct: jest.fn(),
  onFlip: jest.fn(),
  isActing: false,
  pressed: null,
};

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => 'https://valence.test' }));
  MAY.onAct.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('ACardedBlock', () => {
  it('draws a heading as strong words', async () => {
    const drawn = await render(
      <ACardedBlock {...MAY} block={{ type: 'heading', text: 'Your account' }} />,
    );

    expect(drawn.getByText('Your account')).toBeTruthy();
  });

  it('draws a notice as its title over its words', async () => {
    const drawn = await render(
      <ACardedBlock
        {...MAY}
        block={{ type: 'notice', tone: 'warning', title: 'Signed out', text: 'Sign in again.' }}
      />,
    );

    expect(drawn.getByText('Signed out')).toBeTruthy();
    expect(drawn.getByText('Sign in again.')).toBeTruthy();
  });

  it('draws a button as a row, and carries out its action when pressed', async () => {
    const drawn = await render(
      <ACardedBlock {...MAY} block={{ type: 'button', label: 'Sync now', action: SYNC }} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Sync now' }));

    expect(MAY.onAct).toHaveBeenCalledWith(SYNC);
  });

  it('draws a section’s title over each of its blocks', async () => {
    const drawn = await render(<ACardedBlock {...MAY} block={TWO_BUTTONS} />);

    expect(drawn.getByText('Your account')).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Sync now' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Forget me' })).toBeTruthy();
  });

  it('spins only the button pressed, and every button waits for it', async () => {
    const drawn = await render(
      <ACardedBlock {...MAY} block={TWO_BUTTONS} isActing pressed={SYNC} />,
    );

    const pressed = drawn.getByRole('button', { name: 'Sync now' });
    const other = drawn.getByRole('button', { name: 'Forget me' });

    expect(within(pressed).getByLabelText('Reading')).toBeTruthy();
    expect(within(other).queryByLabelText('Reading')).toBeNull();
    expect(pressed).toBeDisabled();
    expect(other).toBeDisabled();
  });

  it('spins nothing while nothing is being carried out', async () => {
    const drawn = await render(<ACardedBlock {...MAY} block={TWO_BUTTONS} pressed={SYNC} />);

    expect(drawn.queryByLabelText('Reading')).toBeNull();
    expect(drawn.getByRole('button', { name: 'Sync now' })).not.toBeDisabled();
  });

  it('opens a link that is safe to open', async () => {
    const opening = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    opening.mockClear();

    const drawn = await render(
      <ACardedBlock
        {...MAY}
        block={{ type: 'link', label: 'Open AniList', url: 'https://anilist.co' }}
      />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Open AniList' }));

    expect(opening).toHaveBeenCalledWith('https://anilist.co');
  });

  it('does not open a link that is not over https', async () => {
    const opening = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);

    opening.mockClear();

    const drawn = await render(
      <ACardedBlock
        {...MAY}
        block={{ type: 'link', label: 'Open AniList', url: 'http://anilist.co' }}
      />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Open AniList' }));

    expect(opening).not.toHaveBeenCalled();
  });

  it('draws nothing for a divider', async () => {
    const drawn = await render(<ACardedBlock {...MAY} block={{ type: 'divider' }} />);

    expect(drawn.toJSON()).toBeNull();
  });

  it('draws words as they are drawn outside a card', async () => {
    const drawn = await render(
      <ACardedBlock {...MAY} block={{ type: 'text', text: 'Connects your AniList account.' }} />,
    );

    expect(drawn.getByText('Connects your AniList account.')).toBeTruthy();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ACardedBlock.displayName).toBe('ACardedBlock');
  });
});
