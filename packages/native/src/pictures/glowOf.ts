import { withAlpha } from '@ValenceCore/functions/withAlpha';

/**
 * The light in a profile's own colour behind the top of its page: a strong glow falling from the
 * top corner and a softer one across from it, stronger on a dark page than on a light one. A
 * television's rises from the middle of the screen instead: the strong glow a wide wash reaching
 * most of the way across, the soft one a brighter heart reaching a third of the way down.
 *
 * @param colour - The profile's colour.
 * @param isDark - Whether the page beneath is dark.
 * @param isCentred - Whether it rises from the middle, as a television's does.
 * @returns The glow, as a background of gradients.
 */
const glowOf = (colour: string, isDark: boolean, isCentred = false): string => {
  const strong = isDark ? 0.95 : 0.6;
  const soft = isDark ? 0.5 : 0.3;
  const strongFrom = isCentred ? '82% 0% at 50% 50%' : 'at 82% 0%';
  const softFrom = isCentred ? '0% 30% at 50% 50%' : 'at 8% 30%';

  return `radial-gradient(circle ${strongFrom}, ${withAlpha(colour, strong)} 0%, ${withAlpha(colour, soft)} 32%, ${withAlpha(colour, 0)} 70%), radial-gradient(circle ${softFrom}, ${withAlpha(colour, soft * 0.5)} 0%, ${withAlpha(colour, 0)} 55%)`;
};

export { glowOf };
