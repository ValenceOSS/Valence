import { withTiming } from 'react-native-reanimated';
import type { ExitAnimationsValues, LayoutAnimation } from 'react-native-reanimated';

/**
 * How a page of a card slides out to one side as the next slides in, held where it was on the
 * screen however far the screen under it jumps to show the next where it was left.
 *
 * @param isToTheStart - Whether it leaves to the start, as one does for a page further in.
 * @param held - How far the screen under it jumps, which it is moved back by.
 * @param duration - How long the slide takes, in milliseconds.
 * @returns The slide.
 */
const slidesOut =
  (isToTheStart: boolean, held: number, duration: number) =>
  (values: ExitAnimationsValues): LayoutAnimation => {
    'worklet';

    return {
      initialValues: { transform: [{ translateX: 0 }, { translateY: held }] },
      animations: {
        transform: [
          {
            translateX: withTiming(isToTheStart ? -values.windowWidth : values.windowWidth, {
              duration,
            }),
          },
          { translateY: withTiming(held, { duration }) },
        ],
      },
    };
  };

export { slidesOut };
