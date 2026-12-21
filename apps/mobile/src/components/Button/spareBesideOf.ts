import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Plus,
  X,
} from '@keyline-icons/react-native';
import type { AGlyph } from '@ValenceMobile/components/Icon/Icon.types';

const GRID = 24;

const NARROWER_BY = new Map<AGlyph, number>([
  [ChevronLeft, 6],
  [ChevronRight, 6],
  [ChevronDown, 3],
  [ChevronUp, 3],
  [X, 4],
  [Check, 2],
  [Plus, 2],
]);

/**
 * How much more empty room a glyph leaves either side of its mark than most glyphs do, at the size
 * it is drawn: a chevron is a thin stroke in the middle of its square, so beside words it looks
 * further from them and from the edge than any other icon would, by this much.
 *
 * @param glyph - The icon.
 * @param size - How large it is drawn.
 * @returns The extra room on each side, nothing for a glyph as wide as most.
 */
const spareBesideOf = (glyph: AGlyph, size: number): number =>
  ((NARROWER_BY.get(glyph) ?? 0) / GRID) * size;

export { spareBesideOf };
