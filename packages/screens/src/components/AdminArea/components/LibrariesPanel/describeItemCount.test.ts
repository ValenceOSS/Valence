import { describe, expect, it } from "vitest";
import { describeItemCount } from "@ValenceScreens/components/AdminArea/components/LibrariesPanel/describeItemCount";

describe("describeItemCount", () => {
  it("counts each kind of library in its own words", () => {
    expect(describeItemCount("movies", 116)).toBe("116 films");
    expect(describeItemCount("shows", 314)).toBe("314 episodes");
    expect(describeItemCount("anime", 1)).toBe("1 episode");
    expect(describeItemCount("music", 1434)).toMatch(/1.434 tracks$/u);
    expect(describeItemCount("books", 101)).toBe("101 books");
    expect(describeItemCount("audiobooks", 2)).toBe("2 audiobooks");
  });
});
