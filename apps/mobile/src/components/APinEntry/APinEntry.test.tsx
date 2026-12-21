import { render, userEvent, waitFor } from '@testing-library/react-native';
import { getStringAsync, hasStringAsync } from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { AccessibilityInfo } from 'react-native';
import { APinEntry } from './APinEntry';

jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn(() => Promise.resolve(true)),
  hasStringAsync: jest.fn(() => Promise.resolve(false)),
  getStringAsync: jest.fn(() => Promise.resolve('')),
}));

const ASKS = {
  label: 'PIN for Dan',
  onValueChange: jest.fn(),
  onFull: jest.fn(),
  error: null,
  wrongs: 0,
  isAccepted: false,
  isBusy: false,
};

beforeEach(() => {
  ASKS.onValueChange.mockClear();
  ASKS.onFull.mockClear();
  jest.mocked(Haptics.notificationAsync).mockClear();
  jest.mocked(hasStringAsync).mockClear().mockResolvedValue(false);
  jest.mocked(getStringAsync).mockClear().mockResolvedValue('');
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('APinEntry', () => {
  it('says what the PIN is for over a pad to type it on', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="" />);

    expect(drawn.getByText('PIN for Dan')).toBeTruthy();
    expect(drawn.getByRole('button', { name: '1' })).toBeTruthy();
    expect(drawn.getByRole('button', { name: 'Delete' })).toBeTruthy();
  });

  it('adds each digit pressed to those typed so far', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="12" />);

    await userEvent.press(drawn.getByRole('button', { name: '3' }));

    expect(ASKS.onValueChange).toHaveBeenCalledWith('123');
    expect(ASKS.onFull).not.toHaveBeenCalled();
  });

  it('sends the PIN a moment after its fourth digit is in', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="123" />);

    await userEvent.press(drawn.getByRole('button', { name: '4' }));

    expect(ASKS.onValueChange).toHaveBeenCalledWith('1234');
    await waitFor(() => {
      expect(ASKS.onFull).toHaveBeenCalledWith('1234');
    });
  });

  it('takes no more digits once all four are in', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="1234" />);

    await userEvent.press(drawn.getByRole('button', { name: '5' }));

    expect(ASKS.onValueChange).not.toHaveBeenCalled();
  });

  it('takes the last digit away, or every digit when the key is held', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="12" />);

    await userEvent.press(drawn.getByRole('button', { name: 'Delete' }));

    expect(ASKS.onValueChange).toHaveBeenLastCalledWith('1');

    await userEvent.longPress(drawn.getByRole('button', { name: 'Delete' }));

    expect(ASKS.onValueChange).toHaveBeenLastCalledWith('');
  });

  it('takes no digits while the PIN is being checked', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="" isBusy />);

    expect(drawn.getByRole('button', { name: '1' })).toBeDisabled();
  });

  it('takes no digits once the PIN was right', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="1234" isAccepted />);

    expect(drawn.getByRole('button', { name: '1' })).toBeDisabled();
  });

  it('says what was wrong, aloud too', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    const drawn = await render(<APinEntry {...ASKS} value="" error="That PIN is wrong." />);

    expect(drawn.getByText('That PIN is wrong.')).toBeTruthy();
    expect(announce).toHaveBeenCalledWith('That PIN is wrong.');
  });

  it('buzzes for a wrong PIN typed after it appeared', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="" />);

    expect(Haptics.notificationAsync).not.toHaveBeenCalled();

    await drawn.rerender(<APinEntry {...ASKS} value="" error="That PIN is wrong." wrongs={1} />);

    expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
  });

  it('does not buzz for a PIN that was already wrong when it appeared', async () => {
    await render(<APinEntry {...ASKS} value="" error="That PIN is wrong." wrongs={2} />);

    expect(Haptics.notificationAsync).not.toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Error,
    );
  });

  it('buzzes again for the next wrong PIN after one it appeared with', async () => {
    const drawn = await render(
      <APinEntry {...ASKS} value="" error="That PIN is wrong." wrongs={2} />,
    );

    await drawn.rerender(<APinEntry {...ASKS} value="" error="That PIN is wrong." wrongs={3} />);

    expect(Haptics.notificationAsync).toHaveBeenCalledWith(Haptics.NotificationFeedbackType.Error);
  });

  it('gives the tap of something that worked once the PIN was right', async () => {
    await render(<APinEntry {...ASKS} value="1234" isAccepted />);

    expect(Haptics.notificationAsync).toHaveBeenCalledWith(
      Haptics.NotificationFeedbackType.Success,
    );
  });

  it('writes something else to do in the pad’s empty corner', async () => {
    const onForgot = jest.fn();
    const drawn = await render(
      <APinEntry {...ASKS} value="" corner={{ label: 'Forgot PIN?', onPress: onForgot }} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Forgot PIN?' }));

    expect(onForgot).toHaveBeenCalledTimes(1);
  });

  it('shows the digits of a code that is not kept secret', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="38" digits={6} isShown />);

    expect(drawn.getAllByText('3', { includeHiddenElements: true })).toHaveLength(2);
    expect(drawn.getAllByText('8', { includeHiddenElements: true })).toHaveLength(2);
    expect(drawn.getAllByText('5', { includeHiddenElements: true })).toHaveLength(1);
  });

  it('shows no digits of a PIN, only the keys of its pad', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="38" />);

    expect(drawn.getAllByText('3', { includeHiddenElements: true })).toHaveLength(1);
  });

  it('offers no paste key unless a code may have been copied', async () => {
    const drawn = await render(<APinEntry {...ASKS} value="" />);

    expect(drawn.queryByRole('button', { name: 'Paste' })).toBeNull();
    expect(hasStringAsync).not.toHaveBeenCalled();
  });

  it('takes a whole code copied elsewhere as it opens', async () => {
    jest.mocked(hasStringAsync).mockResolvedValue(true);
    jest.mocked(getStringAsync).mockResolvedValue('123 456');

    await render(<APinEntry {...ASKS} value="" digits={6} canPaste />);

    await waitFor(() => {
      expect(ASKS.onFull).toHaveBeenCalledWith('123456');
    });
    expect(ASKS.onValueChange).toHaveBeenCalledWith('123456');
  });

  it('leaves alone something copied that is not a whole code', async () => {
    jest.mocked(hasStringAsync).mockResolvedValue(true);
    jest.mocked(getStringAsync).mockResolvedValue('Your code is 12-34-56');

    await render(<APinEntry {...ASKS} value="" digits={6} canPaste />);
    await waitFor(() => {
      expect(getStringAsync).toHaveBeenCalled();
    });

    expect(ASKS.onValueChange).not.toHaveBeenCalled();
  });

  it('pastes the digits of whatever was copied when the paste key is pressed', async () => {
    jest.mocked(hasStringAsync).mockResolvedValue(true);
    jest.mocked(getStringAsync).mockResolvedValue('Your code is 12-34-56');

    const drawn = await render(<APinEntry {...ASKS} value="" digits={6} canPaste />);

    await userEvent.press(drawn.getByRole('button', { name: 'Paste' }));

    await waitFor(() => {
      expect(ASKS.onValueChange).toHaveBeenCalledWith('123456');
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(APinEntry.displayName).toBe('APinEntry');
  });
});
