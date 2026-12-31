import { describe, expect, it } from "vitest";
import { RequestProgressSchema } from "@ValenceContracts/schemas/CatalogueTitle";

describe("RequestProgressSchema", () => {
  it("keeps progress between nothing and all of it", () => {
    expect(() =>
      RequestProgressSchema.parse({
        downloadId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
        state: "downloading",
        progress: 1.5,
        sizeBytes: null,
        doneBytes: null,
        downloadBytesPerSecond: null,
        secondsLeft: null,
      }),
    ).toThrow();
  });
});
