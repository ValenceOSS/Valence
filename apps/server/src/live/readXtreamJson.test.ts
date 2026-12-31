import { describe, expect, it } from "vitest";
import { z } from "zod";
import { readXtreamJson } from "@ValenceServer/live/readXtreamJson";

const Schema = z.object({ ok: z.boolean() });

const answering =
  (body: string, status = 200) =>
  () =>
    Promise.resolve(new Response(body, { status }));

describe("readXtreamJson", () => {
  it("reads an answer that has the shape it must", async () => {
    await expect(
      readXtreamJson("http://x/a", 1000, Schema, answering('{"ok":true}')),
    ).resolves.toStrictEqual({ ok: true });
  });

  it("answers nothing for something that is not JSON, not that shape, refused or too large", async () => {
    await expect(
      readXtreamJson("http://x/a", 1000, Schema, answering("<html>")),
    ).resolves.toBeNull();
    await expect(
      readXtreamJson("http://x/a", 1000, Schema, answering('{"ok":1}')),
    ).resolves.toBeNull();
    await expect(
      readXtreamJson("http://x/a", 1000, Schema, answering('{"ok":true}', 403)),
    ).resolves.toBeNull();
    await expect(
      readXtreamJson("http://x/a", 4, Schema, answering('{"ok":true}')),
    ).resolves.toBeNull();
  });
});
