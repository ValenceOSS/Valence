import { describe, expect, it } from "vitest";
import { readXtreamLineup } from "@ValenceServer/live/readXtreamLineup";

const addressOf = (input: string | URL | Request): string =>
  input instanceof Request ? input.url : input.toString();

const LOGIN = { address: "http://line.example.com", username: "u", password: "p" };

const answeringBy =
  (byAction: Record<string, object | string>) => (input: string | URL | Request) => {
    const action = new URL(addressOf(input)).searchParams.get("action") ?? "";
    const body = byAction[action];

    return Promise.resolve(
      body === undefined
        ? new Response("", { status: 404 })
        : new Response(typeof body === "string" ? body : JSON.stringify(body)),
    );
  };

describe("readXtreamLineup", () => {
  it("reads the categories and channels, however the provider writes their ids", async () => {
    await expect(
      readXtreamLineup(
        LOGIN,
        answeringBy({
          get_live_categories: [
            { category_id: "1", category_name: "UK | News" },
            { category_id: 2, category_name: "" },
            { category_id: "", category_name: "No id" },
          ],
          get_live_streams: [
            {
              num: 1,
              name: " News One ",
              stream_id: 101,
              stream_icon: "http://logos/1.png",
              epg_channel_id: "news.one",
              category_id: "1",
              is_adult: "0",
              tv_archive: 1,
              tv_archive_duration: "3",
            },
            {
              num: "2",
              name: "",
              stream_id: "102",
              stream_icon: "",
              epg_channel_id: null,
              category_id: null,
              is_adult: 1,
              tv_archive: 0,
            },
            { name: "No id", stream_id: null },
          ],
        }),
      ),
    ).resolves.toStrictEqual({
      categories: [
        { id: "1", name: "UK | News" },
        { id: "2", name: "2" },
      ],
      streams: [
        {
          id: "101",
          number: "1",
          name: "News One",
          logoUrl: "http://logos/1.png",
          guideId: "news.one",
          categoryId: "1",
          isAdult: false,
          archiveDays: 3,
        },
        {
          id: "102",
          number: "2",
          name: "2",
          logoUrl: null,
          guideId: null,
          categoryId: null,
          isAdult: true,
          archiveDays: null,
        },
      ],
    });
  });

  it("says the channels could not be read where either list is missing or not a list", async () => {
    await expect(
      readXtreamLineup(LOGIN, answeringBy({ get_live_categories: [] })),
    ).resolves.toMatchObject({ code: "server.live.theProvidersChannelsCouldNotBeRead" });
    await expect(
      readXtreamLineup(
        LOGIN,
        answeringBy({ get_live_categories: [], get_live_streams: { user_info: { auth: 0 } } }),
      ),
    ).resolves.toMatchObject({ code: "server.live.theProvidersChannelsCouldNotBeRead" });
  });
});
