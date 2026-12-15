import { render, userEvent } from '@testing-library/react-native';
import { AMusicTile } from './AMusicTile';

describe('AMusicTile', () => {
  it('names what it is, says what else there is to know, and opens it', async () => {
    const onPress = jest.fn();
    const drawn = await render(
      <AMusicTile title="Even In Arcadia" detail="Sleep Token" artwork={null} onPress={onPress} />,
    );

    expect(drawn.getByText('Sleep Token')).toBeTruthy();

    await userEvent.press(drawn.getByRole('button', { name: 'Even In Arcadia' }));

    expect(onPress).toHaveBeenCalled();
  });

  it('wears a short word over the corner of a square cover, and none over a round one', async () => {
    const corner = { word: '#1', label: 'Red Rising Saga, book 1' };
    const square = await render(
      <AMusicTile title="Red Rising" artwork={null} corner={corner} onPress={jest.fn()} />,
    );

    expect(square.getByText('#1')).toBeTruthy();
    expect(square.getByLabelText('Red Rising Saga, book 1')).toBeTruthy();
    expect(
      square.getByRole('button', { name: 'Red Rising, Red Rising Saga, book 1' }),
    ).toBeTruthy();

    const round = await render(
      <AMusicTile title="Red Rising" artwork={null} corner={corner} isRound onPress={jest.fn()} />,
    );

    expect(round.queryByText('#1')).toBeNull();
    expect(round.getByRole('button', { name: 'Red Rising' })).toBeTruthy();
  });
});
