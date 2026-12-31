import { describe, expect, it } from "vitest";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { answersUnder } from "@ValenceServer/sources/answersUnder";

describe("answersUnder", () => {
  it("keeps answers of one kind apart from another kind given the same key", async () => {
    const held = new Map<string, JsonValue>();
    const answers = {
      read: (key: string) => Promise.resolve(held.get(key)),
      write: (key: string, value: JsonValue) => {
        held.set(key, value);

        return Promise.resolve();
      },
      sweep: () => Promise.resolve(0),
    };
    const next = answersUnder("next-episode", answers);
    const season = answersUnder("airing-season", answers);

    await next.write("100", "next");
    await season.write("100", "season");

    expect(await next.read("100", 1000)).toBe("next");
    expect(await season.read("100", 1000)).toBe("season");
    expect([...held.keys()]).toEqual(["next-episode:100", "airing-season:100"]);
  });
});
