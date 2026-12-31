import { DOWNLOAD_KINDS } from "@ValenceMobile/components/TheDownloads/DOWNLOAD_KINDS";
import { DOWNLOAD_KIND_COLOURS } from "@ValenceMobile/components/TheDownloads/DOWNLOAD_KIND_COLOURS";

describe("DOWNLOAD_KIND_COLOURS", () => {
  it("gives every kind of download a colour of its own in light and in dark", () => {
    for (const look of ["light", "dark"] as const) {
      const colours = DOWNLOAD_KINDS.map((kind) => DOWNLOAD_KIND_COLOURS[look][kind]);

      expect(new Set(colours).size).toBe(DOWNLOAD_KINDS.length);
      colours.forEach((colour) => {
        expect(colour).toMatch(/^#[0-9a-f]{6}$/);
      });
    }
  });
});
