import { parseSync } from "subtitle";
import { readWebVtt } from "@ValenceCore/functions/readWebVtt";
import type { WebVttCue } from "@ValenceCore/functions/writeWebVtt";

const A_LINE_BREAK = /\r\n|\r/g;

/**
 * Reads the cues of a SubRip file with the `subtitle` library, which takes a byte order mark,
 * Windows line endings, a missing cue number and hours written with one digit or none, and keeps a
 * line of a cue that follows a blank one. A file it refuses outright, for a cue whose timing is
 * nonsense, is read again by media-captions, which skips that cue and keeps the rest.
 *
 * @param source - The file.
 * @returns Its cues.
 */
const readSubRip = async (source: string): Promise<WebVttCue[]> => {
  try {
    return parseSync(source.replaceAll(A_LINE_BREAK, "\n")).flatMap((node) =>
      node.type === "cue"
        ? [
            {
              from: node.data.start / 1000,
              to: node.data.end / 1000,
              text: node.data.text,
              settings: "",
            },
          ]
        : [],
    );
  } catch {
    return readWebVtt(source, "srt");
  }
};

export { readSubRip };
