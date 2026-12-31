import { parseAdvancedSubStation } from "@ValenceCore/functions/parseAdvancedSubStation";
import { readSubRip } from "@ValenceCore/functions/readSubRip";
import { writeWebVtt } from "@ValenceCore/functions/writeWebVtt";

const WEBVTT_HEADER = "WEBVTT";

/**
 * Converts a SubRip file to WebVTT, read by the `subtitle` library and written back by it.
 *
 * @param source - The subtitle file as SubRip.
 * @returns The same subtitles as WebVTT.
 */
const fromSubRip = async (source: string): Promise<string> => writeWebVtt(await readSubRip(source));

/**
 * Converts an Advanced SubStation script to WebVTT, reading it the way the styled lines are read so
 * the two forms of a track agree on what is said. Only the words survive: WebVTT has no way to say
 * where a sign goes or what it is dressed in, and a drawing or a run the script made invisible is not
 * words at all.
 *
 * @param source - The subtitle file as Advanced SubStation or SubStation Alpha.
 * @returns The same subtitles as WebVTT, in the order they start, with the styling stripped.
 */
const fromAdvancedSubStation = (source: string): string =>
  writeWebVtt(
    parseAdvancedSubStation(source).cues.map((cue) => ({
      from: cue.from,
      to: cue.to,
      text: cue.spans
        .map((span) => span.text)
        .join("")
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line !== "")
        .join("\n"),
      settings: "",
    })),
  );

/**
 * Converts a subtitle file to WebVTT, which is the only format a browser will take. A file already
 * in WebVTT is passed through, gaining the header if it was missing one; anything unrecognised is
 * treated as SubRip, that being the format most likely to be mislabelled.
 *
 * @param source - The subtitle file as it was stored.
 * @param format - What the file is meant to be, as the scanner recorded it.
 * @returns The subtitles as WebVTT.
 */
const toWebVtt = async (source: string, format: string): Promise<string> => {
  const normalised = format.toLowerCase();

  if (normalised === "vtt" || normalised === "webvtt") {
    return source.trimStart().startsWith(WEBVTT_HEADER)
      ? source
      : `${WEBVTT_HEADER}\n\n${source.trim()}\n`;
  }

  if (normalised === "ass" || normalised === "ssa") {
    return fromAdvancedSubStation(source);
  }

  return fromSubRip(source);
};

export { toWebVtt, fromSubRip, fromAdvancedSubStation };
