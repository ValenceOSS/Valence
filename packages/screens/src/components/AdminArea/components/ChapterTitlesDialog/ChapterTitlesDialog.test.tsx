import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import type { ChapterTitles } from "@ValenceContracts/schemas/ChapterTitles";
import { ChapterTitlesDialog } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesDialog/ChapterTitlesDialog";

const fetchChapterTitles = vi.hoisted(() => vi.fn());
const saveChapterTitles = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/admin/fetchChapterTitles", () => ({ fetchChapterTitles }));
vi.mock("@ValenceClient/books/fetchBooks", () => ({
  fetchBook: vi.fn(() => Promise.resolve(null)),
}));
vi.mock("@ValenceClient/admin/saveChapterTitles", () => ({ saveChapterTitles }));

const TITLES: ChapterTitles = {
  chapters: [
    { title: "Dawn", startSeconds: 0, endSeconds: 60 },
    { title: null, startSeconds: 60, endSeconds: 120 },
  ],
  use: "automatic",
  isEdited: false,
  lastsSeconds: 120,
  foundBy: "contents",
};

const DAWN = { title: "Dawn", startSeconds: 0 };

const OF = { kind: "books" as const, id: "book" };

const draw = () => {
  const onClose = vi.fn();

  render(<ChapterTitlesDialog of={OF} name="Harbour Lights" onClose={onClose} />, {
    wrapper: CacheScope,
  });

  return onClose;
};

beforeEach(() => {
  fetchChapterTitles.mockReset().mockResolvedValue(TITLES);
  saveChapterTitles.mockReset().mockResolvedValue(TITLES);
});

describe("ChapterTitlesDialog", () => {
  it("saves what was typed with the rest as they are, and closes", async () => {
    const onClose = draw();

    await userEvent.type(await screen.findByLabelText("Title of chapter 2"), "Dusk");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(onClose).toHaveBeenCalled();
    });
    expect(saveChapterTitles).toHaveBeenCalledWith(OF, {
      use: "automatic",
      chapters: [DAWN, { title: "Dusk", startSeconds: 60 }],
    });
  });

  it("says how titles were found, and changes which are used at once", async () => {
    draw();

    expect(
      await screen.findByText("Valence found titles in the contents of the ebook."),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByText("From the files"));

    await waitFor(() => {
      expect(saveChapterTitles).toHaveBeenCalledWith(OF, { use: "files", chapters: null });
    });
  });

  it("offers to give up typed titles", async () => {
    fetchChapterTitles.mockResolvedValue({ ...TITLES, use: "found", isEdited: true });
    draw();

    await userEvent.click(await screen.findByRole("button", { name: "Remove the edits" }));

    await waitFor(() => {
      expect(saveChapterTitles).toHaveBeenCalledWith(OF, { use: "found", chapters: null });
    });
  });

  it("adds a chapter after another once it has a time that fits", async () => {
    draw();

    await userEvent.click(await screen.findByRole("button", { name: "Actions for Chapter 1" }));
    await userEvent.click(
      await screen.findByRole("menuitem", { name: "Add a chapter after this one" }),
    );
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();

    await userEvent.type(screen.getByLabelText("Start of chapter 2"), "0:30.5");
    await userEvent.type(screen.getByLabelText("Title of chapter 2"), "Noon");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(saveChapterTitles).toHaveBeenCalledWith(OF, {
        use: "automatic",
        chapters: [DAWN, { title: "Noon", startSeconds: 30.5 }, { title: "", startSeconds: 60 }],
      });
    });
  });

  it("removes the first chapter, starting the next where the book does", async () => {
    draw();

    await userEvent.click(await screen.findByRole("button", { name: "Actions for Chapter 1" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(saveChapterTitles).toHaveBeenCalledWith(OF, {
        use: "automatic",
        chapters: [{ title: "", startSeconds: 0 }],
      });
    });
  });

  it("moves every chapter but the first", async () => {
    draw();

    await userEvent.type(await screen.findByLabelText("Move every chapter by"), "-4");
    await userEvent.click(screen.getByRole("button", { name: "Move" }));

    expect(screen.getByLabelText("Start of chapter 1")).toHaveValue("0:00");
    expect(screen.getByLabelText("Start of chapter 2")).toHaveValue("0:56");
  });

  it("stays open with what was typed where saving fails", async () => {
    saveChapterTitles.mockRejectedValue(new Error("They changed."));

    const onClose = draw();

    await userEvent.type(await screen.findByLabelText("Title of chapter 2"), "Dusk");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
    });
    expect(screen.getByLabelText("Title of chapter 2")).toHaveValue("Dusk");
    expect(onClose).not.toHaveBeenCalled();
  });
});
