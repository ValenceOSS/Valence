import { parseAssAlpha, parseAssColour } from "@ValenceCore/functions/parseAssColour";
import { readAssAlignment } from "@ValenceCore/functions/readAssAlignment";
import type { ParsedASS } from "ass-compiler";

type AssTag = ParsedASS["events"]["dialogue"][number]["Text"]["parsed"][number]["tags"][number];

type AssTextStyle = {
  fontFamily: string | null;
  fontSize: number | null;
  colour: string | null;
  opacity: number | null;
  isBold: boolean;
  isItalic: boolean;
  isUnderlined: boolean;
  isStruckThrough: boolean;
};

type AssPoint = { x: number; y: number };

type AssOverrides = {
  style: Partial<AssTextStyle>;
  alignment: number | null;
  position: AssPoint | null;
  restsAt: AssPoint | null;
  fadesTo: number | null;
  drawing: number | null;
  reset: string | null;
};

const BOLD_FROM = 600;

/**
 * Reads a point a tag names, refusing one whose numbers are not numbers.
 *
 * @param x - How far across.
 * @param y - How far down.
 * @returns The point, or null where either number cannot be read.
 */
const pointOf = (x: number | undefined, y: number | undefined): AssPoint | null =>
  x === undefined || y === undefined || !Number.isFinite(x) || !Number.isFinite(y)
    ? null
    : { x, y };

/**
 * Reads a transparency as ass-compiler hands it over, its hex digits without the `&H` around them.
 *
 * @param digits - The digits.
 * @returns How opaque it is, or null where it is not a transparency.
 */
const opacityOf = (digits: string): number | null => parseAssAlpha(`&H${digits}&`);

/**
 * The most opaque the animations among some tags make a line, read from the `\alpha` and `\1a`
 * they change.
 *
 * @param tags - The tags of one override block.
 * @returns How opaque, or nothing where no animation changes it.
 */
const fadeOf = (tags: readonly AssTag[]): number | null => {
  const fades = tags.flatMap((tag) =>
    (tag.t?.tags ?? []).flatMap((inner) => {
      const alpha = inner.alpha ?? inner.a1;
      const opacity = alpha === undefined ? null : opacityOf(alpha);

      return opacity === null ? [] : [opacity];
    }),
  );

  return fades.length === 0 ? null : Math.max(...fades);
};

/**
 * Reads the tags of an override block, as ass-compiler parsed them, taking the parts that mean
 * something a client can draw and ignoring the rest.
 *
 * Two kinds of instruction share the block. Most describe the lettering from that point on, and so
 * belong to the run of text that follows. Where the line sits — `\pos`, a `\move` and the
 * alignments — belongs to the whole line however far into it the tag appears, because a line cannot
 * be in two places; a `\move` says both where it starts and where it comes to rest. `\p` switches a
 * run into a vector drawing and back, which is shapes rather than words, and `\r` starts the
 * lettering over from the line's own style or from one it names.
 *
 * What an animation changes the line into is not applied from the first frame, so a line that fades
 * out is shown rather than invisible throughout. Only how opaque an animation makes the line is kept,
 * apart, so that a line that starts invisible and fades in is known to be seen. A colour's own
 * transparency byte is ignored in an override, as libass ignores it. `\a` is always the older
 * SubStation numbering, whichever kind of script carries it. Later tags win over earlier ones, since
 * that is the order they apply in.
 *
 * @param tags - The block's tags.
 * @returns What the block said about the lettering, where the line goes and comes to rest, the most
 *   opaque an animation makes it, whether a drawing starts or ends, and which style it starts over
 *   from.
 */
const readAssOverrides = (tags: readonly AssTag[]): AssOverrides => {
  const style: Partial<AssTextStyle> = {};

  let alignment: number | null = null;
  let position: AssPoint | null = null;
  let restsAt: AssPoint | null = null;
  let drawing: number | null = null;
  let reset: string | null = null;

  for (const tag of tags) {
    if (tag.pos !== undefined) {
      position = pointOf(tag.pos[0], tag.pos[1]) ?? position;
    }

    if (tag.move !== undefined) {
      const moving = pointOf(tag.move[0], tag.move[1]);

      position = moving ?? position;
      restsAt = moving === null ? restsAt : (pointOf(tag.move[2], tag.move[3]) ?? moving);
    }

    if (tag.an !== undefined) {
      alignment = readAssAlignment(String(tag.an), false) ?? alignment;
    }

    if (tag.a !== undefined) {
      alignment = readAssAlignment(String(tag.a), true) ?? alignment;
    }

    const alpha = tag.alpha ?? tag.a1;

    if (alpha !== undefined) {
      style.opacity = opacityOf(alpha) ?? style.opacity ?? null;
    }

    if (tag.c1 !== undefined) {
      const read = parseAssColour(`&H${tag.c1}&`);

      if (read !== null) {
        style.colour = read.colour;
      }
    }

    if (tag.fn !== undefined && tag.fn.trim() !== "") {
      style.fontFamily = tag.fn.trim();
    }

    if (tag.fs !== undefined) {
      const size = Number(tag.fs);

      if (Number.isFinite(size) && size > 0) {
        style.fontSize = size;
      }
    }

    if (tag.b !== undefined) {
      const weight: number = tag.b;

      style.isBold = weight === 1 || weight >= BOLD_FROM;
    }

    if (tag.i !== undefined) {
      style.isItalic = tag.i === 1;
    }

    if (tag.u !== undefined) {
      style.isUnderlined = tag.u === 1;
    }

    if (tag.s !== undefined) {
      style.isStruckThrough = tag.s === 1;
    }

    if (tag.p !== undefined) {
      drawing = tag.p;
    }

    if (tag.r !== undefined) {
      reset = tag.r.trim();
    }
  }

  return { style, alignment, position, restsAt, fadesTo: fadeOf(tags), drawing, reset };
};

export type { AssOverrides, AssPoint, AssTag, AssTextStyle };

export { readAssOverrides };
