import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderInAShell } from "@ValenceScreens/testing/renderInAShell";
import { BooksPage } from "@ValenceScreens/components/BooksPage/BooksPage";
import type { BookShelfProps } from "@ValenceScreens/components/BookShelf/BookShelf.types";
import { letItSettle } from "@ValenceScreens/testing/letItSettle";

const drawn = vi.hoisted((): { props: BookShelfProps | null } => ({ props: null }));

const mayAdminister = vi.hoisted(() => vi.fn<() => boolean>());

vi.mock("@ValenceClient/session/useWhatIMayDo", () => ({
  useWhatIMayDo: () => ({ may: () => false, mayAdminister: mayAdminister() }),
}));

beforeEach(() => {
  mayAdminister.mockReset().mockReturnValue(false);
});

vi.mock("@ValenceScreens/components/BookShelf/BookShelf", () => ({
  BookShelf: (props: BookShelfProps) => {
    drawn.props = props;

    return props.onAddLibrary === undefined ? (
      <p>shelf</p>
    ) : (
      <button type="button" onClick={props.onAddLibrary}>
        Add a library
      </button>
    );
  },
}));

vi.mock("@ValenceScreens/components/ContinueReading/ContinueReading", () => ({
  ContinueReading: () => <p>reading</p>,
}));

vi.mock("@ValenceScreens/components/ContinueListening/ContinueListening", () => ({
  ContinueListening: () => <p>listening</p>,
}));

describe("BooksPage", () => {
  it("leads with what somebody is partway through reading, then the shelf, leaving hearing to the audio section", async () => {
    renderInAShell(<BooksPage />);
    await letItSettle();

    const order = [...document.querySelectorAll("p")].map((each) => each.textContent);

    expect(order).toEqual(["reading", "shelf"]);
  });

  it("offers an administrator somewhere to add a library of books", async () => {
    mayAdminister.mockReturnValue(true);

    renderInAShell(<BooksPage />);

    await userEvent.click(screen.getByRole("button", { name: "Add a library" }));

    expect(drawn.props?.onAddLibrary).toBeDefined();
  });

  it("offers that to nobody who could not act on it", async () => {
    renderInAShell(<BooksPage />);
    await letItSettle();

    expect(drawn.props?.onAddLibrary).toBeUndefined();
  });
});
