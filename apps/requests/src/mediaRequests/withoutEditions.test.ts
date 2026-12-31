import { describe, expect, it } from "vitest";
import { withoutEditions } from "@ValenceRequests/mediaRequests/withoutEditions";

describe("withoutEditions", () => {
  it("takes off every edition bracketed on the end", () => {
    expect(withoutEditions("The Wall (2011 Remaster) [Deluxe]")).toBe("The Wall");
  });

  it("takes off a remaster named after a dash, as a track title often has it", () => {
    expect(withoutEditions("Comfortably Numb - Remastered 2011")).toBe("Comfortably Numb");
  });

  it("keeps a dash that is part of the title", () => {
    expect(withoutEditions("Rock - Paper - Scissors")).toBe("Rock - Paper - Scissors");
  });

  it("keeps a title that is nothing but brackets", () => {
    expect(withoutEditions("(Untitled)")).toBe("(Untitled)");
  });
});
