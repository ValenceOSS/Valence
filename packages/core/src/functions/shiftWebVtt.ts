import { readWebVtt } from "@ValenceCore/functions/readWebVtt";
import { shiftSubtitleCues } from "@ValenceCore/functions/shiftSubtitleCues";
import { writeWebVtt } from "@ValenceCore/functions/writeWebVtt";

/**
 * Moves every cue in a subtitle file so it lines up with a stream that begins partway into the
 * film, which is what a session started at a resume point delivers. A cue still on screen when the
 * stream begins is clipped to the start, and a cue finished before then is dropped along with its
 * text, since a cue at a negative time is a cue no player will show and some will choke on.
 *
 * @param content - The subtitle file as WebVTT.
 * @param seconds - How far into the film the stream begins.
 * @returns The same file with its cues moved back, and anything before the start removed.
 */
const shiftWebVtt = async (content: string, seconds: number): Promise<string> =>
  seconds === 0
    ? content
    : writeWebVtt(shiftSubtitleCues(await readWebVtt(content, "vtt"), seconds));

export { shiftWebVtt };
