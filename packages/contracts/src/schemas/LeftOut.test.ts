import { describe, expect, it } from "vitest";
import { LeaveOutRequestSchema, MOST_NOTE_CHARACTERS } from "@ValenceContracts/schemas/LeftOut";

describe("LeftOut", () => {
  it("asks for a path, and takes a note only where one was written", () => {
    expect(LeaveOutRequestSchema.parse({ path: " /media/films/Extras " })).toEqual({
      path: "/media/films/Extras",
      note: null,
    });
    expect(LeaveOutRequestSchema.safeParse({ path: "  " }).success).toBe(false);
  });

  it("keeps a note short enough to read in a list", () => {
    expect(
      LeaveOutRequestSchema.safeParse({ path: "/a", note: "a".repeat(MOST_NOTE_CHARACTERS + 1) })
        .success,
    ).toBe(false);
  });
});
