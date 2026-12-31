import { afterEach, describe, expect, it, vi } from "vitest";
import { readLookedUpPicture } from "@ValenceClient/music/readLookedUpPicture";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readLookedUpPicture", () => {
  it("asks to be answered at once, and says whether the picture is ready, coming or missing", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 202 })));

    vi.stubGlobal("fetch", fetchMock);

    await expect(readLookedUpPicture("/a")).resolves.toBe("looking");
    expect(fetchMock).toHaveBeenCalledWith(
      "/a",
      expect.objectContaining({ method: "GET", headers: { prefer: "respond-async" } }),
    );

    fetchMock.mockResolvedValueOnce(new Response(new Uint8Array([1]), { status: 200 }));

    await expect(readLookedUpPicture("/a")).resolves.toBe("ready");

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }));

    await expect(readLookedUpPicture("/a")).resolves.toBe("missing");
  });

  it("asks again after a fault or a refusal rather than taking the picture as missing", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 502 })));

    vi.stubGlobal("fetch", fetchMock);

    await expect(readLookedUpPicture("/a")).resolves.toBe("looking");

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));

    await expect(readLookedUpPicture("/a")).resolves.toBe("looking");
  });

  it("lets an app that loads pictures itself try its own copy where the server cannot be reached", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new Error("offline"))),
    );

    await expect(readLookedUpPicture("/a", { isPictureWanted: false })).resolves.toBe("ready");
    await expect(readLookedUpPicture("/a")).resolves.toBe("looking");
  });

  it("signs the asking where told, and asks only whether a picture is ready, carrying none back, for an app that loads it", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));

    vi.stubGlobal("fetch", fetchMock);

    await expect(
      readLookedUpPicture("https://valence.test/a", {
        headers: { authorization: "Bearer t" },
        isPictureWanted: false,
      }),
    ).resolves.toBe("ready");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://valence.test/a",
      expect.objectContaining({
        method: "HEAD",
        headers: { authorization: "Bearer t", prefer: "respond-async, return=minimal" },
      }),
    );
  });
});
