type AStyle = Readonly<Record<string, number | string | boolean | object | null | undefined>>;

const ROUND = 999;

const DRAWN = new WeakSet<AStyle>();

const SIZES = new Set([
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'bottom',
  'columnGap',
  'end',
  'fontSize',
  'gap',
  'height',
  'left',
  'letterSpacing',
  'lineHeight',
  'margin',
  'marginBottom',
  'marginEnd',
  'marginHorizontal',
  'marginLeft',
  'marginRight',
  'marginStart',
  'marginTop',
  'marginVertical',
  'maxHeight',
  'maxWidth',
  'minHeight',
  'minWidth',
  'padding',
  'paddingBottom',
  'paddingEnd',
  'paddingHorizontal',
  'paddingLeft',
  'paddingRight',
  'paddingStart',
  'paddingTop',
  'paddingVertical',
  'right',
  'rowGap',
  'start',
  'top',
  'width',
]);

/**
 * A way of declaring styles that draws every size in them larger, put in place of React Native's
 * own on a tablet before anything declares its styles, so the whole app is drawn a step larger
 * without each screen being told: the words, the room around them, every box's width and height and
 * where it is placed. Only what is declared is drawn larger; a size worked out as the app runs,
 * from the width of the screen or what something measured, is left as it was worked out, since it
 * is already the size it must be. A pill stays a pill. A style already drawn larger, as one set of
 * styles handed on whole into another is, is left as it is rather than drawn larger again.
 *
 * @param by - How much larger.
 * @returns What declares a set of styles, each drawn that much larger.
 */
const largerSizes =
  (by: number) =>
  <T extends Readonly<Record<string, AStyle>>>(styles: T): T => {
    for (const style of Object.values(styles)) {
      if (DRAWN.has(style)) {
        continue;
      }

      DRAWN.add(style);
      Object.assign(
        style,
        Object.fromEntries(
          Object.entries(style)
            .filter(
              ([key, value]) =>
                typeof value === 'number' &&
                SIZES.has(key) &&
                !(key.endsWith('Radius') && value >= ROUND),
            )
            .map(([key, value]) => [key, typeof value === 'number' ? value * by : value]),
        ),
      );
    }

    return styles;
  };

export { largerSizes };
