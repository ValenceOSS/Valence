import { describe, expect, it } from "vitest";
import { leavingOff } from "@ValenceClient/home/leavingOff";

const WAS = { leftOutLibraryIds: ["anime"], leftOutGenres: ["Horror"], leftOutSections: ["music"] };

describe("leavingOff", () => {
  it("leaves a library or a genre off, or puts it back, as asked", () => {
    expect(leavingOff("library", "films", true)(WAS)).toEqual({
      leftOutLibraryIds: ["anime", "films"],
    });
    expect(leavingOff("genre", "Horror", false)(WAS)).toEqual({ leftOutGenres: [] });
  });

  it("turns one the other way from how it is where not told which", () => {
    expect(leavingOff("library", "anime")(WAS)).toEqual({ leftOutLibraryIds: [] });
    expect(leavingOff("genre", "Drama")(WAS)).toEqual({ leftOutGenres: ["Horror", "Drama"] });
  });

  it("leaves a section off or puts it back, keeping only the sections it knows", () => {
    expect(leavingOff("section", "audiobooks")(WAS)).toEqual({
      leftOutSections: ["music", "audiobooks"],
    });
    expect(leavingOff("section", "music")(WAS)).toEqual({ leftOutSections: [] });
    expect(leavingOff("section", "audiobooks")({ ...WAS, leftOutSections: ["podcasts"] })).toEqual({
      leftOutSections: ["audiobooks"],
    });
  });
});
