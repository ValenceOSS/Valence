import { act, render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { MARK_TAG } from '@ValenceMobile/carrying/MARK_TAG';
import { THE_CARRIED } from '@ValenceMobile/carrying/THE_CARRIED';
import { ACarried } from '@ValenceMobile/components/ACarried/ACarried';
import { theDrawnRoot } from '@ValenceMobile/testing/theDrawnRoot';
import { TheCarrying } from './TheCarrying';

jest.mock('@ValenceMobile/carrying/whereIs', () => ({
  whereIs: jest.fn(() => ({ x: 20, y: 100, width: 80, height: 80 })),
}));

/**
 * Draws Valence's mark.
 *
 * @returns What it draws.
 */
const drawsTheMark = () => <Text>Valence</Text>;

describe('TheCarrying', () => {
  it('lets touches through to the screens beneath, and is passed over by screen readers', async () => {
    await render(<TheCarrying />);

    expect(theDrawnRoot()).toHaveProp('pointerEvents', 'none');
    expect(theDrawnRoot()).toHaveProp('accessibilityElementsHidden', true);
    expect(theDrawnRoot()).toHaveProp('importantForAccessibility', 'no-hide-descendants');
  });

  it('keeps a copy of each thing a screen has shown ready, out of sight off the screen', async () => {
    const drawn = await render(
      <>
        <TheCarrying />
        <ACarried tag={MARK_TAG} draws={drawsTheMark} />
      </>,
    );
    const [copy, place] = drawn.getAllByText('Valence', { includeHiddenElements: true });

    expect(copy?.parent?.parent).toHaveStyle({ position: 'absolute', left: -10000, opacity: 0 });
    expect(place?.parent).toHaveStyle({ opacity: 1 });
  });

  it('shows a thing lifted at the very spot its place had it, leaving the place empty', async () => {
    const drawn = await render(
      <>
        <TheCarrying />
        <ACarried tag={MARK_TAG} draws={drawsTheMark} />
      </>,
    );

    await act(() => {
      THE_CARRIED.carry([MARK_TAG]);
    });

    const [copy, place] = drawn.getAllByText('Valence', { includeHiddenElements: true });

    expect(copy?.parent?.parent).toHaveStyle({ left: 20, top: 100, width: 80, height: 80 });
    expect(place?.parent).toHaveStyle({ opacity: 0 });
  });
});
