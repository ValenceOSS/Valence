import { describe, expect, it, vi } from "vitest";
import { readAudnexusChapters } from "@ValenceServer/books/matching/readAudnexusChapters";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

const MARKET = { host: "api.audible.co.uk", language: "english" };

/**
 * A way out to the web that answers with what it is given.
 *
 * @param answer - The answer.
 * @returns The way out, and what it was asked.
 */
const webAnswering = (answer: JsonValue) => {
  const json = vi.fn((_url: string): Promise<JsonValue | null> => Promise.resolve(answer));

  return {
    web: {
      json,
      bytes: () => Promise.resolve(null),
      text: () => Promise.resolve(null),
    } satisfies MusicWeb,
    json,
  };
};

describe("readAudnexusChapters", () => {
  it("reads each chapter timed across the whole book, from the household’s own store", async () => {
    const { web, json } = webAnswering({
      isAccurate: true,
      runtimeLengthMs: 20_000,
      brandIntroDurationMs: 2000,
      chapters: [
        { title: "Opening", startOffsetMs: 0, lengthMs: 5000 },
        { title: "One", startOffsetMs: 5000, lengthMs: 15_000 },
      ],
    });

    expect(await readAudnexusChapters(web, "B000000001", MARKET)).toEqual({
      chapters: [
        { title: "Opening", startSeconds: 0, endSeconds: 5 },
        { title: "One", startSeconds: 5, endSeconds: 20 },
      ],
      runtimeSeconds: 20,
      introSeconds: 2,
      outroSeconds: 0,
    });
    expect(json.mock.calls[0]?.[0]).toContain("region=uk");
  });

  it("gives nothing where Audnexus says its chapters are not accurate", async () => {
    const { web } = webAnswering({
      isAccurate: false,
      chapters: [{ title: "One", startOffsetMs: 0, lengthMs: 1000 }],
    });

    expect(await readAudnexusChapters(web, "B000000001", MARKET)).toBeNull();
  });

  it("gives nothing where Audnexus did not answer", async () => {
    const { web } = webAnswering(null);

    expect(await readAudnexusChapters(web, "B000000001", MARKET)).toBeNull();
  });
});
