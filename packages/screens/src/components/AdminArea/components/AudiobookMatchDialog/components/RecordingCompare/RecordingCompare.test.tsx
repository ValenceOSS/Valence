import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { RecordingCompare } from "./RecordingCompare";
import type { AudiobookMatchPreview } from "@ValenceContracts/schemas/AudiobookMatch";

const PREVIEW: AudiobookMatchPreview = {
  match: {
    source: "audible",
    id: "B000000001",
    asin: "B000000001",
    title: "The Long Way Home",
    subtitle: null,
    authors: ["Ada Writer"],
    narrators: ["Sam Reader"],
    series: null,
    year: 2020,
    runtimeSeconds: 36_000,
    language: null,
    publisher: null,
    coverUrl: "https://images.example/cover.jpg",
    isAbridged: false,
  },
  rows: [
    { field: "title", current: "Long Way Home", next: "The Long Way Home" },
    { field: "narrators", current: null, next: "Sam Reader" },
    { field: "authors", current: "Ada Writer", next: "Ada Writer" },
    { field: "series", current: null, next: null },
    { field: "cover", current: null, next: "https://images.example/cover.jpg" },
    { field: "chapters", current: null, next: "12" },
  ],
  chapterCount: 12,
};

/**
 * Draws the comparison with what is given, every handler a spy.
 *
 * @param taken - The fields ticked.
 * @returns The spies.
 */
const draw = (taken: Parameters<typeof RecordingCompare>[0]["taken"] = new Set(["narrators"])) => {
  const handlers = { onTake: vi.fn(), onCover: vi.fn() };

  render(
    <RecordingCompare
      bookId="book"
      preview={PREVIEW}
      covers={[
        {
          source: "audible",
          id: "B2",
          title: "Other",
          narrators: ["Pat Voice"],
          coverUrl: "https://images.example/2.jpg",
        },
        ...["B3", "B4", "B5", "B6", "B7"].map((id) => ({
          source: "audible" as const,
          id,
          title: `Far ${id}`,
          narrators: [],
          coverUrl: `https://images.example/${id}.jpg`,
        })),
        {
          source: "audible",
          id: "B8",
          title: "Same as B3",
          narrators: [],
          coverUrl: "https://images.example/B3.jpg",
        },
      ]}
      taken={taken}
      coverFrom={null}
      {...handlers}
    />,
  );

  return handlers;
};

describe("RecordingCompare", () => {
  it("lists each field now and from the recording, ticked where it is to be taken", () => {
    draw();

    expect(screen.getByRole("checkbox", { name: /Narrators/ })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: /Title/ })).not.toBeChecked();
    expect(screen.getByText("12 chapters")).toBeInTheDocument();
  });

  it("takes the cover chosen from the recording or another found, or keeps the book’s own", async () => {
    const { onTake, onCover } = draw();

    await userEvent.click(screen.getByRole("button", { name: "Cover from Other" }));

    expect(onCover).toHaveBeenCalledWith({ source: "audible", id: "B2" });
    expect(onTake).toHaveBeenCalledWith("cover", true);

    await userEvent.click(screen.getByRole("button", { name: "Keep the current cover" }));

    expect(onCover).toHaveBeenLastCalledWith(null);
    expect(onTake).toHaveBeenLastCalledWith("cover", false);
  });

  it("offers the book’s own cover, the recording’s and every other found, each image once", () => {
    draw();

    const covers = within(screen.getByRole("group", { name: "Cover" }));

    expect(covers.getByText("Current")).toBeInTheDocument();
    expect(covers.getByText("This recording")).toBeInTheDocument();
    expect(covers.getByText("Read by Pat Voice")).toBeInTheDocument();
    expect(covers.getAllByRole("button")).toHaveLength(8);
    expect(screen.getByRole("button", { name: "Cover from Far B7" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cover from Same as B3" })).not.toBeInTheDocument();
  });

  it("hides the fields that would stay the same until asked for", async () => {
    draw();

    expect(screen.queryByRole("checkbox", { name: /Authors/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: /Series/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("switch", { name: "Show unchanged" }));

    expect(screen.getByRole("checkbox", { name: /Authors/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(screen.getByRole("checkbox", { name: /Series/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });

  it("sets a display name so devtools can identify it", () => {
    expect(RecordingCompare.displayName).toBe("RecordingCompare");
  });
});
