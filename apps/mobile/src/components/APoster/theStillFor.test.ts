import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { theStillFor } from "@ValenceMobile/components/APoster/theStillFor";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";

const aTitle = (overrides: Partial<MediaSummary> = {}): MediaSummary => ({
  id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  libraryId: "3fa85f64-5717-4562-b3fc-2c963f66afa7",
  title: "Arrival",
  year: 2016,
  durationSeconds: 6960,
  width: 3840,
  height: 2160,
  videoCodec: "hevc",
  videoRange: "SDR",
  addedAt: "2026-01-01T00:00:00.000Z",
  hasPoster: true,
  hasBackdrop: true,
  hasLogo: false,
  seriesId: null,
  ...overrides,
});

beforeEach(() => {
  installPlatform(aFakePlatform({ serverAddress: () => "http://192.168.1.36:8420" }));
});

afterEach(() => {
  forgetPlatform();
});

describe("theStillFor", () => {
  it("reads the backdrop, which is already the shape of a still", () => {
    expect(theStillFor(aTitle())).toBe(
      "http://192.168.1.36:8420/api/media/3fa85f64-5717-4562-b3fc-2c963f66afa6/image/backdrop?size=medium",
    );
  });

  it("falls back to the poster where there is no backdrop", () => {
    expect(theStillFor(aTitle({ hasBackdrop: false }))).toBe(
      "http://192.168.1.36:8420/api/media/3fa85f64-5717-4562-b3fc-2c963f66afa6/image/poster?size=medium",
    );
  });

  it("says nothing for a title with no artwork at all", () => {
    expect(theStillFor(aTitle({ hasBackdrop: false, hasPoster: false }))).toBeNull();
  });
});
