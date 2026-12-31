import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReviewOne } from "@ValenceScreens/components/AdminArea/components/AudiobookAutoMatchDialog/components/ReviewOne/ReviewOne";
import type { Book } from "@ValenceContracts/schemas/Book";

const BOOK: Book = {
  id: "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002",
  libraryId: "2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f",
  title: "Long Way Home",
  layout: "audio",
  direction: "leftToRight",
  year: null,
  overview: null,
  genres: null,
  authors: ["Ada Writer"],
  rating: null,
  hasCover: false,
  chapterCount: 1,
  addedAt: "2026-09-18T00:00:00.000Z",
  updatedAt: "2026-09-18T00:00:00.000Z",
};

describe("ReviewOne", () => {
  it("says so where nothing came close", () => {
    render(
      <ReviewOne
        book={BOOK}
        at={1}
        of={1}
        candidates={[]}
        filesSeconds={null}
        files={[]}
        onPick={vi.fn()}
      />,
    );

    expect(
      screen.getByText("Nothing was found for this one. Search for it, or skip it for now."),
    ).toBeInTheDocument();
  });
});
