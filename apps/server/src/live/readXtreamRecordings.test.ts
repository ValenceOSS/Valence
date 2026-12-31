import { describe, expect, it } from "vitest";
import { readXtreamRecordings } from "@ValenceServer/live/readXtreamRecordings";

const LOGIN = { address: "http://line.example.com", username: "u", password: "p" };

const NOW = new Date("2026-12-04T12:30:00Z");

const seconds = (iso: string) => String(Date.parse(iso) / 1000);

const listing = (start: string, stop: string, hasArchive: number, title = "News at Ten") => ({
  title: Buffer.from(title).toString("base64"),
  description: Buffer.from("The day’s news.").toString("base64"),
  start_timestamp: seconds(start),
  stop_timestamp: seconds(stop),
  has_archive: hasArchive,
});

const answering =
  (body: object | string, status = 200) =>
  (input: string | URL | Request) => {
    const asked = input instanceof Request ? input.url : input.toString();

    return Promise.resolve(
      asked.includes("action=get_simple_data_table") && asked.includes("stream_id=101")
        ? new Response(typeof body === "string" ? body : JSON.stringify(body), { status })
        : new Response("", { status: 404 }),
    );
  };

describe("readXtreamRecordings", () => {
  it("lists the programmes the provider kept, newest first, with their titles decoded", async () => {
    await expect(
      readXtreamRecordings(
        LOGIN,
        "101",
        3,
        NOW,
        answering({
          epg_listings: [
            listing("2026-12-04T09:00:00Z", "2026-12-04T10:00:00Z", 1, "Morning"),
            listing("2026-12-04T11:00:00Z", "2026-12-04T12:00:00Z", 1, "Late morning"),
          ],
        }),
      ),
    ).resolves.toStrictEqual([
      {
        startsAt: "2026-12-04T11:00:00.000Z",
        endsAt: "2026-12-04T12:00:00.000Z",
        title: "Late morning",
        description: "The day’s news.",
      },
      {
        startsAt: "2026-12-04T09:00:00.000Z",
        endsAt: "2026-12-04T10:00:00.000Z",
        title: "Morning",
        description: "The day’s news.",
      },
    ]);
  });

  it("leaves out what was not kept, has not begun, began before the archive, or runs backwards", async () => {
    const recordings = await readXtreamRecordings(
      LOGIN,
      "101",
      1,
      NOW,
      answering({
        epg_listings: [
          listing("2026-12-04T10:00:00Z", "2026-12-04T11:00:00Z", 0),
          listing("2026-12-04T13:00:00Z", "2026-12-04T14:00:00Z", 1),
          listing("2026-12-03T10:00:00Z", "2026-12-03T11:00:00Z", 1),
          listing("2026-12-04T09:00:00Z", "2026-12-04T08:00:00Z", 1),
          listing("2026-12-04T12:00:00Z", "2026-12-04T13:00:00Z", 1),
        ],
      }),
    );

    expect(Array.isArray(recordings) && recordings.map((one) => one.startsAt)).toStrictEqual([
      "2026-12-04T12:00:00.000Z",
    ]);
  });

  it("keeps a title a provider sent as plain text", async () => {
    const recordings = await readXtreamRecordings(
      LOGIN,
      "101",
      1,
      NOW,
      answering({
        epg_listings: [
          {
            ...listing("2026-12-04T11:00:00Z", "2026-12-04T12:00:00Z", 1),
            title: "Plain title!",
            description: "",
          },
        ],
      }),
    );

    expect(Array.isArray(recordings) && recordings[0]).toMatchObject({
      title: "Plain title!",
      description: null,
    });
  });

  it("says the list could not be read", async () => {
    await expect(
      readXtreamRecordings(LOGIN, "101", 1, NOW, answering("<html>")),
    ).resolves.toMatchObject({
      code: "server.live.theProvidersRecordingsCouldNotBeRead",
    });
  });
});
