import { describe, expect, it } from "vitest";
import { appleGenreOf } from "@ValenceServer/requests/apple/appleGenreOf";

describe("appleGenreOf", () => {
  it("finds Apple’s genre for the genre a music file names", () => {
    expect(appleGenreOf("Hip-Hop")).toBe(18);
    expect(appleGenreOf("UK Drill")).toBe(18);
    expect(appleGenreOf("Neo Soul")).toBe(15);
    expect(appleGenreOf("Death Metal")).toBe(1153);
    expect(appleGenreOf("Indie Rock")).toBe(20);
    expect(appleGenreOf("Classic Rock")).toBe(21);
    expect(appleGenreOf("Synthpop")).toBe(7);
    expect(appleGenreOf("Pop")).toBe(14);
  });

  it("finds none for a genre it does not know", () => {
    expect(appleGenreOf("Spoken Word")).toBeNull();
  });
});
