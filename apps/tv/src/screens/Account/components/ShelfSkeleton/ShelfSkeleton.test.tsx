import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';
import { act, render } from '@testing-library/react-native';
import { z } from 'zod';
import { ShelfSkeleton } from '@ValenceTv/screens/Account/components/ShelfSkeleton/ShelfSkeleton';
import { ShowsThePane } from '@ValenceTv/screens/Account/ShowsThePane';

const aBreath = () => {
  const start = jest.fn();
  const stop = jest.fn();
  const loop = jest.spyOn(Animated, 'loop').mockReturnValue({ start, stop, reset: jest.fn() });

  return { loop, start, stop };
};

const CardSchema = z.object({ width: z.literal(180) });

const PictureSchema = z.object({ height: z.literal(270) });

const NameSchema = z.object({ width: z.literal(220) });

const settles = () =>
  act(async () => {
    await Promise.resolve();
  });

beforeEach(() => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('ShelfSkeleton', () => {
  it('draws five blank cards the size of the cards it waits for', async () => {
    const drawn = await render(<ShelfSkeleton width={180} height={270} />);
    const cards = drawn.container.queryAll(
      (node) =>
        node.type === 'View' && CardSchema.safeParse(StyleSheet.flatten(node.props.style)).success,
    );
    const pictures = drawn.container.queryAll(
      (node) =>
        node.type === 'View' &&
        PictureSchema.safeParse(StyleSheet.flatten(node.props.style)).success,
    );

    expect(cards).toHaveLength(5);
    expect(pictures).toHaveLength(5);
  });

  it('draws a blank name above the cards only where the shelf has one', async () => {
    const named = await render(<ShelfSkeleton width={180} height={270} hasName />);

    expect(
      named.container.queryAll(
        (node) =>
          node.type === 'View' &&
          NameSchema.safeParse(StyleSheet.flatten(node.props.style)).success,
      ),
    ).toHaveLength(1);

    const plain = await render(<ShelfSkeleton width={180} height={270} />);

    expect(
      plain.container.queryAll(
        (node) =>
          node.type === 'View' &&
          NameSchema.safeParse(StyleSheet.flatten(node.props.style)).success,
      ),
    ).toHaveLength(0);
  });

  it('breathes while its page is showing, and stops once it goes', async () => {
    const breath = aBreath();
    const drawn = await render(<ShelfSkeleton width={180} height={270} />);

    await settles();

    expect(breath.start).toHaveBeenCalledTimes(1);

    await drawn.unmount();

    expect(breath.stop).toHaveBeenCalledTimes(1);
  });

  it('keeps still while its page is out of sight', async () => {
    const breath = aBreath();

    await render(
      <ShowsThePane value={false}>
        <ShelfSkeleton width={180} height={270} />
      </ShowsThePane>,
    );
    await settles();

    expect(breath.loop).not.toHaveBeenCalled();
  });

  it('keeps still for somebody who has asked for less motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const breath = aBreath();

    await render(<ShelfSkeleton width={180} height={270} />);
    await settles();

    expect(breath.loop).not.toHaveBeenCalled();
  });

  it('sets a display name so devtools can identify it', () => {
    expect(ShelfSkeleton.displayName).toBe('ShelfSkeleton');
  });
});
