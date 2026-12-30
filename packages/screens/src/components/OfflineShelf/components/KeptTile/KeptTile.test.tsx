import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetPlatform } from "@ValenceClient/platform/installPlatform";
import { installATestClient } from "@ValenceScreens/testing/installATestClient";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import type { HeldFile } from "@ValenceContracts/schemas/HeldFile";
import { KeptTile } from "./KeptTile";

const aFile = (over: Partial<HeldFile> = {}): HeldFile => ({
  downloadId: "00000000-0000-4000-8000-000000000001",
  mediaId: "00000000-0000-4000-8000-000000000002",
  seriesId: null,
  seriesTitle: null,
  title: "The Third Man",
  quality: "original",
  durationSeconds: 5940,
  ofBytes: 1_073_741_824,
  state: "here",
  bytes: 1_073_741_824,
  bytesPerSecond: null,
  failure: null,
  keptAt: "2026-08-22T00:00:00.000Z",
  hasPoster: false,
  hasStill: false,
  hasTrickplay: false,
  ...over,
});

/**
 * Draws a tile with every handler watched.
 *
 * @param file - The file it stands for.
 * @param watchedFraction - How much of it has been watched.
 * @returns What it was told.
 */
const draw = (file: HeldFile, watchedFraction: number | null = null) => {
  const told = { onWatch: vi.fn(), onPause: vi.fn(), onDelete: vi.fn() };

  renderInAnAddress(<KeptTile file={file} watchedFraction={watchedFraction} {...told} />);

  return told;
};

beforeEach(() => {
  installATestClient();
});

afterEach(() => {
  forgetPlatform();
});

describe("KeptTile", () => {
  it("plays a file that is all here, and shows how far through it somebody got", async () => {
    const { onWatch } = draw(aFile(), 0.4);

    expect(
      screen.getByRole("progressbar", { name: "How much of The Third Man you’ve watched" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByText("The Third Man"));

    expect(onWatch).toHaveBeenCalled();
  });

  it("shows a file still arriving, and pauses it from its menu", async () => {
    const { onPause, onWatch } = draw(aFile({ state: "fetching", bytes: 1024 }));

    expect(
      screen.getByRole("progressbar", { name: "Downloading The Third Man" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "The Third ManDownloading — 0%." })).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "More for The Third Man" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Pause download" }));

    expect(onPause).toHaveBeenCalledWith(true);
    expect(onWatch).not.toHaveBeenCalled();
  });

  it("carries on a paused file, and offers to take any file off the device", async () => {
    const { onPause, onDelete } = draw(aFile({ state: "paused", bytes: 1024 }));

    await userEvent.click(screen.getByRole("button", { name: "More for The Third Man" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Resume download" }));

    expect(onPause).toHaveBeenCalledWith(false);

    await userEvent.click(screen.getByRole("button", { name: "More for The Third Man" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Delete from this device" }));

    expect(onDelete).toHaveBeenCalled();
  });

  it("sets a display name so devtools can identify it", () => {
    expect(KeptTile.displayName).toBe("KeptTile");
  });
});
