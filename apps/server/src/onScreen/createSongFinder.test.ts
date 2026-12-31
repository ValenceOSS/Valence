import { describe, expect, it, vi } from "vitest";
import { createSongFinder } from "@ValenceServer/onScreen/createSongFinder";

const TITLE = {
  path: "/shows/one.mkv",
  foundIn: "1",
  title: "Harbour",
  cast: [],
  hasFaces: false,
  hasSongs: false,
};

const aSong = (id: string, previewUrl: string | null = `https://p.dzcdn.net/${id}`) => ({
  id,
  title: `Song ${id}`,
  artist: "The Tide",
  album: "Harbour (Soundtrack)",
  previewUrl,
});

const aFinder = (songs = [aSong("1"), aSong("2"), aSong("3", null)]) => {
  const options = {
    transcoder: {
      findSongs: vi.fn(() =>
        Promise.resolve([{ songId: "2", startSeconds: 10, endSeconds: 40, landmarks: 90 }]),
      ),
    },
    soundtrackOf: vi.fn(() => Promise.resolve(songs)),
    fileOf: vi.fn(() =>
      Promise.resolve(songs.map((song) => (song.id === "1" ? "/m/1.flac" : null))),
    ),
    readPreview: vi.fn(() => Promise.resolve(new Uint8Array([1, 2, 3]))),
    audioStreamIndexOf: () => Promise.resolve(2),
  };

  return { ...options, find: createSongFinder(options) };
};

describe("createSongFinder", () => {
  it("listens for a file where the library has the song and a preview where it does not", async () => {
    const { find, transcoder } = aFinder();

    await expect(find("one", TITLE, "job")).resolves.toEqual([
      {
        title: "Song 2",
        artist: "The Tide",
        album: "Harbour (Soundtrack)",
        startSeconds: 10,
        endSeconds: 40,
      },
    ]);
    expect(transcoder.findSongs).toHaveBeenCalledWith({
      inputPath: "/shows/one.mkv",
      audioStreamIndex: 2,
      songs: [
        { id: "1", path: "/m/1.flac" },
        { id: "2", clip: "AQID" },
      ],
      correlationId: "job",
    });
  });

  it("reads the soundtrack of a show once for its episodes", async () => {
    const { find, soundtrackOf } = aFinder();

    await find("one", TITLE, "job");
    await find("two", TITLE, "job");

    expect(soundtrackOf).toHaveBeenCalledTimes(1);
  });

  it("listens to nothing where there is no soundtrack", async () => {
    const { find, transcoder } = aFinder([]);

    await expect(find("one", TITLE, "job")).resolves.toEqual([]);
    expect(transcoder.findSongs).not.toHaveBeenCalled();
  });

  it("listens another time where most of the songs could not be had", async () => {
    const { find, readPreview, transcoder, soundtrackOf } = aFinder([
      aSong("4"),
      aSong("5"),
      aSong("6"),
    ]);
    readPreview.mockRejectedValueOnce(new Error("offline")).mockRejectedValueOnce(new Error("no"));

    await expect(find("one", TITLE, "job")).resolves.toBeNull();
    expect(transcoder.findSongs).not.toHaveBeenCalled();
    await expect(find("one", TITLE, "job")).resolves.toHaveLength(0);
    expect(soundtrackOf).toHaveBeenCalledTimes(2);
  });

  it("asks again after the soundtrack could not be read", async () => {
    const { find, soundtrackOf } = aFinder();
    soundtrackOf.mockRejectedValueOnce(new Error("offline"));

    await expect(find("one", TITLE, "job")).rejects.toThrow("offline");
    await expect(find("one", TITLE, "job")).resolves.toHaveLength(1);
  });
});
