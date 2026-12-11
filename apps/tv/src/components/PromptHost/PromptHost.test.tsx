import { BackHandler } from 'react-native';
import { act, render, userEvent } from '@testing-library/react-native';
import { PromptHost } from '@ValenceTv/components/PromptHost/PromptHost';
import { askOnScreen, putThePromptAway } from '@ValenceTv/navigation/prompts';

const PRESS = { type: 'hardwareBackPress', timeStamp: 0 };

afterEach(async () => {
  await act(() => {
    putThePromptAway();
  });
  jest.restoreAllMocks();
});

describe('PromptHost', () => {
  it('draws nothing while nothing is asked', async () => {
    const drawn = await render(<PromptHost />);

    expect(drawn.toJSON()).toBeNull();
  });

  it('draws every answer to a question put on the screen, and puts it away once one is chosen', async () => {
    const picked = jest.fn();
    const drawn = await render(<PromptHost />);

    await act(() => {
      askOnScreen({
        title: 'Request its album',
        message: 'Low Tide by Mara Quill isn’t in your library.',
        buttons: [
          ...['One', 'Two', 'Three', 'Four', 'Five', 'Six'].map((text) => ({
            text,
            onPress: () => {
              picked(text);
            },
          })),
          { text: 'Cancel', style: 'cancel' as const },
        ],
      });
    });

    expect(drawn.getByText('Request its album')).toBeTruthy();
    expect(drawn.getAllByRole('button')).toHaveLength(7);

    await userEvent.press(drawn.getByRole('button', { name: 'Five' }));

    expect(picked).toHaveBeenCalledWith('Five');
    expect(drawn.queryByText('Request its album')).toBeNull();
  });

  it('answers with the choice that changes nothing when Back is pressed', async () => {
    const held: { press: Parameters<typeof BackHandler.addEventListener>[1] | null } = {
      press: null,
    };

    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_type, handler) => {
      held.press = handler;

      return { remove: jest.fn() };
    });

    const cancelled = jest.fn();
    const drawn = await render(<PromptHost />);

    await act(() => {
      askOnScreen({
        title: 'Request this song',
        buttons: [
          { text: 'This song', onPress: jest.fn() },
          { text: 'Cancel', style: 'cancel', onPress: cancelled },
        ],
      });
    });
    await act(() => {
      held.press?.(PRESS);
    });

    expect(cancelled).toHaveBeenCalledTimes(1);
    expect(drawn.queryByText('Request this song')).toBeNull();
  });
});
