import { describe, expect, it } from "vitest";
import { aPlayground } from "@ValenceDatabase/mysql/aPlayground";
import { checkServerVersion } from "@ValenceDatabase/mysql/checkServerVersion";

describe("checkServerVersion", () => {
  it("lets Valence start on the engine the tests run against", async () => {
    await expect(checkServerVersion(await aPlayground())).resolves.toBeUndefined();
  });
});
