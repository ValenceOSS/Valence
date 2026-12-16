import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';
import { theDrawnRoot } from '@ValenceMobile/testing/theDrawnRoot';
import { ASwipeToRemove } from './ASwipeToRemove';

type ASwipe = { translationX: number };

type ARecordedGesture = {
  onUpdate: (event: ASwipe) => void;
  onDeactivate: (event: ASwipe) => void;
};

const mockGestures: ARecordedGesture[] = [];

jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ gesture, children }: { gesture: ARecordedGesture; children?: ReactNode }) => {
    mockGestures.push(gesture);

    return children;
  },
  usePanGesture: (config: ARecordedGesture) => config,
}));

/**
 * The swipe the row last set up.
 *
 * @returns The swipe.
 */
const theSwipe = (): ARecordedGesture => {
  const swipe = mockGestures.at(-1);

  if (swipe === undefined) {
    throw new Error('The row set up no swipe.');
  }

  return swipe;
};

/**
 * Draws a row to be swiped, laid out as wide as a phone.
 *
 * @param onRemove - Told to remove it.
 * @returns What was drawn.
 */
const aRow = async (onRemove: () => void) => {
  const drawn = await render(
    <ASwipeToRemove label="Remove Arrival" onRemove={onRemove}>
      <Text>Arrival</Text>
    </ASwipeToRemove>,
  );

  await fireEvent(theDrawnRoot(), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 60 } },
  });

  return drawn;
};

beforeEach(() => {
  mockGestures.length = 0;
  jest.mocked(Haptics.impactAsync).mockClear();
});

describe('ASwipeToRemove', () => {
  it('draws the row, with a bin behind it named for what removing it does', async () => {
    const drawn = await aRow(jest.fn());

    expect(drawn.getByText('Arrival')).toBeTruthy();
    expect(drawn.getByRole('image', { name: 'Remove Arrival' })).toBeTruthy();
  });

  it('offers removing it as an action to anybody using a screen reader', async () => {
    const onRemove = jest.fn();
    await aRow(onRemove);

    await fireEvent(theDrawnRoot(), 'accessibilityAction', {
      nativeEvent: { actionName: 'remove' },
    });

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('does nothing for another action', async () => {
    const onRemove = jest.fn();
    await aRow(onRemove);

    await fireEvent(theDrawnRoot(), 'accessibilityAction', {
      nativeEvent: { actionName: 'activate' },
    });

    expect(onRemove).not.toHaveBeenCalled();
  });

  it('is removed when let go of having been swiped past a third of the way', async () => {
    const onRemove = jest.fn();

    await aRow(onRemove);

    theSwipe().onUpdate({ translationX: -300 });
    theSwipe().onDeactivate({ translationX: -300 });

    await waitFor(() => {
      expect(onRemove).toHaveBeenCalledTimes(1);
    });
  });

  it('taps as it is pulled past the point where letting go removes it', async () => {
    await aRow(jest.fn());

    theSwipe().onUpdate({ translationX: -60 });
    theSwipe().onUpdate({ translationX: -300 });

    await waitFor(() => {
      expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    });
  });

  it('springs back, and stays, when let go of short of that', async () => {
    const onRemove = jest.fn();

    await aRow(onRemove);

    theSwipe().onUpdate({ translationX: -60 });
    theSwipe().onDeactivate({ translationX: -60 });
    await Promise.resolve();

    expect(onRemove).not.toHaveBeenCalled();
    expect(Haptics.impactAsync).not.toHaveBeenCalled();
  });

  it('is not removed when swiped the other way', async () => {
    const onRemove = jest.fn();

    await aRow(onRemove);

    theSwipe().onUpdate({ translationX: 300 });
    theSwipe().onDeactivate({ translationX: 300 });
    await Promise.resolve();

    expect(onRemove).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ASwipeToRemove.displayName).toBe('ASwipeToRemove');
  });
});
