import { describe, expect, it, vi } from "vitest";
import { createAnswerKeeper } from "@ValenceServer/sources/createAnswerKeeper";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";
import { createSongPreviews } from "@ValenceServer/music/web/createSongPreviews";
import type { SongFound } from "@ValenceServer/music/web/SongFoundSchema";

const PREVIEW = "https://cdnt-preview.dzcdn.net/api/1/1/a.mp3?hdnea=exp=1";

const aWeb = (answer: (address: string) => JsonValue | null) => {
  const web = {
    json: vi.fn((address: string): Promise<JsonValue | null> => Promise.resolve(answer(address))),
    bytes: vi.fn((): Promise<Uint8Array | null> => Promise.resolve(null)),
    text: vi.fn((): Promise<string | null> => Promise.resolve(null)),
  };

  return web satisfies MusicWeb;
};

const track = (
  id: number,
  title: string,
  artist: string,
  album: string,
  preview = PREVIEW,
): JsonValue => ({
  id,
  title,
  title_short: title,
  duration: 180 + id,
  preview,
  artist: { name: artist },
  album: { title: album },
});

const kept = () => createAnswerKeeper<SongFound | null>(60_000);

describe("createSongPreviews", () => {
  it("finds a song on Deezer by its title and artist, keeping its track and its length", async () => {
    const web = aWeb(() => ({ data: [track(1, "Man I Need", "Olivia Dean", "Man I Need")] }));
    const previews = createSongPreviews({ web, kept: kept() });
    const song = { title: "Man I Need", artist: "Olivia Dean", album: null };

    expect(previews.knows(song)).toBe(false);
    expect(await previews.find(song)).toBe(1);
    expect(previews.knows(song)).toBe(true);
    expect(previews.lengthOf(song)).toBe(181);
    expect(web.json.mock.calls[0]?.[0]).toBe(
      "https://api.deezer.com/search/track?q=Olivia%20Dean%20Man%20I%20Need&limit=15",
    );
  });

  it("matches the title without its featuring part, and the artist or the first credited", async () => {
    const web = aWeb(() => ({
      data: [
        track(1, "Sweet (Karaoke)", "Orion Sun", "Hits"),
        track(2, "Sweet", "Somebody Else", "Sweet"),
        track(3, "Sweet (feat. Liv)", "Orion Sun", "Orion"),
      ],
    }));
    const previews = createSongPreviews({ web, kept: kept() });

    expect(await previews.find({ title: "Sweet", artist: "Orion Sun & Liv", album: null })).toBe(3);
  });

  it("never takes an artist whose name only begins with the one asked for", async () => {
    const web = aWeb(() => ({
      data: [
        track(1, "Sweet", "Orion Sundays", "Sweet"),
        track(2, "Sweet", "Orion Sun & Liv", "Sweet"),
      ],
    }));
    const previews = createSongPreviews({ web, kept: kept() });

    expect(await previews.find({ title: "Sweet", artist: "Orion Sun", album: null })).toBe(2);
    expect(await previews.find({ title: "Sweet", artist: "Orion", album: null })).toBeNull();
  });

  it("takes a title that differs only by a note in brackets, but never another version of the song", async () => {
    const web = aWeb(() => ({
      data: [
        track(1, "The Saddest Song (Remix)", "Damon Albarn", "Remixes"),
        track(
          2,
          "The Saddest Song (from Artificial Original Motion Picture Soundtrack)",
          "Damon Albarn",
          "Artificial",
        ),
        track(3, "Panphallic (Live)", "Damon Albarn", "Live"),
      ],
    }));
    const previews = createSongPreviews({ web, kept: kept() });

    expect(
      await previews.find({ title: "The Saddest Song", artist: "Damon Albarn", album: null }),
    ).toBe(2);
    expect(
      await previews.find({ title: "Panphallic", artist: "Damon Albarn", album: null }),
    ).toBeNull();
  });

  it("takes the title that is exactly the same ahead of one with a note in brackets", async () => {
    const web = aWeb(() => ({
      data: [track(1, "Glue (2024 Edit)", "Bicep", "Glue"), track(2, "Glue", "Bicep", "Bicep")],
    }));
    const previews = createSongPreviews({ web, kept: kept() });

    expect(await previews.find({ title: "Glue", artist: "Bicep", album: null })).toBe(2);
  });

  it("prefers the record the list names, and takes none without a preview", async () => {
    const web = aWeb(() => ({
      data: [
        track(1, "Glue", "Bicep", "Glue - Single"),
        track(2, "Glue", "Bicep", "Bicep"),
        track(3, "Apricots", "Bicep", "Bicep", ""),
      ],
    }));
    const previews = createSongPreviews({ web, kept: kept() });

    expect(await previews.find({ title: "Glue", artist: "Bicep", album: "Bicep" })).toBe(2);
    expect(await previews.find({ title: "Apricots", artist: "Bicep", album: null })).toBeNull();
  });

  it("asks again later where Deezer could not be asked or was too busy, rather than keeping nothing", async () => {
    let isBusy = true;
    const web = aWeb(() =>
      isBusy
        ? { error: { type: "Exception", message: "Quota limit exceeded", code: 4 } }
        : { data: [track(1, "Glue", "Bicep", "Bicep")] },
    );
    const previews = createSongPreviews({ web, kept: kept() });
    const song = { title: "Glue", artist: "Bicep", album: null };

    await expect(previews.find(song)).rejects.toThrow();

    isBusy = false;

    expect(await previews.find(song)).toBe(1);
  });

  it("reads a fresh link to a track’s preview, holding it for a few minutes", async () => {
    let at = 0;
    const web = aWeb((address) =>
      address.endsWith("/track/7") ? { id: 7, preview: `${PREVIEW}&at=${at.toString()}` } : null,
    );
    const previews = createSongPreviews({ web, kept: kept(), now: () => at });

    expect(await previews.linkOf(7)).toBe(`${PREVIEW}&at=0`);

    at = 60_000;

    expect(await previews.linkOf(7)).toBe(`${PREVIEW}&at=0`);

    at = 6 * 60_000;

    expect(await previews.linkOf(7)).toBe(`${PREVIEW}&at=360000`);
  });

  it("looks for every song of a list not looked for yet, through the slower way", async () => {
    const web = aWeb(() => ({ data: [] }));
    const searchWeb = aWeb(() => ({ data: [track(1, "Glue", "Bicep", "Bicep")] }));
    const previews = createSongPreviews({ web, searchWeb, kept: kept() });
    const glue = { title: "Glue", artist: "Bicep", album: null };

    previews.warm([glue, glue]);
    await vi.waitFor(() => {
      expect(previews.knows(glue)).toBe(true);
    });

    expect(searchWeb.json).toHaveBeenCalledTimes(1);
    expect(web.json).not.toHaveBeenCalled();
    expect(await previews.find(glue)).toBe(1);
  });
});
