import { readWebVtt } from "@ValenceCore/functions/readWebVtt";
import { shiftSubtitleCues } from "@ValenceCore/functions/shiftSubtitleCues";
import { writeWebVtt } from "@ValenceCore/functions/writeWebVtt";

type TimedPart = { content: string; offsetSeconds: number };

/**
 * Joins the WebVTT tracks of a film's parts into one track for the whole film, each part's cues
 * moved on by how long the parts before it play.
 *
 * @param parts - Each part's track, in order, with where that part starts in the film.
 * @returns The one track.
 */
const joinWebVtt = async (parts: readonly TimedPart[]): Promise<string> => {
  const read = await Promise.all(
    parts.map(async ({ content, offsetSeconds }) =>
      shiftSubtitleCues(await readWebVtt(content, "vtt"), -offsetSeconds),
    ),
  );

  return writeWebVtt(read.flat());
};

export type { TimedPart };

export { joinWebVtt };
