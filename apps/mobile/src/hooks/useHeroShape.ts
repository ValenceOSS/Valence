import { useWindowDimensions } from 'react-native';

const AT_MOST_OF_THE_HEIGHT = 0.58;

const AT_MOST_OF_A_SQUARISH_HEIGHT = 0.62;

const SQUARISH_FROM = 0.6;

const TALL_ON_A_PHONE = 1.3;

const TALL_ON_A_SQUARISH_SCREEN = 1.15;

const TALL_ON_A_WIDE_SCREEN = 0.62;

/**
 * The shape of a hero card at the top of a page, from the shape of the screen: taller than it is
 * wide on a phone held upright, nearer square on a screen nearer square, as a tablet or an unfolded
 * phone held upright is, where it can take a little more of the height, and wider than it is tall
 * on a screen held on its side.
 *
 * @returns How tall a card is for its width, the most of the screen's height it may take, and
 *   whether the screen is a phone's held upright.
 */
const useHeroShape = (): { tallness: number; highest: number; isAPhoneUpright: boolean } => {
  const { width, height } = useWindowDimensions();
  const isSquarish = width < height && width / height > SQUARISH_FROM;

  return {
    tallness:
      width > height
        ? TALL_ON_A_WIDE_SCREEN
        : isSquarish
          ? TALL_ON_A_SQUARISH_SCREEN
          : TALL_ON_A_PHONE,
    highest: height * (isSquarish ? AT_MOST_OF_A_SQUARISH_HEIGHT : AT_MOST_OF_THE_HEIGHT),
    isAPhoneUpright: width < height && !isSquarish,
  };
};

export { useHeroShape };
