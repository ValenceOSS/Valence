import { describe, expect, it, vi } from "vitest";
import { createRetryWhileChanging } from "@ValenceServer/library/createRetryWhileChanging";

const NOW = Date.UTC(2026, 11, 5, 12);

const retryWith = (changedAgoMs: number | null) => {
  const readAgainLater = vi.fn(
    (_libraryId: string, _path: string, _seconds: number, _folder: string): Promise<null> =>
      Promise.resolve(null),
  );
  const retry = createRetryWhileChanging({
    modifiedAtMs: () => Promise.resolve(changedAgoMs === null ? null : NOW - changedAgoMs),
    libraries: () =>
      Promise.resolve([
        { id: "music", path: "/media/music/" },
        { id: "live", path: "/media/music/Live" },
      ]),
    readAgainLater,
    now: () => NOW,
  });

  return { retry, readAgainLater };
};

describe("createRetryWhileChanging", () => {
  it("reads a file that changed a moment ago again a minute later, by its folder", async () => {
    const { retry, readAgainLater } = retryWith(10_000);

    await expect(retry("/media/music/Artist/Album/03.flac")).resolves.toBe(true);
    expect(readAgainLater).toHaveBeenCalledWith(
      "music",
      "/media/music/Artist/Album/03.flac",
      60,
      "/media/music/Artist/Album",
    );
  });

  it("leaves a file alone once it has settled, or where it has gone", async () => {
    for (const ago of [5 * 60_000, null]) {
      const { retry, readAgainLater } = retryWith(ago);

      await expect(retry("/media/music/Artist/Album/03.flac")).resolves.toBe(false);
      expect(readAgainLater).not.toHaveBeenCalled();
    }
  });

  it("hands the file to the library nearest to it, and leaves alone one in none", async () => {
    const { retry, readAgainLater } = retryWith(0);

    await retry("/media/music/Live/Show/01.flac");
    await expect(retry("/elsewhere/01.flac")).resolves.toBe(false);

    expect(readAgainLater.mock.calls.map(([libraryId]) => libraryId)).toStrictEqual(["live"]);
  });
});
