import { render, userEvent } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { Text } from 'react-native';
import { APinKey } from './APinKey';

describe('APinKey', () => {
  it('is a button named for what it does, showing what it is given', async () => {
    const drawn = await render(
      <APinKey label="7" tone="digit" side={72} onPress={jest.fn()}>
        <Text>7</Text>
      </APinKey>,
    );

    expect(drawn.getByRole('button', { name: '7' })).toBeTruthy();
    expect(drawn.getByText('7')).toBeTruthy();
  });

  it('gives the lightest tap as it is pressed', async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <APinKey label="7" tone="digit" side={72} onPress={onPress}>
        <Text>7</Text>
      </APinKey>,
    );

    await userEvent.press(drawn.getByRole('button', { name: '7' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(Haptics.selectionAsync).toHaveBeenCalled();
  });

  it('does more when held, where holding does more', async () => {
    const onPress = jest.fn();
    const onLongPress = jest.fn();
    const drawn = await render(
      <APinKey
        label="Delete"
        heldLabel="Clear"
        tone="plain"
        side={72}
        onPress={onPress}
        onLongPress={onLongPress}
      >
        <Text>Back</Text>
      </APinKey>,
    );

    await userEvent.longPress(drawn.getByRole('button', { name: 'Delete' }));

    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it('cannot be pressed while it is disabled', async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <APinKey label="7" tone="digit" side={72} isDisabled onPress={onPress}>
        <Text>7</Text>
      </APinKey>,
    );

    expect(drawn.getByRole('button', { name: '7' })).toBeDisabled();

    await userEvent.press(drawn.getByRole('button', { name: '7' }));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('draws a round key as wide as it is told', async () => {
    const drawn = await render(
      <APinKey label="7" tone="digit" side={60} onPress={jest.fn()}>
        <Text>7</Text>
      </APinKey>,
    );

    expect(drawn.getByText('7').parent).toHaveStyle({ width: 60, height: 60, borderRadius: 30 });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(APinKey.displayName).toBe('APinKey');
  });
});
