import { Shuffle } from '@keyline-icons/react-native';
import { render, userEvent } from '@testing-library/react-native';
import { APlayerAction } from './APlayerAction';

describe('APlayerAction', () => {
  it('names what it does and is told when it is pressed', async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <APlayerAction icon={Shuffle} label="Shuffle episodes" onPress={onPress} />,
    );

    expect(drawn.getByText('Shuffle episodes')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Shuffle episodes' }));

    expect(onPress).toHaveBeenCalled();
  });

  it('says it is chosen while what it switches is on', async () => {
    const drawn = await render(
      <APlayerAction icon={Shuffle} label="Stop shuffling" isChosen onPress={jest.fn()} />,
    );

    expect(drawn.getByRole('button', { name: 'Stop shuffling', selected: true })).toBeTruthy();
  });

  it('says nothing of being chosen where it switches nothing', async () => {
    const drawn = await render(
      <APlayerAction icon={Shuffle} label="Episodes" onPress={jest.fn()} />,
    );

    expect(drawn.queryByRole('button', { name: 'Episodes', selected: true })).toBeNull();
  });
});
