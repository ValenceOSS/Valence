import { StyleSheet } from 'react-native';
import { render, waitFor } from '@testing-library/react-native';
import { z } from 'zod';
import { withAlpha } from '@ValenceCore/functions/withAlpha';
import { installPlatform } from '@ValenceClient/platform/installPlatform';
import { aFakePlatform } from '@ValenceClient/testing/aFakePlatform';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { fetchProfileList } from '@ValenceClient/profiles/fetchProfileList';
import { aProfile } from '@ValenceMobile/testing/aProfile';
import { theDrawnRoot } from '@ValenceMobile/testing/theDrawnRoot';
import { theColours } from '@ValenceMobile/theme/theColours';
import { ACardGlow } from './ACardGlow';

jest.mock('@ValenceClient/profiles/fetchProfileList', () => ({ fetchProfileList: jest.fn() }));

const PlacedSchema = z.object({ top: z.number() });

const PaintedSchema = z.object({ experimental_backgroundImage: z.string() });

/**
 * Whether the light is drawn in a colour.
 *
 * @param colour - The colour.
 * @returns Whether some layer of it is painted in that colour.
 */
const isLitIn = (colour: string): boolean =>
  theDrawnRoot()
    .queryAll((node) => node.props.style !== undefined)
    .some((node) => {
      const painted = PaintedSchema.safeParse(StyleSheet.flatten(node.props.style));

      return (
        painted.success && painted.data.experimental_backgroundImage.includes(withAlpha(colour, 0))
      );
    });

beforeEach(() => {
  installPlatform(aFakePlatform());
});

describe('ACardGlow', () => {
  it('lights the card in the colour of whoever is watching', async () => {
    const watching = aProfile({ colour: '#3a8ee8' });

    jest
      .mocked(fetchProfileList)
      .mockResolvedValue({ profiles: [watching], chosenProfileId: watching.id });

    await render(<ACardGlow lit={0} />, { wrapper: CacheScope });

    await waitFor(() => {
      expect(isLitIn('#3a8ee8')).toBe(true);
    });
  });

  it('lights the card in the app’s own colour while nobody is watching', async () => {
    jest
      .mocked(fetchProfileList)
      .mockResolvedValue({ profiles: [aProfile()], chosenProfileId: null });

    await render(<ACardGlow lit={0} />, { wrapper: CacheScope });

    await waitFor(() => {
      expect(isLitIn(theColours.light.accent)).toBe(true);
    });
  });

  it('reaches from above the top of the card’s head, taking no touches', async () => {
    jest
      .mocked(fetchProfileList)
      .mockResolvedValue({ profiles: [aProfile()], chosenProfileId: null });

    await render(<ACardGlow lit={0} headAt={200} />, { wrapper: CacheScope });

    expect(theDrawnRoot()).toHaveProp('pointerEvents', 'none');
    expect(PlacedSchema.parse(StyleSheet.flatten(theDrawnRoot().props.style)).top).toBeLessThan(
      200,
    );
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ACardGlow.displayName).toBe('ACardGlow');
  });
});
