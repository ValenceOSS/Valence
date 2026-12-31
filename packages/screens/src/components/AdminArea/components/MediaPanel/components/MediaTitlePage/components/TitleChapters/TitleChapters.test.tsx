import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { TitleChapters } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleChapters/TitleChapters";

const held = vi.hoisted(() => ({ isThere: true }));

vi.mock("@ValenceClient/about/useServerHas", () => ({ useServerHas: () => held.isThere }));
vi.mock("@ValenceClient/playback/fetchChapters", () => ({
  fetchChapters: () => Promise.resolve([{ title: "Dawn", startSeconds: 0, endSeconds: 60 }]),
}));
vi.mock("@ValenceClient/admin/fetchChapterTitles", () => ({
  fetchChapterTitles: () =>
    Promise.resolve({
      chapters: [{ title: "Dawn", startSeconds: 0, endSeconds: 60 }],
      use: "automatic",
      isEdited: false,
      foundBy: null,
    }),
}));

describe("TitleChapters", () => {
  it("counts the chapters and opens their titles", async () => {
    held.isThere = true;
    render(<TitleChapters mediaId="film" name="A film" />, { wrapper: CacheScope });

    expect(await screen.findByText("1 chapter")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Edit chapters" }));

    expect(await screen.findByLabelText("Title of chapter 1")).toHaveValue("Dawn");
  });

  it("draws nothing on a server that has none of this", () => {
    held.isThere = false;
    render(<TitleChapters mediaId="film" name="A film" />, { wrapper: CacheScope });

    expect(screen.queryByText("Chapters")).not.toBeInTheDocument();
  });
});
