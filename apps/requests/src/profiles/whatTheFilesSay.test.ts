import { describe, expect, it } from "vitest";
import { aProfile } from "@ValenceRequests/testing/aProfile";
import { whatTheFilesSay } from "@ValenceRequests/profiles/whatTheFilesSay";

const FOUR_K = aProfile({
  name: "4K",
  qualities: ["remux-2160p", "bluray-2160p", "webdl-2160p", "webrip-2160p", "hdtv-2160p"],
});

describe("whatTheFilesSay", () => {
  it("refuses a film sold as 4K whose file is a telesync", () => {
    expect(
      whatTheFilesSay(
        ["Spider-Man.Brand.New.Day.2026.V3.1080p.TELESYNC.x264-DKS_rxl1.mp4"],
        FOUR_K,
      ),
    ).toEqual(
      "Its file, Spider-Man.Brand.New.Day.2026.V3.1080p.TELESYNC.x264-DKS_rxl1.mp4, is a telesync, which this profile doesn’t allow",
    );
  });

  it("takes a cinema recording where the profile asks for one", () => {
    expect(
      whatTheFilesSay(
        ["Film.2026.2160p.TELESYNC.mkv"],
        aProfile({
          qualities: ["telesync"],
        }),
      ),
    ).toBeNull();
  });

  it("takes a file that says what the profile asked for", () => {
    expect(whatTheFilesSay(["Film.2026.2160p.WEB-DL.DDP5.1.H.265-GRP.mkv"], FOUR_K)).toBeNull();
  });

  it("reads the file, not the folders it is in", () => {
    expect(whatTheFilesSay(["Film.2026.2160p.WEB-DL/Film.1080p.mkv"], FOUR_K)?.message).toMatch(
      /Its file, Film\.1080p\.mkv, is 1080p/u,
    );
  });

  it("reads the file, not its folder, on a client that lists Windows paths", () => {
    expect(whatTheFilesSay(["Film.2026.1080p.WEB-DL\\Episode 03.mkv"], FOUR_K)).toBeNull();
  });
});
