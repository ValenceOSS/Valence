import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import { describe, expect, it, vi } from "vitest";
import { MediaGrid } from "@ValenceScreens/components/MediaGrid/MediaGrid";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";

const item = (id: string, title: string): MediaSummary => ({
  id,
  libraryId: "library-1",
  title,
  year: 2016,
  durationSeconds: 7200,
  width: 1920,
  height: 1080,
  videoCodec: "hevc",
  videoRange: "SDR",
  addedAt: "2026-08-10T00:00:00.000Z",
  hasPoster: true,
  hasBackdrop: true,
  hasLogo: false,
  seriesId: null,
});

const items = [item("a", "Arrival"), item("b", "Dune")];

describe("MediaGrid", () => {
  it("says how far through each item this viewer is", () => {
    const { container } = renderInAnAddress(
      <MediaGrid
        items={items}
        onPlay={vi.fn()}
        onInspect={vi.fn()}
        watchedFractionFor={(mediaId) => (mediaId === "a" ? 0.5 : undefined)}
      />,
    );

    expect(container.querySelector('[style*="50%"]')).not.toBeNull();
  });

  it("opens the programme, not the episode, for the cards a caller says stand for programmes", async () => {
    const onInspect = vi.fn();
    const onOpenShow = vi.fn();
    const episode = { ...item("e1", "Pilot"), seriesId: "ted", seriesTitle: "Ted Lasso" };

    renderInAnAddress(
      <MediaGrid
        items={[episode, item("a", "Arrival")]}
        isSeries={(media) => media.seriesTitle !== null && media.seriesTitle !== undefined}
        onOpenShow={onOpenShow}
        onPlay={vi.fn()}
        onInspect={onInspect}
      />,
    );

    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: /Ted Lasso/ }));
    await user.click(screen.getByRole("button", { name: /Arrival/ }));

    expect(onOpenShow).toHaveBeenCalledWith(episode);
    expect(onInspect).toHaveBeenCalledTimes(1);
    expect(onInspect).toHaveBeenCalledWith(expect.objectContaining({ title: "Arrival" }));
  });
});
