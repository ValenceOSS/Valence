import { beforeAll, describe, expect, it } from "vitest";
import { PLAYGROUND } from "@ValenceDatabase/mysql/PLAYGROUND";
import { aPlayground } from "@ValenceDatabase/mysql/aPlayground";
import { jsonAsText } from "@ValenceDatabase/mysql/jsonAsText";
import type { AnyDatabase } from "@ValenceDatabase/mysql/AnyDatabase";

let db: AnyDatabase;

beforeAll(async () => {
  db = await aPlayground();
  await db.insert(PLAYGROUND).values({ id: "a", name: "Text", tags: ["one"] });
}, 30_000);

describe("jsonAsText", () => {
  it("reads a JSON column as its text", async () => {
    const [row] = await db.select({ text: jsonAsText(PLAYGROUND.tags) }).from(PLAYGROUND);

    expect(JSON.parse(row?.text ?? "null")).toEqual(["one"]);
  });
});
