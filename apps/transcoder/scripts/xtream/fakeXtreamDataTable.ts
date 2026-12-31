import type { FakeXtreamStream } from "@ValenceTranscoder/xtream/fakeXtreamLineup";
import { fakeProgrammeAt } from "@ValenceTranscoder/xtream/fakeProgrammeAt";

const HOUR_MS = 60 * 60 * 1000;

const DAY_MS = 24 * HOUR_MS;

const HOURS_AHEAD = 24;

/**
 * Writes a moment the way panels write their clock, to the second in their own time zone.
 *
 * @param at - The moment.
 * @param timezone - The panel's time zone.
 * @returns It, as `YYYY-MM-DD hh:mm:ss`.
 */
const panelClockOf = (at: Date, timezone: string): string => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(at)
      .map((part) => [part.type, part.value]),
  );

  return `${parts.year ?? ""}-${parts.month ?? ""}-${parts.day ?? ""} ${parts.hour ?? ""}:${parts.minute ?? ""}:${parts.second ?? ""}`;
};

/**
 * What a stand-in Xtream provider answers `get_simple_data_table` with for one channel: an
 * hour-long programme each hour from as far back as the channel keeps to a day ahead, titles and
 * descriptions in base64 as panels send them, each saying whether it can be caught up on, which
 * one that has begun can be on a channel that keeps an archive.
 *
 * @param stream - The channel, or nothing for one the provider does not have.
 * @param now - When it is.
 * @param timezone - The panel's time zone, which its clock is written in.
 * @returns The answer's body.
 */
const fakeXtreamDataTable = (
  stream: FakeXtreamStream | undefined,
  now: Date,
  timezone: string,
): string => {
  if (stream === undefined) {
    return JSON.stringify({ epg_listings: [] });
  }

  const keptMs = stream.tv_archive === 1 ? stream.tv_archive_duration * DAY_MS : 0;
  const first = Math.floor((now.getTime() - Math.max(keptMs, 2 * HOUR_MS)) / HOUR_MS);
  const last = Math.floor(now.getTime() / HOUR_MS) + HOURS_AHEAD;

  const listings = Array.from({ length: last - first }, (_, at) => {
    const start = new Date((first + at) * HOUR_MS);
    const stop = new Date((first + at + 1) * HOUR_MS);
    const { title, description } = fakeProgrammeAt(stream.name, first + at);
    const hasBegun = start.getTime() <= now.getTime();
    const isKept = start.getTime() >= now.getTime() - keptMs;

    return {
      id: `${stream.stream_id.toString()}-${(first + at).toString()}`,
      epg_id: stream.epg_channel_id,
      title: Buffer.from(title).toString("base64"),
      lang: "en",
      start: panelClockOf(start, timezone),
      end: panelClockOf(stop, timezone),
      description: Buffer.from(description).toString("base64"),
      channel_id: stream.epg_channel_id,
      start_timestamp: Math.floor(start.getTime() / 1000).toString(),
      stop_timestamp: Math.floor(stop.getTime() / 1000).toString(),
      now_playing: hasBegun && stop.getTime() > now.getTime() ? 1 : 0,
      has_archive: keptMs > 0 && hasBegun && isKept ? 1 : 0,
    };
  });

  return JSON.stringify({ epg_listings: listings });
};

export { fakeXtreamDataTable };
