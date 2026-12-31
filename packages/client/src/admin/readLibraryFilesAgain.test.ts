import { afterEach, describe, expect, it, vi } from "vitest";
import { readLibraryFilesAgain } from "@ValenceClient/admin/readLibraryFilesAgain";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readLibraryFilesAgain", () => {
  it("asks for the files to be read again, and says which job is reading them", async () => {
    const fetched = vi.fn((_address: string, _init?: RequestInit) =>
      Promise.resolve(new Response(JSON.stringify({ jobId: "job" }), { status: 202 })),
    );

    vi.stubGlobal("fetch", fetched);

    await expect(readLibraryFilesAgain("music", ["/music/A/01.flac"])).resolves.toStrictEqual({
      kind: "answered",
      value: { jobId: "job" },
    });
    expect(fetched.mock.calls[0]?.[0]).toBe("/api/libraries/music/read-again");
    expect(fetched.mock.calls[0]?.[1]).toMatchObject({
      method: "POST",
      body: JSON.stringify({ paths: ["/music/A/01.flac"] }),
    });
  });
});
