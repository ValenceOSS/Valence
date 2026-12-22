import { Heart } from '@keyline-icons/react-native';
import { render, userEvent } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { ARoundAction } from './ARoundAction';

describe('ARoundAction', () => {
  it('says what it does beneath it, and does it', async () => {
    const onPress = jest.fn();
    const drawn = await render(<ARoundAction icon={Heart} says="Favourite" onPress={onPress} />);

    expect(drawn.getByText('Favourite')).toBeTruthy();

    await userEvent.press(drawn.getByLabelText('Favourite'));

    expect(onPress).toHaveBeenCalled();
  });

  it('says whether what it stands for is on', async () => {
    const drawn = await render(
      <ARoundAction icon={Heart} says="Favourite" isChosen onPress={jest.fn()} />,
    );

    expect(drawn.getByLabelText('Favourite')).toBeSelected();
  });

  it('is drawn greyed out and cannot be pressed while it is disabled', async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <ARoundAction icon={Heart} says="Lyrics" isDisabled onPress={onPress} />,
    );

    expect(StyleSheet.flatten(drawn.getByText('Lyrics').parent?.props.style)).toMatchObject({
      opacity: 0.4,
    });

    await userEvent.press(drawn.getByLabelText('Lyrics'));

    expect(onPress).not.toHaveBeenCalled();
  });

  it('is drawn at full strength while it can be pressed', async () => {
    const drawn = await render(<ARoundAction icon={Heart} says="Lyrics" onPress={jest.fn()} />);

    expect(StyleSheet.flatten(drawn.getByText('Lyrics').parent?.props.style)).not.toHaveProperty(
      'opacity',
    );
  });
});
