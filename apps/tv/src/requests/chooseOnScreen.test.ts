import { Alert } from 'react-native';
import { chooseOnScreen } from './chooseOnScreen';

describe('chooseOnScreen', () => {
  it('asks with a button for each choice, the cancelling one marked, and says which was pressed', () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const onPicked = jest.fn();

    chooseOnScreen(
      {
        title: 'Request this song',
        message: 'Low Tide by Mara Quill isn’t in your library.',
        options: ['This song', 'Whole album', 'Cancel'],
        cancelButtonIndex: 2,
      },
      onPicked,
    );

    const buttons = alert.mock.calls[0]?.[2] ?? [];

    expect(buttons.map((button) => [button.text, button.style])).toEqual([
      ['This song', 'default'],
      ['Whole album', 'default'],
      ['Cancel', 'cancel'],
    ]);

    buttons[1]?.onPress?.();

    expect(onPicked).toHaveBeenCalledWith(1);
  });
});
