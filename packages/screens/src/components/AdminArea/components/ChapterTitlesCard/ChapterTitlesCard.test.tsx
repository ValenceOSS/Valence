import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import { ChapterTitlesCard } from "@ValenceScreens/components/AdminArea/components/ChapterTitlesCard/ChapterTitlesCard";

const held = vi.hoisted(() => ({ isThere: true }));
const fetchChapterSetup = vi.hoisted(() => vi.fn());
const saveChapterSetup = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/about/useServerHas", () => ({ useServerHas: () => held.isThere }));
vi.mock("@ValenceClient/admin/fetchChapterSetup", () => ({ fetchChapterSetup }));
vi.mock("@ValenceClient/admin/saveChapterSetup", () => ({ saveChapterSetup }));

const SETTINGS = { prefersFound: false, looksOnline: true, listens: false, splitsAtScenes: false };

beforeEach(() => {
  held.isThere = true;
  fetchChapterSetup.mockReset().mockResolvedValue({ ...SETTINGS, canListen: false });
  saveChapterSetup
    .mockReset()
    .mockImplementation((change: object) => Promise.resolve({ ...change, canListen: false }));
});

describe("ChapterTitlesCard", () => {
  it("saves a setting as it is changed", async () => {
    render(<ChapterTitlesCard />, { wrapper: CacheScope });

    await userEvent.click(await screen.findByRole("switch", { name: "Prefer found titles" }));

    await waitFor(() => {
      expect(saveChapterSetup).toHaveBeenCalledWith({ ...SETTINGS, prefersFound: true });
    });
  });

  it("will not turn listening on where there is no Whisper", async () => {
    render(<ChapterTitlesCard />, { wrapper: CacheScope });

    expect(await screen.findByRole("switch", { name: "Listen for spoken titles" })).toBeDisabled();
  });

  it("draws nothing on a server that has none of this", () => {
    held.isThere = false;
    render(<ChapterTitlesCard />, { wrapper: CacheScope });

    expect(screen.queryByText("Chapter titles")).not.toBeInTheDocument();
    expect(fetchChapterSetup).not.toHaveBeenCalled();
  });
});
