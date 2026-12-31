import { describe, expect, it } from "vitest";
import { SaveBookStandingSchema } from "@ValenceContracts/schemas/BookStanding";

describe("BookStanding", () => {
  it("reads a book put aside for later, with why and how far in", () => {
    expect(
      SaveBookStandingSchema.parse({
        status: "paused",
        note: "  narrator wasn’t for me ",
        droppedAt: 0.4,
      }),
    ).toEqual({ status: "paused", note: "narrator wasn’t for me", droppedAt: 0.4 });
  });

  it("reads a book finished, with nothing more to say", () => {
    expect(SaveBookStandingSchema.parse({ status: "finished" })).toEqual({
      status: "finished",
      note: null,
      droppedAt: null,
    });
  });
});
