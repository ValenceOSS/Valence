import { ringAround } from '@ValenceNative/pictures/ringAround';

const MARK_SHARE = 0.36;

const SMALLEST_MARK = 18;

const LARGEST_MARK = 40;

const OVERHANG_SHARE = 0.04;

const GLYPH_SHARE = 0.58;

type FaceMarkPlace = {
  position: 'absolute';
  width: number;
  height: number;
  borderRadius: number;
  bottom: number;
  alignItems: 'center';
  justifyContent: 'center';
} & ({ left: number } | { right: number });

/**
 * Where a mark sits on a face of the size given, and how large it and its glyph are drawn, as the
 * web places them: a round chip at one bottom corner, a little over the edge, about a third of the
 * face and never too small to read or larger than it needs to be.
 *
 * @param side - How wide the face is.
 * @param corner - Which bottom corner it sits in: the start, as a kids’ profile's mark does, or the
 *   end, as a PIN's does.
 * @param largest - The largest the chip is drawn, which a television, read from across the room,
 *   sets higher than a phone.
 * @param isRound - Whether the face is a circle in a ring, as the phone and television draw it, where the chip sits
 *   over the picture's own edge at the corner's diagonal rather than out in the square's corner.
 * @returns The chip's place and shape, and how large to draw the glyph inside it.
 */
const faceMarkOf = (
  side: number,
  corner: 'start' | 'end',
  largest?: number,
  isRound = false,
): { mark: FaceMarkPlace; glyph: number } => {
  'worklet';

  const size = Math.min(
    largest ?? LARGEST_MARK,
    Math.max(SMALLEST_MARK, Math.round(side * MARK_SHARE)),
  );
  const overhang = isRound
    ? Math.round(side / 2 - (ringAround(side).disc / 2) * Math.SQRT1_2 - size / 2)
    : -Math.round(side * OVERHANG_SHARE);
  const shape = {
    position: 'absolute',
    width: size,
    height: size,
    borderRadius: size / 2,
    bottom: overhang,
    alignItems: 'center',
    justifyContent: 'center',
  } as const;

  return {
    mark: corner === 'start' ? { ...shape, left: overhang } : { ...shape, right: overhang },
    glyph: Math.round(size * GLYPH_SHARE),
  };
};

export { faceMarkOf };
