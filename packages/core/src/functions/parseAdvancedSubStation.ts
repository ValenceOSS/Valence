import { parseAssColour } from "@ValenceCore/functions/parseAssColour";
import { readAssOverrides } from "@ValenceCore/functions/readAssOverrides";
import { BOTTOM_CENTRE, readAssAlignment } from "@ValenceCore/functions/readAssAlignment";
import { readAssScript } from "@ValenceCore/functions/readAssScript";
import type { AssPoint, AssTag, AssTextStyle } from "@ValenceCore/functions/readAssOverrides";

type AssSpan = Omit<AssTextStyle, "fontSize"> & {
  text: string;
  fontHeight: number | null;
};

type AssMargins = {
  left: number;
  right: number;
  vertical: number;
};

type AssCue = {
  from: number;
  to: number;
  spans: AssSpan[];
  alignment: number;
  position: AssPoint | null;
  margins: AssMargins;
  isSign: boolean;
};

type AssScript = {
  cues: AssCue[];
};

type NamedStyle = {
  text: AssTextStyle;
  alignment: number;
  margins: AssMargins;
};

type AssFragment = {
  tags: readonly AssTag[];
  text: string;
};

type AssRow = Readonly<Record<string, string | undefined>>;

const DEFAULT_WIDTH = 384;

const DEFAULT_HEIGHT = 288;

const PLAIN_STYLE: AssTextStyle = {
  fontFamily: null,
  fontSize: null,
  colour: null,
  opacity: null,
  isBold: false,
  isItalic: false,
  isUnderlined: false,
  isStruckThrough: false,
};

const PLAIN_MARGINS: AssMargins = { left: 0, right: 0, vertical: 0 };

const WIDE_WIDTH = 1280;

const WIDE_HEIGHT = 1024;

/**
 * The name a style is known by, which is how a line asks for it: whatever case it was written in,
 * and without the asterisk older scripts put in front of some style names.
 *
 * @param name - The style's name as written.
 * @returns The name to look it up by.
 */
const styleKey = (name: string): string => name.trim().replace(/^\*+/, "").toLowerCase();

/**
 * Takes one field out of a row by its column's name, whatever case the script wrote that name in.
 *
 * @param row - The row.
 * @param name - The column wanted.
 * @returns The field, or an empty string where this row has no such column.
 */
const fieldOf = (row: AssRow, name: string): string => {
  const wanted = name.toLowerCase();
  const found = Object.entries(row).find(([column]) => column.toLowerCase() === wanted);

  return (found?.[1] ?? "").trim();
};

/**
 * The resolution a script's positions, margins and sizes are written in. A script that declares one
 * side and not the other has the other worked out the way libass works it out: four by three, apart
 * from a width of 1280, which is the five by four 1280 by 1024. One declaring neither is taken at the
 * format's own default.
 *
 * @param info - The script's `[Script Info]`.
 * @returns The width and height to read it at.
 */
const resolutionOf = (info: AssRow): { width: number; height: number } => {
  const declared = (name: string): number | null => {
    const value = Number.parseInt(fieldOf(info, name), 10);

    return Number.isFinite(value) && value > 0 ? value : null;
  };

  const width = declared("playresx");
  const height = declared("playresy");

  if (width !== null && height !== null) {
    return { width, height };
  }

  if (width !== null) {
    return { width, height: width === WIDE_WIDTH ? WIDE_HEIGHT : (width * 3) / 4 };
  }

  if (height !== null) {
    return { width: (height * 4) / 3, height };
  }

  return { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT };
};

/**
 * Reads a `Style:` row into the lettering, alignment and margins a line naming that style starts
 * with.
 *
 * @param row - The row, by column.
 * @param isLegacy - Whether this script numbers its alignments the older way.
 * @returns The style.
 */
const readStyle = (row: AssRow, isLegacy: boolean): NamedStyle => {
  const primary = parseAssColour(fieldOf(row, "primarycolour"));
  const size = Number(fieldOf(row, "fontsize"));
  const font = fieldOf(row, "fontname");

  const flag = (name: string): boolean => {
    const value = Number(fieldOf(row, name));

    return Number.isFinite(value) && value !== 0;
  };

  const margin = (name: string): number => {
    const value = Number(fieldOf(row, name));

    return Number.isFinite(value) ? value : 0;
  };

  return {
    text: {
      fontFamily: font === "" ? null : font,
      fontSize: Number.isFinite(size) && size > 0 ? size : null,
      colour: primary?.colour ?? null,
      opacity: primary?.opacity ?? null,
      isBold: flag("bold"),
      isItalic: flag("italic"),
      isUnderlined: flag("underline"),
      isStruckThrough: flag("strikeout"),
    },
    alignment: readAssAlignment(fieldOf(row, "alignment"), isLegacy) ?? BOTTOM_CENTRE,
    margins: {
      left: margin("marginl"),
      right: margin("marginr"),
      vertical: margin("marginv"),
    },
  };
};

/**
 * Turns the escapes a script writes inside its text into the characters they stand for — its two
 * spellings of a line break, and its hard space.
 *
 * @param text - A run of text between override blocks.
 * @returns The same run, as characters.
 */
const readEscapes = (text: string): string =>
  text.replaceAll(/\\N/g, "\n").replaceAll(/\\n/g, "\n").replaceAll(/\\h/g, " ");

/**
 * Turns a line's fragments, as ass-compiler split them at each override block, into runs of one
 * appearance each, applying the blocks as they are met.
 *
 * A block describes the lettering from where it sits to the end of the line or to the next block, so
 * a line reading `{\i1}sign{\i0} here` is three runs of which one is italic. `\r` starts over from
 * the line's own style, or from the style it names, which is how a script ends an override without
 * spelling out its opposite.
 *
 * Two kinds of run are left out because there are no words in them to read. A run drawn in vector
 * mode, between `\p1` and `\p0`, is the outline of a shape written as coordinates. A run the script
 * made fully transparent, and never fades in, is there to hold space.
 *
 * @param fragments - The line's fragments.
 * @param base - The lettering the line's named style starts it with.
 * @param styleNamed - The lettering of another style in the script, by name, for `\r` to start over
 *   from.
 * @returns The runs, and anything the blocks said about where the whole line sits.
 */
const readSpans = (
  fragments: readonly AssFragment[],
  base: AssTextStyle,
  styleNamed: (name: string) => AssTextStyle | undefined,
): {
  spans: (AssTextStyle & { text: string })[];
  alignment: number | null;
  position: AssPoint | null;
  restsAt: AssPoint | null;
} => {
  const spans: (AssTextStyle & { text: string })[] = [];

  let current: AssTextStyle = { ...base };
  let alignment: number | null = null;
  let position: AssPoint | null = null;
  let restsAt: AssPoint | null = null;
  let isDrawing = false;

  for (const fragment of fragments) {
    const overrides = readAssOverrides(fragment.tags);
    const startsFrom =
      overrides.reset === null
        ? current
        : overrides.reset === ""
          ? base
          : (styleNamed(overrides.reset) ?? base);

    const dressed = { ...startsFrom, ...overrides.style };

    current =
      overrides.fadesTo === null || dressed.opacity === null
        ? dressed
        : { ...dressed, opacity: Math.max(dressed.opacity, overrides.fadesTo) };
    alignment = overrides.alignment ?? alignment;
    position = overrides.position ?? position;
    restsAt = overrides.restsAt ?? restsAt;
    isDrawing = overrides.drawing === null ? isDrawing : overrides.drawing > 0;

    const said = readEscapes(fragment.text);

    if (said !== "" && !isDrawing && current.opacity !== 0) {
      spans.push({ ...current, text: said });
    }
  }

  return { spans, alignment, position, restsAt };
};

/**
 * Reads an Advanced SubStation script into lines that keep what they were dressed in, ass-compiler
 * doing the reading of the sections, rows, timestamps and override tags.
 *
 * The format carries far more than the words: a `[V4+ Styles]` section naming the lettering a line
 * can ask for, and override blocks inside a line changing it partway. Most of that describes how a
 * line looks, and some of it — `\pos` and the alignments — describes where on the picture it goes,
 * which is the difference between a subtitle and a sign painted on a shop window.
 *
 * Positions, margins and lettering sizes are written in the script's own coordinates, which
 * `[Script Info]` declares and which are not the video's. They all come back as fractions of the
 * picture — a size of `0.0667` being a fifteenth of its height — so that whatever draws them need
 * not know what the script thought it was being shown at, and so a script written for one resolution
 * looks the same shown at another.
 *
 * A line is taken for a sign where the script put it at a point of its own, with `\pos` or `\move`.
 * Every other line is read in a row — along the foot, through the middle or across the top, as its
 * alignment says — the way dialogue is, since a line moved to the top to clear the one below it, or
 * a song's words, is still something to read rather than a shop window. That is a structural
 * question rather than a question about what the style was called, so it survives a script whose
 * styles are named in a language nobody here reads. A moving line is placed where it comes to rest,
 * or where it starts where it comes to rest off the picture.
 *
 * A line naming a style the script never defined is dressed in its Default style, as libass dresses
 * it, and a style named with a leading asterisk answers to its name without one. A line whose
 * timestamps cannot be read is dropped rather than shown at zero.
 *
 * @param source - The script.
 * @returns Its lines.
 */
const parseAdvancedSubStation = (source: string): AssScript => {
  const { tree, isLegacy } = readAssScript(source);
  const styles = new Map<string, NamedStyle>();

  for (const row of tree.styles.style) {
    const name = fieldOf(row, "name");

    if (name !== "") {
      styles.set(styleKey(name), readStyle(row, isLegacy));
    }
  }

  const { width, height } = resolutionOf(tree.info);
  const isOnThePicture = (point: AssPoint): boolean =>
    point.x >= 0 && point.x <= width && point.y >= 0 && point.y <= height;

  const cues = tree.events.dialogue.flatMap((event): AssCue[] => {
    const { Start: from, End: to } = event;

    if (!Number.isFinite(from) || !Number.isFinite(to) || !("Text" in event)) {
      return [];
    }

    const named =
      styles.get(styleKey("Style" in event ? event.Style : "")) ?? styles.get("default");
    const base = named?.text ?? PLAIN_STYLE;
    const read = readSpans(event.Text.parsed, base, (name) => styles.get(styleKey(name))?.text);

    if (read.spans.every((span) => span.text.trim() === "")) {
      return [];
    }

    const spans = read.spans.map(({ fontSize, ...rest }) => ({
      ...rest,
      fontHeight: fontSize === null ? null : fontSize / height,
    }));

    const rowMargin = (value: number | undefined, fallback: number): number =>
      value !== undefined && Number.isFinite(value) && value !== 0 ? value : fallback;

    const margins = named?.margins ?? PLAIN_MARGINS;
    const alignment = read.alignment ?? named?.alignment ?? BOTTOM_CENTRE;
    const point =
      read.restsAt !== null && isOnThePicture(read.restsAt) ? read.restsAt : read.position;
    const position =
      point === null
        ? null
        : {
            x: Math.min(Math.max(point.x / width, 0), 1),
            y: Math.min(Math.max(point.y / height, 0), 1),
          };

    return [
      {
        from,
        to,
        spans,
        alignment,
        position,
        margins: {
          left: rowMargin(event.MarginL, margins.left) / width,
          right: rowMargin(event.MarginR, margins.right) / width,
          vertical: rowMargin(event.MarginV, margins.vertical) / height,
        },
        isSign: position !== null,
      },
    ];
  });

  return { cues };
};

export type { AssCue, AssMargins, AssScript, AssSpan };

export { parseAdvancedSubStation };
