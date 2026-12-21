import { render, userEvent } from '@testing-library/react-native';
import { APinPad } from './APinPad';

describe('APinPad', () => {
  it('offers every digit from nought to nine', async () => {
    const drawn = await render(
      <APinPad onDigit={jest.fn()} onDelete={jest.fn()} onClear={jest.fn()} isDisabled={false} />,
    );

    for (const digit of ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']) {
      expect(drawn.getByRole('button', { name: digit })).toBeTruthy();
    }
  });

  it('says which digit was pressed', async () => {
    const onDigit = jest.fn();
    const drawn = await render(
      <APinPad onDigit={onDigit} onDelete={jest.fn()} onClear={jest.fn()} isDisabled={false} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: '5' }));
    await userEvent.press(drawn.getByRole('button', { name: '0' }));

    expect(onDigit.mock.calls).toEqual([['5'], ['0']]);
  });

  it('takes the last digit away when the delete key is pressed, and every digit when it is held', async () => {
    const onDelete = jest.fn();
    const onClear = jest.fn();
    const drawn = await render(
      <APinPad onDigit={jest.fn()} onDelete={onDelete} onClear={onClear} isDisabled={false} />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Delete' }));

    expect(onDelete).toHaveBeenCalledTimes(1);

    await userEvent.longPress(drawn.getByRole('button', { name: 'Delete' }));

    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('takes no digits while it is disabled', async () => {
    const onDigit = jest.fn();
    const drawn = await render(
      <APinPad onDigit={onDigit} onDelete={jest.fn()} onClear={jest.fn()} isDisabled />,
    );

    expect(drawn.getByRole('button', { name: '1' })).toBeDisabled();

    await userEvent.press(drawn.getByRole('button', { name: '1' }));

    expect(onDigit).not.toHaveBeenCalled();
  });

  it('leaves its corner empty where there is nothing to put in it', async () => {
    const drawn = await render(
      <APinPad onDigit={jest.fn()} onDelete={jest.fn()} onClear={jest.fn()} isDisabled={false} />,
    );

    expect(drawn.queryByRole('button', { name: 'Paste' })).toBeNull();
    expect(drawn.getAllByRole('button')).toHaveLength(11);
  });

  it('offers to paste in its corner where digits may have been copied', async () => {
    const onPaste = jest.fn();
    const drawn = await render(
      <APinPad
        onDigit={jest.fn()}
        onDelete={jest.fn()}
        onClear={jest.fn()}
        isDisabled={false}
        onPaste={onPaste}
        corner={{ label: 'Forgot PIN?', onPress: jest.fn() }}
      />,
    );

    await userEvent.press(drawn.getByRole('button', { name: 'Paste' }));

    expect(onPaste).toHaveBeenCalledTimes(1);
    expect(drawn.queryByRole('button', { name: 'Forgot PIN?' })).toBeNull();
  });

  it('writes something else to do in its corner where nothing is pasted', async () => {
    const onForgot = jest.fn();
    const drawn = await render(
      <APinPad
        onDigit={jest.fn()}
        onDelete={jest.fn()}
        onClear={jest.fn()}
        isDisabled={false}
        corner={{ label: 'Forgot PIN?', onPress: onForgot }}
      />,
    );

    expect(drawn.getByText('Forgot PIN?')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Forgot PIN?' }));

    expect(onForgot).toHaveBeenCalledTimes(1);
  });

  it('sets a display name so devtools can identify it', () => {
    expect(APinPad.displayName).toBe('APinPad');
  });
});
