import { describe, expect, it, vi } from "vitest";
import type { EditorsShelf } from "@ValenceContracts/schemas/MusicEditors";
import { createEditorsShelves } from "@ValenceServer/music/editors/createEditorsShelves";

const shelf = (title: string | null, source: "apple" | "deezer"): EditorsShelf => ({
  title,
  playlists: [
    {
      id: `${source}:1`,
      url: "https://a.b/1",
      title: "One",
      curator: null,
      coverUrl: null,
      source,
      leadArtist: null,
      chart: null,
    },
  ],
});

const APPLE = shelf("Christmas is Coming", "apple");

const DEEZER = shelf(null, "deezer");

describe("createEditorsShelves", () => {
  it("finds each playlist’s lead artist out of sight, and gives it with the rows after", async () => {
    const readLeadArtist = vi.fn(() => Promise.resolve("Mariah Carey"));
    const shelves = createEditorsShelves({
      readApple: () => Promise.resolve([APPLE]),
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
      readLeadArtist,
    });

    await shelves.read();

    await vi.waitFor(async () => {
      const [first] = await shelves.read();

      expect(first?.playlists[0]?.leadArtist).toBe("Mariah Carey");
    });
    expect(readLeadArtist).toHaveBeenCalledTimes(1);
  });

  it("reads Apple Music’s rows for the server’s country, and not Deezer’s", async () => {
    const readApple = vi.fn(() => Promise.resolve([APPLE]));
    const readDeezer = vi.fn(() => Promise.resolve(DEEZER));
    const shelves = createEditorsShelves({
      readApple,
      readDeezer,
      readCountry: () => Promise.resolve("GB"),
    });

    await expect(shelves.read()).resolves.toEqual([APPLE]);
    expect(readApple).toHaveBeenCalledWith("GB");
    expect(readDeezer).not.toHaveBeenCalled();
  });

  it("falls back on Deezer where Apple gives nothing or fails", async () => {
    const shelves = createEditorsShelves({
      readApple: () => Promise.reject(new Error("down")),
      readDeezer: () => Promise.resolve(DEEZER),
      readCountry: () => Promise.resolve("GB"),
    });

    await expect(shelves.read()).resolves.toEqual([DEEZER]);
  });

  it("keeps what it read for six hours, then gives it at once while it asks again", async () => {
    let now = 0;
    const readApple = vi.fn(() => Promise.resolve([APPLE]));
    const shelves = createEditorsShelves({
      readApple,
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
      now: () => now,
    });

    await shelves.read();
    await shelves.read();
    expect(readApple).toHaveBeenCalledTimes(1);

    now += 7 * 60 * 60 * 1000;
    expect(await shelves.read()).toEqual([APPLE]);
    await vi.waitFor(() => {
      expect(readApple).toHaveBeenCalledTimes(2);
    });
  });

  it("reads the rows, their lead artists and their covers before anybody asks when warmed", async () => {
    const readApple = vi.fn(() => Promise.resolve([APPLE]));
    const readLeadArtist = vi.fn(() => Promise.resolve("Mariah Carey"));
    const readCover = vi.fn(() => Promise.resolve());
    const shelves = createEditorsShelves({
      readApple,
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
      readLeadArtist,
      readCover,
    });

    await shelves.warm();

    await vi.waitFor(() => {
      expect(readLeadArtist).toHaveBeenCalledTimes(1);
      expect(readCover).toHaveBeenCalledTimes(1);
    });

    const [first] = await shelves.read();

    expect(first?.playlists[0]?.leadArtist).toBe("Mariah Carey");
    expect(readApple).toHaveBeenCalledTimes(1);
  });

  it("asks once when asked twice at once, and keeps nothing it found nothing for", async () => {
    const readApple = vi.fn(() => Promise.resolve([]));
    const shelves = createEditorsShelves({
      readApple,
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
    });

    await Promise.all([shelves.read(), shelves.read()]);
    expect(readApple).toHaveBeenCalledTimes(1);

    await shelves.read();
    expect(readApple).toHaveBeenCalledTimes(2);
  });

  it("starts from the rows and lead artists an earlier run kept, reading only what is new", async () => {
    const saved = {
      shelves: [APPLE],
      at: 1000,
      leads: { "apple:1": "Mariah Carey" },
    };
    const file = {
      load: vi.fn(() => Promise.resolve(saved)),
      save: vi.fn(() => Promise.resolve()),
    };
    const readApple = vi.fn(() => Promise.resolve([APPLE]));
    const readLeadArtist = vi.fn(() => Promise.resolve("Someone Else"));
    const shelves = createEditorsShelves({
      readApple,
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
      readLeadArtist,
      file,
      now: () => 2000,
    });

    const [first] = await shelves.read();

    expect(first?.playlists[0]?.leadArtist).toBe("Mariah Carey");
    expect(readApple).not.toHaveBeenCalled();
    expect(readLeadArtist).not.toHaveBeenCalled();
  });

  it("still makes the covers of playlists whose lead artists an earlier run kept", async () => {
    const readCover = vi.fn(() => Promise.resolve());
    const readLeadArtist = vi.fn(() => Promise.resolve("Someone Else"));
    const shelves = createEditorsShelves({
      readApple: () => Promise.resolve([APPLE]),
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
      readLeadArtist,
      readCover,
      file: {
        load: () =>
          Promise.resolve({ shelves: [APPLE], at: 1000, leads: { "apple:1": "Mariah Carey" } }),
        save: () => Promise.resolve(),
      },
      now: () => 2000,
    });

    await shelves.warm();

    expect(readCover).toHaveBeenCalledTimes(1);
    expect(readLeadArtist).not.toHaveBeenCalled();
  });

  it("saves the rows, and each lead artist as it is found", async () => {
    const file = {
      load: vi.fn(() => Promise.resolve(null)),
      save: vi.fn(() => Promise.resolve()),
    };
    const shelves = createEditorsShelves({
      readApple: () => Promise.resolve([APPLE]),
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
      readLeadArtist: () => Promise.resolve("Mariah Carey"),
      file,
      now: () => 5,
    });

    await shelves.read();

    await vi.waitFor(() => {
      expect(file.save).toHaveBeenLastCalledWith({
        shelves: [APPLE],
        at: 5,
        leads: { "apple:1": "Mariah Carey" },
      });
    });
  });

  it("finds a playlist it showed by its address, with its lead artist", async () => {
    const shelves = createEditorsShelves({
      readApple: () => Promise.resolve([APPLE]),
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
      file: {
        load: () =>
          Promise.resolve({ shelves: [APPLE], at: 1000, leads: { "apple:1": "Mariah Carey" } }),
        save: () => Promise.resolve(),
      },
      now: () => 2000,
    });

    expect((await shelves.find("https://a.b/1"))?.leadArtist).toBe("Mariah Carey");
    expect(await shelves.find("https://a.b/2")).toBeNull();
  });

  it("reads every playlist again when renewed, telling how far it has got and what it read", async () => {
    const readLeadArtist = vi.fn(() => Promise.resolve("Mariah Carey"));
    const readCover = vi.fn(() => Promise.resolve());
    const onRead = vi.fn();
    const onProgress = vi.fn();
    const shelves = createEditorsShelves({
      readApple: () => Promise.resolve([APPLE]),
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
      readLeadArtist,
      readCover,
      onRead,
    });

    await expect(shelves.renew({ onProgress })).resolves.toEqual({
      shelves: 1,
      playlists: 1,
      withLeads: 1,
    });
    await shelves.renew();

    expect(readLeadArtist).toHaveBeenCalledTimes(2);
    expect(readCover).toHaveBeenCalledTimes(2);
    expect(onRead).toHaveBeenCalledWith(1, 1);
    expect(onProgress).toHaveBeenLastCalledWith(1, 1);
  });

  it("keeps each lead artist while renewing, until a new one is found", async () => {
    let tellLead: (lead: string | null) => void = () => undefined;
    const readLeadArtist = vi
      .fn<() => Promise<string | null>>()
      .mockResolvedValueOnce("Mariah Carey")
      .mockReturnValueOnce(
        new Promise((resolve) => {
          tellLead = resolve;
        }),
      )
      .mockResolvedValueOnce(null);
    const shelves = createEditorsShelves({
      readApple: () => Promise.resolve([APPLE]),
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
      readLeadArtist,
    });

    await shelves.renew();

    const renewing = shelves.renew();

    await vi.waitFor(() => {
      expect(readLeadArtist).toHaveBeenCalledTimes(2);
    });
    expect((await shelves.find("https://a.b/1"))?.leadArtist).toBe("Mariah Carey");

    tellLead("Wham!");
    await renewing;

    expect((await shelves.find("https://a.b/1"))?.leadArtist).toBe("Wham!");

    await shelves.renew();

    expect((await shelves.find("https://a.b/1"))?.leadArtist).toBe("Wham!");
  });

  it("takes a lead artist worked out from songs already read for a playlist it shows", async () => {
    const save = vi.fn(() => Promise.resolve());
    const shelves = createEditorsShelves({
      readApple: () => Promise.resolve([APPLE]),
      readDeezer: () => Promise.resolve(null),
      readCountry: () => Promise.resolve("GB"),
      file: { load: () => Promise.resolve(null), save },
    });

    await shelves.read();
    await shelves.learnLead("https://a.b/1", "Mariah Carey");
    await shelves.learnLead("https://a.b/unknown", "Wham!");

    expect((await shelves.find("https://a.b/1"))?.leadArtist).toBe("Mariah Carey");
    expect(save).toHaveBeenLastCalledWith(
      expect.objectContaining({ leads: { "apple:1": "Mariah Carey" } }),
    );
  });
});
