import type { FakeXtreamStream } from "@ValenceTranscoder/xtream/fakeXtreamLineup";
import { fakeProgrammeAt } from "@ValenceTranscoder/xtream/fakeProgrammeAt";

const HOUR_MS = 60 * 60 * 1000;

const HOURS_BEHIND = 2;

const HOURS_AHEAD = 24;

/**
 * Writes text for inside an XML element or attribute.
 *
 * @param text - The text.
 * @returns It, with what XML reads as markup written as entities.
 */
const xmlOf = (text: string): string =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

/**
 * Writes a moment the way XMLTV does, to the second in UTC.
 *
 * @param at - The moment.
 * @returns It, as `YYYYMMDDhhmmss +0000`.
 */
const xmltvTimeOf = (at: Date): string =>
  `${at.toISOString().replaceAll(/[-:T]/gu, "").slice(0, 14)} +0000`;

/**
 * The guide a stand-in Xtream provider sends from xmltv.php, written a channel at a time so a lineup
 * of tens of thousands is never held whole: every channel with a guide id, and an hour-long
 * programme on each from two hours before now to a day after.
 *
 * @param streams - The channels.
 * @param now - When it is.
 * @yields The guide, in pieces.
 */
function* fakeXtreamGuide(streams: readonly FakeXtreamStream[], now: Date): Generator<string> {
  const guided = streams.filter((stream) => stream.epg_channel_id !== "");
  const first = Math.floor(now.getTime() / HOUR_MS) - HOURS_BEHIND;

  yield '<?xml version="1.0" encoding="UTF-8"?>\n<tv generator-info-name="valence-fake-xtream">\n';

  for (const stream of guided) {
    yield `  <channel id="${xmlOf(stream.epg_channel_id)}"><display-name>${xmlOf(stream.name)}</display-name></channel>\n`;
  }

  for (const stream of guided) {
    const id = xmlOf(stream.epg_channel_id);

    yield Array.from({ length: HOURS_BEHIND + HOURS_AHEAD }, (_, at) => {
      const start = new Date((first + at) * HOUR_MS);
      const stop = new Date((first + at + 1) * HOUR_MS);
      const { title, description } = fakeProgrammeAt(stream.name, first + at);

      return `  <programme start="${xmltvTimeOf(start)}" stop="${xmltvTimeOf(stop)}" channel="${id}"><title>${xmlOf(title)}</title><desc>${xmlOf(description)}</desc></programme>\n`;
    }).join("");
  }

  yield "</tv>\n";
}

export { fakeXtreamGuide };
