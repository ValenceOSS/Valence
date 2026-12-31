import { parseText } from "media-captions";
import type { VTTCue } from "media-captions";
import type { WebVttCue } from "@ValenceCore/functions/writeWebVtt";

/**
 * Writes back the settings a cue's timing line carried, those that differ from what WebVTT assumes
 * where none is given, so a cue placed somewhere of its own stays there once it is moved.
 *
 * @param cue - The cue, as media-captions read it.
 * @returns The settings, as WebVTT spells them after the timing.
 */
const settingsOf = (cue: VTTCue): string => {
  const settings: string[] = [];

  if (cue.vertical !== "") {
    settings.push(`vertical:${cue.vertical}`);
  }

  if (cue.line !== "auto") {
    const line = cue.snapToLines ? String(cue.line) : `${String(cue.line)}%`;

    settings.push(cue.lineAlign === "start" ? `line:${line}` : `line:${line},${cue.lineAlign}`);
  }

  if (cue.position !== "auto") {
    const position = `${String(cue.position)}%`;

    settings.push(
      cue.positionAlign === "auto"
        ? `position:${position}`
        : `position:${position},${cue.positionAlign}`,
    );
  }

  if (cue.size !== 100) {
    settings.push(`size:${String(cue.size)}%`);
  }

  if (cue.align !== "center") {
    settings.push(`align:${cue.align}`);
  }

  return settings.join(" ");
};

/**
 * Reads the cues of a WebVTT or SubRip file with media-captions, which reads them the way the
 * WebVTT specification says a browser should: a byte order mark, Windows line endings, a missing
 * header, cue identifiers, notes, styles and regions are all taken in their stride, and a cue whose
 * timing cannot be read is skipped rather than failing the file.
 *
 * @param source - The file.
 * @param format - Which of the two it is.
 * @returns Its cues, with the settings each one's timing line carried.
 */
const readWebVtt = async (source: string, format: "vtt" | "srt"): Promise<WebVttCue[]> => {
  const { cues } = await parseText(source, { type: format });

  return cues.map((cue) => ({
    from: cue.startTime,
    to: cue.endTime,
    text: cue.text,
    settings: settingsOf(cue),
  }));
};

export { readWebVtt };
