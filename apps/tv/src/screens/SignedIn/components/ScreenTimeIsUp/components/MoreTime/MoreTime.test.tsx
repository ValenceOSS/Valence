import { BackHandler, TVEventControl } from 'react-native';
import { render, userEvent, waitFor } from '@testing-library/react-native';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { askForMoreTime } from '@ValenceClient/screenTime/askForMoreTime';
import { MoreTime } from '@ValenceTv/screens/SignedIn/components/ScreenTimeIsUp/components/MoreTime/MoreTime';
import { tokens } from '@ValenceTv/theme/tokens';

jest.mock('@ValenceClient/screenTime/askForMoreTime', () => ({ askForMoreTime: jest.fn() }));

const asking = jest.mocked(askForMoreTime);

const draw = (onCancel = jest.fn()) =>
  render(<MoreTime onCancel={onCancel} />, { wrapper: CacheScope });

type Drawn = Awaited<ReturnType<typeof draw>>;

const typeThePin = async (words: string, drawn: Drawn) => {
  const [, box] = drawn.getAllByLabelText('Owner’s PIN');

  if (box !== undefined) {
    await userEvent.type(box, words);
  }
};

beforeEach(() => {
  asking.mockReset();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('MoreTime', () => {
  it('says the owner’s PIN is needed, and offers 15 minutes, 30, an hour or a length of its own', async () => {
    const drawn = await draw();

    expect(
      drawn.getByText('Whoever owns the account can give more time with their PIN.'),
    ).toHaveStyle({ color: tokens.colours.muted });
    expect(drawn.getByRole('button', { name: '15 min' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: '30 min' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: '1 h' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Custom' })).toBeTruthy();
  });

  it('will not give the time before a whole PIN is typed', async () => {
    const drawn = await draw();

    await typeThePin('12', drawn);

    expect(drawn.getByRole('button', { name: /^Add / })).toBeDisabled();
  });

  it('gives the time chosen with the owner’s PIN', async () => {
    asking.mockResolvedValue(null);

    const drawn = await draw();

    await userEvent.press(drawn.getByRole('button', { name: '1 h' }));
    await typeThePin('2468', drawn);
    await userEvent.press(drawn.getByRole('button', { name: /^Add / }));

    await waitFor(() => {
      expect(asking).toHaveBeenCalledWith(60, '2468');
    });
  });

  it('steps a length of its own up and down in fives', async () => {
    asking.mockResolvedValue(null);

    const drawn = await draw();

    expect(drawn.queryByRole('button', { name: '5 minutes more' })).toBeNull();

    await userEvent.press(drawn.getByRole('button', { name: 'Custom' }));
    await userEvent.press(drawn.getByRole('button', { name: '5 minutes more' }));
    await userEvent.press(drawn.getByRole('button', { name: '5 minutes more' }));
    await userEvent.press(drawn.getByRole('button', { name: '5 minutes less' }));
    await typeThePin('2468', drawn);
    await userEvent.press(drawn.getByRole('button', { name: 'Add 20 min' }));

    await waitFor(() => {
      expect(asking).toHaveBeenCalledWith(20, '2468');
    });
  });

  it('says why the time was refused', async () => {
    asking.mockResolvedValue('That PIN isn’t right.');

    const drawn = await draw();

    await typeThePin('1111', drawn);
    await userEvent.press(drawn.getByRole('button', { name: /^Add / }));

    expect(await drawn.findByText('That PIN isn’t right.')).toBeTruthy();
  });

  it('is put away by cancelling', async () => {
    const onCancel = jest.fn();
    const drawn = await draw(onCancel);

    await userEvent.press(drawn.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalled();
  });

  it('is put away by Menu', async () => {
    const pressed: { back: Parameters<typeof BackHandler.addEventListener>[1] | null } = {
      back: null,
    };

    jest.spyOn(TVEventControl, 'enableTVMenuKey').mockImplementation(() => undefined);
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_type, handler) => {
      pressed.back = handler;

      return { remove: () => undefined };
    });

    const onCancel = jest.fn();

    await draw(onCancel);

    pressed.back?.({ type: 'hardwareBackPress', timeStamp: 0 });

    expect(onCancel).toHaveBeenCalled();
  });
});
