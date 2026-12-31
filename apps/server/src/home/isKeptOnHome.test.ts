import { describe, expect, it } from "vitest";
import { isKeptOnHome } from "@ValenceServer/home/isKeptOnHome";

const ANIME = "7c1d1a52-3c6e-4f0b-9d55-1b2f4a7e9c01";
const FILMS = "2a9e4b61-0d3f-4c7a-8e15-6f0b9c2d4e88";

const LEFT_OUT = { leftOutLibraryIds: [ANIME], leftOutGenres: ["Animation"], leftOutSections: [] };

describe("isKeptOnHome", () => {
  it("keeps everything for a profile that keeps nothing off its home page", () => {
    expect(isKeptOnHome({ libraryId: ANIME, genres: ["Animation"] }, undefined)).toBe(true);
  });

  it("leaves out a title from a library left off", () => {
    expect(isKeptOnHome({ libraryId: ANIME, genres: ["Drama"] }, LEFT_OUT)).toBe(false);
  });

  it("leaves out a title with a genre left off, whatever else it is", () => {
    expect(isKeptOnHome({ libraryId: FILMS, genres: ["Family", "Animation"] }, LEFT_OUT)).toBe(
      false,
    );
  });

  it("keeps a title from elsewhere with no genre left off, or with no genres at all", () => {
    expect(isKeptOnHome({ libraryId: FILMS, genres: ["Drama"] }, LEFT_OUT)).toBe(true);
    expect(isKeptOnHome({ libraryId: FILMS, genres: null }, LEFT_OUT)).toBe(true);
  });
});
