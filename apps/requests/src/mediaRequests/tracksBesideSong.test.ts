import { describe, expect, it } from "vitest";
import { tracksBesideSong } from "@ValenceRequests/mediaRequests/tracksBesideSong";

const WALL = [
  "Pink Floyd - The Wall/CD1/01 - In the Flesh.flac",
  "Pink Floyd - The Wall/CD2/06 - Comfortably Numb.flac",
  "Pink Floyd - The Wall/CD2/07 - The Show Must Go On.flac",
];

describe("tracksBesideSong", () => {
  it("leaves out every track but the song its name gives", () => {
    expect(tracksBesideSong(WALL, { title: "Comfortably Numb", place: 19 })).toEqual([
      "Pink Floyd - The Wall/CD1/01 - In the Flesh.flac",
      "Pink Floyd - The Wall/CD2/07 - The Show Must Go On.flac",
    ]);
  });

  it("goes by the song’s place where no name gives its title", () => {
    expect(
      tracksBesideSong(["Track 01.flac", "01.flac", "02.flac"], { title: "Jóga", place: 2 }),
    ).toEqual(["Track 01.flac", "01.flac"]);
  });

  it("leaves nothing out where the names don’t say which is the song", () => {
    expect(tracksBesideSong(["a.flac", "b.flac"], { title: "Jóga", place: 2 })).toEqual([]);
    expect(tracksBesideSong(["CD1/02.flac", "CD2/02.flac"], { title: "Jóga", place: 2 })).toEqual(
      [],
    );
  });
});
