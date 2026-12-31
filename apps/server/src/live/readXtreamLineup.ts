import { z } from "zod";
import { toMessage } from "@ValenceI18n/toMessage";
import type { Message } from "@ValenceI18n/MessageSchema";
import { readXtreamJson } from "@ValenceServer/live/readXtreamJson";
import { xtreamApiAddressOf } from "@ValenceServer/live/xtreamApiAddressOf";
import { XtreamNumberSchema } from "@ValenceServer/live/XtreamNumberSchema";
import type { XtreamLogin } from "@ValenceContracts/schemas/LiveTv";

type XtreamLineup = {
  categories: { id: string; name: string }[];
  streams: {
    id: string;
    number: string | null;
    name: string;
    logoUrl: string | null;
    guideId: string | null;
    categoryId: string | null;
    isAdult: boolean;
    archiveDays: number | null;
  }[];
};

const MOST_CATEGORY_BYTES = 5 * 1024 * 1024;

const MOST_STREAM_BYTES = 96 * 1024 * 1024;

const IdSchema = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((value) => (value === null || value === undefined ? "" : String(value).trim()));

const TextSchema = z
  .string()
  .nullish()
  .transform((value) =>
    value === null || value === undefined || value.trim() === "" ? null : value.trim(),
  );

const CategoriesSchema = z.array(
  z.object({ category_id: IdSchema, category_name: z.string().nullish() }),
);

const StreamsSchema = z.array(
  z.object({
    stream_id: IdSchema,
    num: XtreamNumberSchema,
    name: z.string().nullish(),
    stream_icon: TextSchema,
    epg_channel_id: TextSchema,
    category_id: IdSchema,
    is_adult: XtreamNumberSchema,
    tv_archive: XtreamNumberSchema,
    tv_archive_duration: XtreamNumberSchema,
  }),
);

/**
 * Reads an Xtream provider's live categories and live channels, in the order it lists them, each
 * with whether it is for adults and how many days of it can be caught up on. A channel with no id is
 * passed over, since nothing could play it, and one with no name is named by its number or id.
 *
 * @param login - The server and the account.
 * @param fetcher - How a request is sent.
 * @returns The lineup, or why it could not be read.
 */
const readXtreamLineup = async (
  login: XtreamLogin,
  fetcher: typeof fetch,
): Promise<XtreamLineup | Message> => {
  const [categories, streams] = await Promise.all([
    readXtreamJson(
      xtreamApiAddressOf(login, "player_api.php", { action: "get_live_categories" }),
      MOST_CATEGORY_BYTES,
      CategoriesSchema,
      fetcher,
    ),
    readXtreamJson(
      xtreamApiAddressOf(login, "player_api.php", { action: "get_live_streams" }),
      MOST_STREAM_BYTES,
      StreamsSchema,
      fetcher,
    ),
  ]);

  if (categories === null || streams === null) {
    return toMessage("server.live.theProvidersChannelsCouldNotBeRead");
  }

  return {
    categories: categories
      .filter((category) => category.category_id !== "")
      .map((category) => ({
        id: category.category_id,
        name: category.category_name?.trim() || category.category_id,
      })),
    streams: streams
      .filter((stream) => stream.stream_id !== "")
      .map((stream) => {
        const number = stream.num === null ? null : String(stream.num);

        return {
          id: stream.stream_id,
          number,
          name: stream.name?.trim() || number || stream.stream_id,
          logoUrl: stream.stream_icon,
          guideId: stream.epg_channel_id,
          categoryId: stream.category_id === "" ? null : stream.category_id,
          isAdult: stream.is_adult === 1,
          archiveDays:
            stream.tv_archive === 1 &&
            stream.tv_archive_duration !== null &&
            stream.tv_archive_duration >= 1
              ? Math.floor(stream.tv_archive_duration)
              : null,
        };
      }),
  };
};

export type { XtreamLineup };

export { readXtreamLineup };
