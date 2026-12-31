import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { BookRow } from "@ValenceScreens/components/BookRow/BookRow";
import type { Book } from "@ValenceContracts/schemas/Book";

const A_BOOK: Book = {
  id: "b1",
  libraryId: "l",
  title: "Emma",
  layout: "reflow",
  direction: "leftToRight",
  year: 1815,
  overview: null,
  genres: null,
  authors: ["Jane Austen"],
  rating: null,
  hasCover: true,
  chapterCount: 1,
  addedAt: "2026-09-18T00:00:00.000Z",
  updatedAt: "2026-09-18T00:00:00.000Z",
};

describe("BookRow", () => {
  it("keeps a series’ books apart where it is given nowhere to open a series", () => {
    const series = { name: "Emma and More", position: 1 };

    renderInAnAddress(
      <BookRow
        title="Continue reading"
        books={[
          { ...A_BOOK, series },
          { ...A_BOOK, id: "b2", title: "Persuasion", series },
        ]}
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByText("Emma")).toBeInTheDocument();
    expect(screen.getByText("Persuasion")).toBeInTheDocument();
    expect(screen.queryByText("Emma and More")).not.toBeInTheDocument();
  });

  it("opens a series from its card, which wears how many books it holds", async () => {
    const onOpenSeries = vi.fn();
    const series = { name: "Emma and More", position: 1 };

    renderInAnAddress(
      <BookRow
        title="Books"
        books={[
          { ...A_BOOK, series },
          { ...A_BOOK, id: "b2", title: "Persuasion", series: { ...series, position: 2 } },
        ]}
        onOpen={vi.fn()}
        onOpenSeries={onOpenSeries}
      />,
    );

    await userEvent.click(screen.getByText("Emma and More"));

    expect(screen.getByText("2 books · Jane Austen")).toBeInTheDocument();
    expect(onOpenSeries).toHaveBeenCalledWith(expect.objectContaining({ name: "Emma and More" }));
  });

  it("says how far through a book somebody is, in place of who wrote it", () => {
    renderInAnAddress(
      <BookRow
        title="Continue reading"
        books={[A_BOOK]}
        progress={new Map([["b1", { fraction: 0.4, detail: "40% read" }]])}
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByText("40% read")).toBeInTheDocument();
    expect(screen.queryByText("Jane Austen")).not.toBeInTheDocument();
  });

  it("says how many chapters a comic has", () => {
    renderInAnAddress(
      <BookRow
        title="Books"
        books={[{ ...A_BOOK, layout: "fixed", authors: null, chapterCount: 1 }]}
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByText("1 chapter")).toBeInTheDocument();
  });

  it("says a book that is only heard is an audiobook, where nobody named its author", () => {
    renderInAnAddress(
      <BookRow
        title="Books"
        books={[{ ...A_BOOK, layout: "audio", authors: null }]}
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByText("Audiobook")).toBeInTheDocument();
  });
});
