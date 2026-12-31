import { stringify } from "ass-compiler";
import type { ParsedASS } from "ass-compiler";
import { readAssScript } from "@ValenceCore/functions/readAssScript";
import type { TimedPart } from "@ValenceServer/subtitles/joinWebVtt";

type AssEvent = ParsedASS["events"]["dialogue"][number];

const A_SECTION = /^\s*\[(?<name>.+)\]\s*$/;

const LEGACY_STYLES = "[V4 Styles]";

const STYLES = "[V4+ Styles]";

/**
 * Whether ass-compiler keeps a section of a script: its header, its styles and its events.
 *
 * @param name - The section's name, lowered.
 * @returns Whether it does.
 */
const keepsSection = (name: string): boolean =>
  name === "script info" || name === "events" || /^v4\+? styles$/.test(name);

/**
 * The sections of a script ass-compiler does not keep, such as the fonts and pictures a script
 * carries inside it, as the script wrote them.
 *
 * @param source - The script.
 * @returns Those sections' lines, headings included.
 */
const otherSectionsOf = (source: string): string[] => {
  let isKept = true;

  return source.split(/\r\n|\r|\n/).filter((line) => {
    const heading = A_SECTION.exec(line);

    if (heading !== null) {
      isKept = keepsSection((heading.groups?.["name"] ?? "").toLowerCase());
    }

    return !isKept;
  });
};

/**
 * One part's events moved on by some seconds, each keeping its text exactly as it was written, and
 * an event whose timing or text cannot be read left out.
 *
 * @param events - The events.
 * @param offsetSeconds - How far to move each one.
 * @returns The events, moved.
 */
const shiftEvents = (events: readonly AssEvent[], offsetSeconds: number): AssEvent[] =>
  events.flatMap((event) => {
    const { Start: start, End: end } = event;

    return !Number.isFinite(start) || !Number.isFinite(end) || !("Text" in event)
      ? []
      : [
          {
            ...event,
            Start: start + offsetSeconds,
            End: end + offsetSeconds,
            Text: { ...event.Text, parsed: [{ tags: [], text: event.Text.raw, drawing: [] }] },
          },
        ];
  });

/**
 * Joins the Advanced SubStation scripts of a film's parts into one script for the whole film, read
 * and written by ass-compiler: the first part's script, its styles and header kept, with every later
 * part's events moved on by how long the parts before it play and added to its events. The sections
 * ass-compiler does not keep are carried over from the first part as it wrote them, and a script
 * that numbers its alignments the older way keeps the heading that says so.
 *
 * @param parts - Each part's script, in order, with where that part starts in the film.
 * @returns The one script.
 */
const joinAdvancedSubStation = (parts: readonly TimedPart[]): string => {
  const [first] = parts;

  if (first === undefined) {
    return "";
  }

  const read = parts.map(({ content, offsetSeconds }) => {
    const { tree } = readAssScript(content);

    return {
      dialogue: shiftEvents(tree.events.dialogue, offsetSeconds),
      comment: shiftEvents(tree.events.comment, offsetSeconds),
    };
  });

  const { tree, isLegacy } = readAssScript(first.content);
  const written = stringify({
    ...tree,
    events: {
      ...tree.events,
      dialogue: read.flatMap((one) => one.dialogue),
      comment: read.flatMap((one) => one.comment),
    },
  });
  const script = isLegacy ? written.replace(STYLES, LEGACY_STYLES) : written;
  const others = otherSectionsOf(first.content);

  return others.length === 0 ? script : [script, ...others].join("\n");
};

export { joinAdvancedSubStation };
