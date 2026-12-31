import { describe, expect, it, vi } from "vitest";
import { createBookIdResolver } from "@ValenceServer/books/about/createBookIdResolver";

/**
 * A resolver whose sources know one book, under each of its names.
 *
 * @returns The resolver and its sources.
 */
const resolverKnowingOne = () => {
  const sources = {
    nameOnAudible: vi.fn((asin: string) =>
      Promise.resolve(asin === "B1" ? { title: "The Long Way Home", author: "Ada Writer" } : null),
    ),
    nameOnHardcover: vi.fn((id: number) =>
      Promise.resolve(id === 7 ? { title: "The Long Way Home", author: "Ada Writer" } : null),
    ),
    searchOpenLibrary: vi.fn(() =>
      Promise.resolve([
        {
          openLibraryId: 11,
          title: "Long Way Down",
          author: "Ada Writer",
          year: null,
          coverUrl: null,
        },
        {
          openLibraryId: 42,
          title: "Long Way Home",
          author: "Ada Writer",
          year: null,
          coverUrl: null,
        },
      ]),
    ),
  };

  return { resolve: createBookIdResolver(sources), sources };
};

describe("createBookIdResolver", () => {
  it("finds a book from Audible or Hardcover in Open Library by its title and author", async () => {
    const { resolve, sources } = resolverKnowingOne();

    expect(await resolve("asin:B1")).toBe(42);
    expect(await resolve("hardcover:7")).toBe(42);
    expect(sources.searchOpenLibrary).toHaveBeenCalledWith("The Long Way Home Ada Writer");
  });

  it("takes an Open Library id as it is", async () => {
    const { resolve, sources } = resolverKnowingOne();

    expect(await resolve("42")).toBe(42);
    expect(sources.searchOpenLibrary).not.toHaveBeenCalled();
  });

  it("finds nothing for a book it cannot name, or Open Library does not have", async () => {
    const { resolve } = resolverKnowingOne();

    expect(await resolve("asin:B9")).toBeNull();
    expect(await resolve("hardcover:x")).toBeNull();
    expect(await resolve("nonsense")).toBeNull();
  });
});
