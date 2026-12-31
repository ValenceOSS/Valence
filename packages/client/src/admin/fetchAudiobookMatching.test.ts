import { afterEach, describe, expect, it, vi } from "vitest";
import {
  applyAudiobookMatch,
  autoMatchAudiobook,
  previewAudiobookMatch,
  searchAudiobookMatches,
} from "@ValenceClient/admin/fetchAudiobookMatching";

const BOOK = "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002";

/**
 * Answers every request with what it is given, and keeps what it was asked.
 *
 * @param body - The answer.
 * @param status - Its status.
 * @returns What was asked.
 */
const answering = (body: object, status = 200) => {
  const fetcher = vi.fn((_url: string | URL | Request, _init?: RequestInit) =>
    Promise.resolve(Response.json(body, { status })),
  );

  vi.stubGlobal("fetch", fetcher);

  return fetcher.mock.calls;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchAudiobookMatching", () => {
  it("searches by what was typed, leaving out what was left empty", async () => {
    const asked = answering({ matches: [], filesSeconds: 60, sources: ["audible"] });
    const found = await searchAudiobookMatches(BOOK, { keywords: "Long Way", source: "audible" });

    expect(found).toEqual({
      kind: "answered",
      value: { matches: [], filesSeconds: 60, files: [], sources: ["audible"] },
    });
    expect(asked[0]?.[0]).toBe(
      `/api/admin/books/${BOOK}/audiobook-matches?keywords=Long+Way&source=audible`,
    );

    await searchAudiobookMatches(BOOK, { keywords: "  " });

    expect(asked[1]?.[0]).toBe(`/api/admin/books/${BOOK}/audiobook-matches`);
  });

  it("asks for the comparison with a recording by its catalogue and id", async () => {
    const asked = answering({}, 404);

    expect((await previewAudiobookMatch(BOOK, "hardcover", "70")).kind).toBe("refused");
    expect(asked[0]?.[0]).toBe(`/api/admin/books/${BOOK}/audiobook-matches/hardcover/70`);
  });

  it("sends the fields chosen, and says nothing where it was matched", async () => {
    const asked = answering({ corrected: true });

    expect(
      await applyAudiobookMatch(BOOK, {
        source: "audible",
        id: "B000000001",
        fields: ["title"],
      }),
    ).toBeNull();
    expect(asked[0]?.[1]?.method).toBe("POST");
  });

  it("reads how an automatic match went, with nothing to review from a server that sends none", async () => {
    answering({ outcome: "none", match: null, score: null });

    expect(await autoMatchAudiobook(BOOK)).toEqual({
      kind: "answered",
      value: {
        outcome: "none",
        match: null,
        score: null,
        candidates: [],
        filesSeconds: null,
        files: [],
      },
    });
  });
});
