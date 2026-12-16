import { createRef } from 'react';
import type { ComponentRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import type { View } from 'react-native';
import { render } from '@testing-library/react-native';
import { z } from 'zod';
import { RING_WIDTH } from '@ValenceMobile/components/AGlassRing/RING_WIDTH';
import { theDrawnRoot } from '@ValenceMobile/testing/theDrawnRoot';
import { AGlassRing } from './AGlassRing';

const RoundSchema = z.object({ borderRadius: z.number() });

describe('AGlassRing', () => {
  it('holds the face it is given', async () => {
    const drawn = await render(
      <AGlassRing side={120}>
        <Text>S</Text>
      </AGlassRing>,
    );

    expect(drawn.getByText('S')).toBeTruthy();
  });

  it('draws the disc at the size asked, round, and cuts the face off at its edge', async () => {
    const drawn = await render(
      <AGlassRing side={120}>
        <Text>S</Text>
      </AGlassRing>,
    );

    expect(drawn.getByText('S').parent).toHaveStyle({
      width: 120,
      height: 120,
      borderRadius: 60,
      overflow: 'hidden',
    });
  });

  it('rounds the ring round the disc, a ring’s width wider', async () => {
    await render(
      <AGlassRing side={120}>
        <Text>S</Text>
      </AGlassRing>,
    );

    expect(RoundSchema.parse(StyleSheet.flatten(theDrawnRoot().props.style)).borderRadius).toBe(
      60 + RING_WIDTH,
    );
    expect(theDrawnRoot()).toHaveStyle({ padding: RING_WIDTH });
  });

  it('hands over the disc, so where the face is can be measured', async () => {
    const disc = createRef<ComponentRef<typeof View>>();

    await render(
      <AGlassRing side={120} discRef={disc}>
        <Text>S</Text>
      </AGlassRing>,
    );

    expect(disc.current).not.toBeNull();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(AGlassRing.displayName).toBe('AGlassRing');
  });
});
