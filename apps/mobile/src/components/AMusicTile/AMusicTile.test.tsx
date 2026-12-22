import { render, userEvent } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { z } from 'zod';
import { AMusicTile } from './AMusicTile';

const SizedSchema = z.object({ width: z.number(), height: z.number() });

const coversDrawn = async (isTall: boolean) => {
  const drawn = await render(
    <AMusicTile title="Book one" artwork={null} side={100} isTall={isTall} onPress={jest.fn()} />,
  );
  const shaped = (high: number) =>
    drawn.root?.queryAll((node) => {
      const sized = SizedSchema.safeParse(StyleSheet.flatten(node.props.style)).data;

      return sized?.width === 100 && sized.height === high;
    }) ?? [];

  return { square: shaped(100).length, tall: shaped(150).length };
};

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

  it('draws its cover as wide as it is tall', async () => {
    expect(await coversDrawn(false)).toEqual({ square: 1, tall: 0 });
  });

  it('draws its cover half as tall again as it is wide, the shape of a book, where asked', async () => {
    expect(await coversDrawn(true)).toEqual({ square: 0, tall: 1 });
  });
});
