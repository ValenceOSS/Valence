import { describe, expect, it, vi } from "vitest";
import { createAudiobookCatalogue } from "@ValenceServer/books/matching/createAudiobookCatalogue";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { MusicWeb } from "@ValenceServer/music/web/createMusicWeb";

/**
 * The catalogues over a web that answers nothing and a server in a given place with a given key.
 *
 * @param hardcoverKey - The Hardcover key, or none.
 * @returns The catalogues and what they asked.
 */
const catalogueWith = (hardcoverKey: string) => {
  const json = vi.fn((_url: string): Promise<JsonValue | null> => Promise.resolve(null));
  const web: MusicWeb = {
    json,
    bytes: () => Promise.resolve(null),
    text: () => Promise.resolve(null),
  };
  const fetcher = vi.fn(() => Promise.resolve(Response.json({})));

  return {
    catalogue: createAudiobookCatalogue(web, fetcher, () =>
      Promise.resolve({ region: "DE", hardcoverKey }),
    ),
    json,
    fetcher,
  };
};

describe("createAudiobookCatalogue", () => {
  it("offers Hardcover only where the household has given its key", async () => {
    expect(await catalogueWith("").catalogue.sources()).toEqual(["audible"]);
    expect(await catalogueWith("key").catalogue.sources()).toEqual(["audible", "hardcover"]);
  });

  it("asks the Audible store of the server’s own country", async () => {
    const { catalogue, json } = catalogueWith("");

    await catalogue.search("audible", { title: "x" });

    expect(json.mock.calls[0]?.[0]).toContain("api.audible.de");
  });

  it("searches Audible again by any words where its title search finds nothing", async () => {
    const { catalogue, json } = catalogueWith("");

    await catalogue.search("audible", { title: "Complete Stories", author: "Ada Writer" });

    expect(json).toHaveBeenCalledTimes(2);
    expect(new URL(json.mock.calls[1]?.[0] ?? "").searchParams.get("keywords")).toBe(
      "Complete Stories Ada Writer",
    );
  });

  it("searches Hardcover by the words typed", async () => {
    const { catalogue, fetcher } = catalogueWith("key");

    await catalogue.search("hardcover", { keywords: "Long Way Sam Reader" });

    expect(JSON.stringify(fetcher.mock.calls[0])).toContain("Long Way Sam Reader");
  });

  it("searches Hardcover by the title alone", async () => {
    const { catalogue, fetcher } = catalogueWith("key");

    await catalogue.search("hardcover", { title: "Long Way Home", author: "Ada Writer" });

    expect(JSON.stringify(fetcher.mock.calls[0])).toContain("Long Way Home");
    expect(JSON.stringify(fetcher.mock.calls[0])).not.toContain("Ada Writer");
  });

  it("asks Hardcover nothing without a key", async () => {
    const { catalogue, fetcher } = catalogueWith("");

    expect(await catalogue.search("hardcover", { title: "x" })).toEqual([]);
    expect(await catalogue.find("hardcover", "1")).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();
  });
});
