import { parse } from "ass-compiler";
import type { ParsedASS } from "ass-compiler";

type AssScriptTree = {
  tree: ParsedASS;
  isLegacy: boolean;
};

const EVENT_COLUMNS = [
  "start",
  "end",
  "style",
  "name",
  "marginl",
  "marginr",
  "marginv",
  "effect",
  "text",
];

const COLUMNS_A_LINE_NEEDS = ["start", "end", "text"];

const A_SECTION = /^\[(?<name>.+)\]$/;

const A_FORMAT_LINE = /^Format\s*:/i;

const AN_EVENT_LINE = /^(?:Dialogue|Comment)\s*:/i;

const A_LINE_BREAK = /\r\n|\r|\n/;

/**
 * Whether a `Format:` line names every column a line cannot be read without.
 *
 * @param line - The `Format:` line.
 * @returns Whether it names the start, the end and the text.
 */
const namesWhatALineNeeds = (line: string): boolean => {
  const columns = line
    .slice(line.indexOf(":") + 1)
    .split(",")
    .map((column) => column.trim().toLowerCase());

  return COLUMNS_A_LINE_NEEDS.every((name) => columns.includes(name));
};

/**
 * Reads an Advanced SubStation or SubStation Alpha script with ass-compiler, after making it into
 * the shape that library expects of every script: lines broken however the script broke them, and
 * an events section whose `Format:` line names the start, end and text. Where it names none, or
 * names them without those, the order every tool writes is assumed, as libass assumes it, with the
 * older scripts' `Marked` column in place of the layer.
 *
 * @param source - The script.
 * @returns What ass-compiler read of it, and whether it numbers its alignments the older way.
 */
const readAssScript = (source: string): AssScriptTree => {
  const lines: string[] = [];

  let section = "";
  let hasEventFormat = false;
  let isLegacy = false;

  for (const written of source.split(A_LINE_BREAK)) {
    const line = written.trim();
    const heading = A_SECTION.exec(line);

    if (heading !== null) {
      section = (heading.groups?.["name"] ?? "").toLowerCase();
      isLegacy ||= section === "v4 styles";
      lines.push(line);

      continue;
    }

    if (section === "events" && A_FORMAT_LINE.test(line)) {
      if (namesWhatALineNeeds(line)) {
        hasEventFormat = true;
        lines.push(line);
      }

      continue;
    }

    if (section === "events" && AN_EVENT_LINE.test(line) && !hasEventFormat) {
      hasEventFormat = true;
      lines.push(`format:${[isLegacy ? "marked" : "layer", ...EVENT_COLUMNS].join(",")}`);
    }

    lines.push(line);
  }

  return { tree: parse(lines.join("\n")), isLegacy };
};

export type { AssScriptTree };

export { readAssScript };
