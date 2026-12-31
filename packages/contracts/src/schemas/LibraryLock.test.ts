import { describe, expect, it } from "vitest";
import { LibraryLockRequestSchema } from "@ValenceContracts/schemas/LibraryLock";

describe("LibraryLockRequestSchema", () => {
  it("reads a lock, relocking after an hour unless told otherwise", () => {
    expect(LibraryLockRequestSchema.parse({ secret: "2468" })).toEqual({
      secret: "2468",
      relockMinutes: 60,
    });
  });

  it("refuses a secret too short to keep anybody out", () => {
    expect(LibraryLockRequestSchema.safeParse({ secret: "12" }).success).toBe(false);
  });
});
