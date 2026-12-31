import { z } from "zod";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { readXtreamJson } from "@ValenceServer/live/readXtreamJson";
import { xtreamApiAddressOf } from "@ValenceServer/live/xtreamApiAddressOf";
import { XtreamNumberSchema } from "@ValenceServer/live/XtreamNumberSchema";
import type { LiveRecording, XtreamLogin } from "@ValenceContracts/schemas/LiveTv";

const MOST_BYTES = 20 * 1024 * 1024;

const DAY_MS = 24 * 60 * 60 * 1000;

const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/u;

const TableSchema = z.object({
  epg_listings: z.array(
    z.object({
      title: z.string().nullish(),
      description: z.string().nullish(),
      start_timestamp: XtreamNumberSchema,
      stop_timestamp: XtreamNumberSchema,
      has_archive: XtreamNumberSchema,
    }),
  ),
});

/**
 * Text as a provider's programme table sends it: base64, as panels write it, or plain where one
 * does not.
 *
 * @param text - The text as sent.
 * @returns It, readable, or nothing where it is empty.
 */
const textOf = (text: string | null | undefined): string | null => {
  const sent = (text ?? "").trim();

  if (sent === "") {
    return null;
  }

  if (sent.length % 4 !== 0 || !BASE64.test(sent)) {
    return sent;
  }

  const read = Buffer.from(sent, "base64").toString("utf8").trim();

  return read === "" || read.includes("�") ? sent : read;
};

/**
 * The programmes of one of an Xtream provider's channels that can be caught up on, newest first:
 * those the provider says it kept, that have begun, and that began inside the days the channel is
 * kept for, so one the provider has since let go is never offered.
 *
 * @param login - The server and the account.
 * @param streamId - The channel's id at the provider.
 * @param archiveDays - How many days the channel is kept for.
 * @param now - When it is.
 * @param fetcher - How a request is sent.
 * @returns The programmes, or why they could not be read.
 */
const readXtreamRecordings = async (
  login: XtreamLogin,
  streamId: string,
  archiveDays: number,
  now: Date,
  fetcher: typeof fetch,
): Promise<LiveRecording[] | Message> => {
  const table = await readXtreamJson(
    xtreamApiAddressOf(login, "player_api.php", {
      action: "get_simple_data_table",
      stream_id: streamId,
    }),
    MOST_BYTES,
    TableSchema,
    fetcher,
  );

  if (table === null) {
    return toMessage("server.live.theProvidersRecordingsCouldNotBeRead");
  }

  const earliest = now.getTime() - archiveDays * DAY_MS;

  return table.epg_listings
    .flatMap((listing) => {
      const start = listing.start_timestamp === null ? null : listing.start_timestamp * 1000;
      const stop = listing.stop_timestamp === null ? null : listing.stop_timestamp * 1000;

      return listing.has_archive === 1 &&
        start !== null &&
        stop !== null &&
        stop > start &&
        start >= earliest &&
        start <= now.getTime()
        ? [
            {
              startsAt: new Date(start).toISOString(),
              endsAt: new Date(stop).toISOString(),
              title: textOf(listing.title) ?? "",
              description: textOf(listing.description),
            },
          ]
        : [];
    })
    .sort((left, right) => right.startsAt.localeCompare(left.startsAt));
};

export { readXtreamRecordings };
