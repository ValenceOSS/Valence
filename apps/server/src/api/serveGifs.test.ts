import { OpenAPIHono } from "@hono/zod-openapi";
import { describe, expect, it, vi } from "vitest";
import { createMemorySettingsStore } from "@ValenceServer/settings/createMemorySettingsStore";
import { ServerSettingsSchema } from "@ValenceServer/settings/ServerSettings";
import { GifPageSchema } from "@ValenceContracts/schemas/Gif";
import { serveGifs } from "@ValenceServer/api/serveGifs";

const SIZE = {
  gif: { url: "https://static.klipy.com/a.gif", width: 640, height: 480 },
  webp: { url: "https://static.klipy.com/a.webp" },
  jpg: { url: "https://static.klipy.com/a.jpg" },
};

/**
 * A server with or without a KLIPY key, whose KLIPY answers with one GIF and one category.
 *
 * @param klipyKey - The key an administrator gave.
 * @param signedIn - Whether a profile is asking.
 * @returns The application and what KLIPY was asked.
 */
const aServer = (klipyKey: string, signedIn = true) => {
  const app = new OpenAPIHono();
  const fetchImpl = vi.fn((url: string) =>
    Promise.resolve(
      Response.json(
        url.includes("/categories")
          ? {
              data: {
                categories: [
                  { category: "hi", query: "hi", preview_url: "https://static.klipy.com/h.gif" },
                ],
              },
            }
          : {
              data: {
                data: [{ slug: "wave", title: "Wave", file: { sm: SIZE, md: SIZE } }],
                has_next: false,
              },
            },
      ),
    ),
  );

  serveGifs(
    app,
    {
      settings: createMemorySettingsStore(
        ServerSettingsSchema.parse({
          trustedOrigins: [],
          cookieSecure: false,
          setupCompletedAt: null,
          klipyKey,
        }),
      ),
      readProfileId: () => Promise.resolve(signedIn ? "p1" : null),
    },
    fetchImpl,
  );

  return { app, fetchImpl };
};

describe("serveGifs", () => {
  it("says GIFs are off without asking KLIPY while no key was given", async () => {
    const { app, fetchImpl } = aServer("");
    const answer = await app.request("/api/gifs/categories");

    expect(await answer.json()).toEqual({ isOn: false, categories: [] });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("offers KLIPY’s categories once a key was given", async () => {
    const answer = await aServer("key").app.request("/api/gifs/categories");

    expect(await answer.json()).toEqual({
      isOn: true,
      categories: [{ name: "hi", query: "hi", preview: "https://static.klipy.com/h.gif" }],
    });
  });

  it("searches for the profile asking, keeping the key on the server", async () => {
    const answer = await aServer("key").app.request("/api/gifs?q=wave&page=1");
    const body = GifPageSchema.parse(await answer.json());

    expect(answer.status).toBe(200);
    expect(body.gifs).toHaveLength(1);
    expect(JSON.stringify(body)).not.toContain("key/");
  });

  it("refuses a search while GIFs are off, and anybody not signed in", async () => {
    expect((await aServer("").app.request("/api/gifs?q=wave")).status).toBe(503);
    expect((await aServer("key", false).app.request("/api/gifs")).status).toBe(401);
    expect((await aServer("key", false).app.request("/api/gifs/categories")).status).toBe(401);
  });
});
