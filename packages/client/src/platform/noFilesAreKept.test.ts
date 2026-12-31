import { describe, expect, it } from "vitest";
import { noFilesAreKept } from "./noFilesAreKept";

describe("noFilesAreKept", () => {
  it("holds nothing", async () => {
    await expect(noFilesAreKept().all()).resolves.toEqual([]);
  });
});
