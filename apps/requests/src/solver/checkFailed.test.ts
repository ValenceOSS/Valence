import { describe, expect, it } from "vitest";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { checkFailed } from "@ValenceRequests/solver/checkFailed";

describe("checkFailed", () => {
  it("carries a pause, so its indexer rests from the first", () => {
    expect(checkFailed(verbatimMessage("Timed out"))).toMatchObject({
      message: "Timed out",
      problemCode: "CloudflareCheckFailed",
      pause: { ms: 60_000, isExact: false },
    });
  });
});
