import { theSheetsAsked } from "@ValenceMobile/platform/theSheetsAsked";
import { chooseADownloadQuality } from "@ValenceMobile/downloads/chooseADownloadQuality";

const ORIGINAL = {
  quality: "original" as const,
  label: "Original",
  meaning: "Original quality",
  bytes: 4_000_000_000,
  comparison: null,
  wouldTranscode: false,
  savesSpace: true,
  isAboveLimit: false,
};

const AT_720P = {
  quality: "720p" as const,
  label: "720p",
  meaning: "Smaller",
  bytes: null,
  comparison: null,
  wouldTranscode: true,
  savesSpace: true,
  isAboveLimit: false,
};

const OFFER = {
  mediaId: "arrival",
  title: "Arrival",
  episodes: 1,
  options: [ORIGINAL, AT_720P],
};

describe("chooseADownloadQuality", () => {
  it("offers each quality with its size, and hands back the one picked", async () => {
    const asking = jest.spyOn(theSheetsAsked(), "ask").mockImplementation((_, picked) => {
      picked(1);
    });

    await expect(chooseADownloadQuality(OFFER, "Download Arrival")).resolves.toBe("720p");
    expect(asking.mock.calls[0]?.[0].options).toEqual([
      expect.stringMatching(/Original · \d/u),
      "720p",
      "Cancel",
    ]);
  });

  it("says a quality would be no smaller than the original, and greys it out", async () => {
    const asking = jest.spyOn(theSheetsAsked(), "ask").mockImplementation((_, picked) => {
      picked(2);
    });
    const bigger = {
      ...OFFER,
      options: [
        ORIGINAL,
        {
          ...AT_720P,
          bytes: 5_000_000_000,
          comparison: "bigger than the original",
          savesSpace: false,
          isAboveLimit: false,
        },
      ],
    };

    await chooseADownloadQuality(bigger, "Download Arrival");

    expect(asking.mock.lastCall?.[0].options[1]).toMatch(/bigger than the original$/u);
    expect(asking.mock.lastCall?.[0].disabledButtonIndices).toEqual([1]);
  });

  it("says a quality is above the account’s limit, and greys it out", async () => {
    const asking = jest.spyOn(theSheetsAsked(), "ask").mockImplementation((_, picked) => {
      picked(2);
    });
    const limited = { ...OFFER, options: [{ ...ORIGINAL, isAboveLimit: true }, AT_720P] };

    await chooseADownloadQuality(limited, "Download Arrival");

    expect(asking.mock.lastCall?.[0].options).toEqual([
      expect.stringMatching(/Original · \d.* · Above your limit$/u),
      "720p",
      "Cancel",
    ]);
    expect(asking.mock.lastCall?.[0].disabledButtonIndices).toEqual([0]);
  });

  it("says above the limit rather than how big it is, where a quality is both", async () => {
    const asking = jest.spyOn(theSheetsAsked(), "ask").mockImplementation((_, picked) => {
      picked(2);
    });
    const both = {
      ...OFFER,
      options: [
        ORIGINAL,
        {
          ...AT_720P,
          bytes: 5_000_000_000,
          comparison: "bigger than the original",
          savesSpace: false,
          isAboveLimit: true,
        },
      ],
    };

    await chooseADownloadQuality(both, "Download Arrival");

    expect(asking.mock.lastCall?.[0].options[1]).toMatch(/Above your limit$/u);
    expect(asking.mock.lastCall?.[0].options[1]).not.toContain("bigger than the original");
    expect(asking.mock.lastCall?.[0].disabledButtonIndices).toEqual([1]);
  });

  it("hands back nothing when somebody cancels", async () => {
    jest.spyOn(theSheetsAsked(), "ask").mockImplementation((_, picked) => {
      picked(2);
    });

    await expect(chooseADownloadQuality(OFFER, "Download Arrival")).resolves.toBeNull();
  });
});
