import { stringifySync } from "subtitle";

type WebVttCue = {
  from: number;
  to: number;
  text: string;
  settings: string;
};

const WEBVTT_HEADER = "WEBVTT";

/**
 * Writes cues as a WebVTT file with the `subtitle` library, in the order they start, as WebVTT asks.
 * A position before the start of the file is written as zero, and a blank line inside a cue's words
 * is left out, since a blank line ends a cue and would cut off everything after it.
 *
 * @param cues - The cues, positions in seconds.
 * @returns The file.
 */
const writeWebVtt = (cues: readonly WebVttCue[]): string =>
  stringifySync(
    [
      { type: "header", data: WEBVTT_HEADER },
      ...cues
        .map((cue) => ({ ...cue, text: cue.text.replaceAll(/\n\s*(?=\n)/g, "") }))
        .filter((cue) => cue.text.trim() !== "")
        .sort((one, other) => one.from - other.from)
        .map((cue) => ({
          type: "cue" as const,
          data: {
            start: Math.round(Math.max(cue.from, 0) * 1000),
            end: Math.round(Math.max(cue.to, 0) * 1000),
            text: cue.text,
            settings: cue.settings,
          },
        })),
    ],
    { format: "WebVTT" },
  );

export type { WebVttCue };

export { writeWebVtt };
