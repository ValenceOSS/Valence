import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { z } from 'zod';
import { CacheScope } from '@ValenceClient/testing/CacheScope';
import { theDrawnRoot } from '@ValenceMobile/testing/theDrawnRoot';
import { ABookCover } from './ABookCover';

const COVER = 'http://one.local/cover.jpg';

const ShapedSchema = z.object({ width: z.number(), aspectRatio: z.number() });

/**
 * The shape of each part of the cover drawn as wide as it was asked to be.
 *
 * @param wide - How wide it was asked to be.
 * @returns Each one's width over its height.
 */
const shapesDrawn = (wide: number): number[] =>
  theDrawnRoot()
    .queryAll((one) => ShapedSchema.safeParse(StyleSheet.flatten(one.props.style)).success)
    .map((one) => ShapedSchema.parse(StyleSheet.flatten(one.props.style)))
    .filter((shaped) => shaped.width === wide)
    .map((shaped) => shaped.aspectRatio);

describe('ABookCover', () => {
  it('is a picture named for the book', async () => {
    const drawn = await render(
      <ABookCover title="Book one" cover={COVER} wide={160} isSquare={false} />,
      { wrapper: CacheScope },
    );

    expect(drawn.getByRole('image', { name: 'Book one' })).toBeTruthy();
  });

  it('draws the cover the shape of a book', async () => {
    await render(<ABookCover title="Book one" cover={COVER} wide={160} isSquare={false} />, {
      wrapper: CacheScope,
    });

    expect(shapesDrawn(160)).toEqual([2 / 3]);
  });

  it('draws the cover square where asked, as an audiobook’s usually is', async () => {
    await render(<ABookCover title="Book one" cover={COVER} wide={160} isSquare />, {
      wrapper: CacheScope,
    });

    expect(shapesDrawn(160)).toEqual([1]);
  });

  it('draws the cover where there is one, and none where there is not', async () => {
    await render(<ABookCover title="Book one" cover={COVER} wide={160} isSquare />, {
      wrapper: CacheScope,
    });

    expect(theDrawnRoot().queryAll((one) => one.type === 'Image')).toHaveLength(1);

    await render(<ABookCover title="Book one" cover={null} wide={160} isSquare />, {
      wrapper: CacheScope,
    });

    expect(theDrawnRoot().queryAll((one) => one.type === 'Image')).toHaveLength(0);
    expect(shapesDrawn(160)).toEqual([1]);
  });
});
