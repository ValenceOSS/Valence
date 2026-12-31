import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MediaFacts } from "@ValenceScreens/components/MediaFacts/MediaFacts";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";

const media: MediaSummary = {
  id: "media-1",
  libraryId: "library-1",
  title: "Arrival",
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
};

describe("MediaFacts", () => {
  it("says where it sits in its series", () => {
    render(<MediaFacts media={{ ...media, seasonNumber: 2, episodeNumber: 5 }} />);

    expect(screen.getByText("EP5")).toBeInTheDocument();
    expect(screen.getByText("S2")).toBeInTheDocument();
  });

  it("says what it scored, to one place", () => {
    render(<MediaFacts media={{ ...media, rating: 8.14 }} />);

    expect(screen.getByText("8.1")).toBeInTheDocument();
  });

  it("says nothing at all when nothing is known", () => {
    const { container } = render(<MediaFacts media={{ ...media, year: null }} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("leaves out where something sits in its series when the subject is the series", () => {
    render(
      <MediaFacts
        media={{ ...media, year: 2024, seasonNumber: 1, episodeNumber: 2 }}
        hasEpisode={false}
      />,
    );

    expect(screen.queryByText("EP2")).not.toBeInTheDocument();
    expect(screen.queryByText("S1")).not.toBeInTheDocument();
  });

  it("says nothing of the size where it is not known", () => {
    render(<MediaFacts media={{ ...media, sizeBytes: null }} hasSize />);

    expect(screen.queryByText(/GB|MB/)).not.toBeInTheDocument();
  });
});
