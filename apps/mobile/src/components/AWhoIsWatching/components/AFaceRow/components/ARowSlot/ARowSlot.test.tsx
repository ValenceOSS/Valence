import { render } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { z } from 'zod';
import { makeMutable } from 'react-native-reanimated';
import { ARowSlot } from './ARowSlot';

const PlacedSchema = z.object({
  opacity: z.number(),
  transform: z.array(z.object({ scale: z.number() })),
});

describe('ARowSlot', () => {
  it('gives its face its share of the row', async () => {
    const drawn = await render(
      <ARowSlot at={0} scrolled={makeMutable(0)} wide={150} side={168}>
        <Text>Dan</Text>
      </ARowSlot>,
    );

    expect(drawn.getByText('Dan').parent?.parent).toHaveStyle({ width: 150, height: 168 });
  });

  it('holds its face whole in the middle', async () => {
    const drawn = await render(
      <ARowSlot at={1} scrolled={makeMutable(1)} wide={150} side={168}>
        <Text>Dan</Text>
      </ARowSlot>,
    );

    expect(drawn.getByText('Dan').parent).toHaveStyle({ opacity: 1, transform: [{ scale: 1 }] });
  });

  it('draws its face smaller and fainter beside the middle', async () => {
    const drawn = await render(
      <ARowSlot at={1} scrolled={makeMutable(0)} wide={150} side={168}>
        <Text>Dan</Text>
      </ARowSlot>,
    );

    const placed = PlacedSchema.parse(
      StyleSheet.flatten(drawn.getByText('Dan').parent?.props.style),
    );

    expect(placed.opacity).toBeCloseTo(0.55);
    expect(placed.transform[0]?.scale).toBeCloseTo(0.62);
  });

  it('fades its face away two places or more from the middle', async () => {
    const drawn = await render(
      <ARowSlot at={0} scrolled={makeMutable(3)} wide={150} side={168}>
        <Text>Dan</Text>
      </ARowSlot>,
    );

    expect(drawn.getByText('Dan', { includeHiddenElements: true }).parent).toHaveStyle({
      opacity: 0,
      transform: [{ scale: 0.48 }],
    });
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ARowSlot.displayName).toBe('ARowSlot');
  });
});
