import { describe, expect, it, vi } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { createAppleTold } from "@ValenceServer/music/web/apple/createAppleTold";

describe("createAppleTold", () => {
  it("recalls an artist’s Apple id by their name, however it is written", () => {
    const told = createAppleTold();

    told.learnArtist("Olivia Dean", "1487253329");

    expect(told.artistIdOf("olivia dean")).toBe("1487253329");
    expect(told.artistIdOf("Somebody Else")).toBeNull();
  });

  it("recalls a charted album’s title and artist by its Apple id", () => {
    const told = createAppleTold();

    told.learnAlbum("1772699510", { title: "An Album", artist: "A Band" });

    expect(told.albumOf("1772699510")).toEqual({ title: "An Album", artist: "A Band" });
    expect(told.albumOf("1")).toBeNull();
  });

  it("learns nothing that is not an Apple id", () => {
    const told = createAppleTold();

    told.learnArtist("A Band", "not-an-id");
    told.learnAlbum("../x", { title: "An Album", artist: "A Band" });

    expect(told.artistIdOf("A Band")).toBeNull();
    expect(told.albumOf("../x")).toBeNull();
  });

  it("keeps the artists’ ids on disk, so a restart recalls them", async () => {
    vi.useFakeTimers();

    try {
      const held = new Map<string, JsonValue>();
      const answers = {
        read: (key: string) => Promise.resolve(held.get(key)),
        write: (key: string, value: JsonValue) => {
          held.set(key, value);

          return Promise.resolve();
        },
        sweep: () => Promise.resolve(0),
      };

      createAppleTold(answers).learnArtist("Olivia Dean", "1487253329");
      await vi.advanceTimersByTimeAsync(6000);

      const again = createAppleTold(answers);

      await vi.advanceTimersByTimeAsync(0);

      expect(again.artistIdOf("Olivia Dean")).toBe("1487253329");
    } finally {
      vi.useRealTimers();
    }
  });
});
