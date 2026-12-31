import { describe, expect, it, vi } from "vitest";
import { readHardcoverName } from "@ValenceServer/books/about/readHardcoverName";

describe("readHardcoverName", () => {
  it("names a book by its title and the author who wrote it, not its narrator", async () => {
    const fetcher = vi.fn(() =>
      Promise.resolve(
        Response.json({
          data: {
            books: [
              {
                title: "The Long Way Home",
                contributions: [
                  { contribution: "Narrator", author: { name: "Sam Reader" } },
                  { contribution: "Author", author: { name: "Ada Writer" } },
                ],
              },
            ],
          },
        }),
      ),
    );

    expect(await readHardcoverName(fetcher, "key", 7)).toEqual({
      title: "The Long Way Home",
      author: "Ada Writer",
    });
  });

  it("names nothing Hardcover does not have", async () => {
    const fetcher = vi.fn(() => Promise.resolve(Response.json({ data: { books: [] } })));

    expect(await readHardcoverName(fetcher, "key", 7)).toBeNull();
  });
});
