import { render } from "@testing-library/react-native";
import { EpisodeCard } from "@ValenceTv/components/EpisodeCard/EpisodeCard";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";

const EPISODE: MediaSummary = {
  id: "00000000-0000-4000-8000-000000000001",
  libraryId: "00000000-0000-4000-8000-000000000002",
  title: "System",
  year: 2022,
  durationSeconds: 2700,
  width: 1920,
  height: 1080,
  videoCodec: "hevc",
  videoRange: "SDR",
  addedAt: "2026-08-10T00:00:00.000Z",
  hasPoster: false,
  hasBackdrop: true,
  hasLogo: false,
  seriesId: null,
  seriesTitle: "The Bear",
  seasonNumber: 1,
  episodeNumber: 3,
};

describe("EpisodeCard", () => {
  it("gives its number, its name and how long it runs", async () => {
    const drawn = await render(<EpisodeCard episode={EPISODE} onPress={jest.fn()} />);

    expect(drawn.getByText("3. System")).toBeTruthy();
    expect(drawn.getByText("45:00")).toBeTruthy();
  });

  it("gives only its name where it has no number", async () => {
    const drawn = await render(
      <EpisodeCard episode={{ ...EPISODE, episodeNumber: null }} onPress={jest.fn()} />,
    );

    expect(drawn.getByText("System")).toBeTruthy();
  });

  it("says it has been watched once it has", async () => {
    const drawn = await render(<EpisodeCard episode={EPISODE} isWatched onPress={jest.fn()} />);

    expect(drawn.getByText("45:00   ·   Watched")).toBeTruthy();
  });
});
