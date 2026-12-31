import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CacheScope } from "@ValenceClient/testing/CacheScope";
import type { SegmentMarker } from "@ValenceContracts/schemas/SegmentMarker";
import { SkipMarkers } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/SkipMarkers/SkipMarkers";

const MARKERS: SegmentMarker[] = [
  {
    kind: "intro",
    detected: { startSeconds: 95, endSeconds: 185, origin: "chapter" },
    manual: null,
    isTurnedOff: false,
  },
  { kind: "recap", detected: null, manual: null, isTurnedOff: false },
  {
    kind: "credits",
    detected: { startSeconds: 1330, endSeconds: 1420, origin: "fingerprint" },
    manual: { startSeconds: 1325.5, endSeconds: 1420 },
    isTurnedOff: false,
  },
  { kind: "preview", detected: null, manual: null, isTurnedOff: false },
];

const held = vi.hoisted(() => ({ canMark: true }));

const { listing, marking, clearing } = vi.hoisted(() => ({
  listing: vi.fn((_mediaId: string) => Promise.resolve<SegmentMarker[]>([])),
  marking: vi.fn(() => Promise.resolve({ markers: [], files: 1 })),
  clearing: vi.fn(() => Promise.resolve({ markers: [], files: 12 })),
}));

vi.mock("@ValenceClient/about/useServerHas", () => ({
  useServerHas: (feature: string) => feature !== "segments.setByHand" || held.canMark,
}));
vi.mock("@ValenceClient/admin/fetchSegmentMarkers", () => ({ fetchSegmentMarkers: listing }));
vi.mock("@ValenceClient/admin/markSegment", () => ({ markSegment: marking }));
vi.mock("@ValenceClient/admin/clearSegmentMarker", () => ({ clearSegmentMarker: clearing }));
vi.mock("@ValenceClient/playback/fetchChapters", () => ({
  fetchChapters: () => Promise.resolve([]),
}));

beforeEach(() => {
  held.canMark = true;
  listing.mockResolvedValue(MARKERS);
});

describe("SkipMarkers", () => {
  it("shows each marker with where it came from", async () => {
    render(<SkipMarkers mediaId="file" />, { wrapper: CacheScope });

    expect(await screen.findByText("From chapters")).toBeInTheDocument();
    expect(screen.getByText("1:35 to 3:05")).toBeInTheDocument();
    expect(screen.getByText("22:05.5 to 23:40")).toBeInTheDocument();
    expect(screen.getByText("Set by hand")).toBeInTheDocument();
    expect(screen.getByText("Detection found 22:10 to 23:40")).toBeInTheDocument();
    expect(screen.getAllByText("Nothing detected")).toHaveLength(2);
  });

  it("sets an intro by hand to the tenth of a second", async () => {
    const user = userEvent.setup({ delay: null });

    render(<SkipMarkers mediaId="file" />, { wrapper: CacheScope });

    await user.click(await screen.findByRole("button", { name: "Change Intro" }));
    await user.clear(screen.getByLabelText("Marker starts at"));
    await user.type(screen.getByLabelText("Marker starts at"), "1:30.5");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(marking).toHaveBeenCalledWith(
        "file",
        "intro",
        { startSeconds: 90.5, endSeconds: 185 },
        false,
      );
    });
  });

  it("gives an episode’s credits back to detection across its season", async () => {
    const user = userEvent.setup({ delay: null });

    render(<SkipMarkers mediaId="file" isEpisode />, { wrapper: CacheScope });

    await user.click(await screen.findByRole("button", { name: "Change Credits" }));
    await user.click(screen.getByRole("checkbox", { name: /Every episode of this season/u }));
    await user.click(screen.getByRole("button", { name: "Go back to detection" }));

    await waitFor(() => {
      expect(clearing).toHaveBeenCalledWith("file", "credits", true);
    });
  });

  it("shows nothing on a server too old to keep markers set by hand", () => {
    held.canMark = false;

    const { container } = render(<SkipMarkers mediaId="older" />, { wrapper: CacheScope });

    expect(container).toBeEmptyDOMElement();
    expect(listing).not.toHaveBeenCalledWith("older");
  });
});
