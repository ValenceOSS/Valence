import { describe, expect, it } from "vitest";
import { TranscoderError } from "@ValenceServer/transcoder/TranscoderClient";
import { reasonOfProbeFailure } from "@ValenceServer/library/reasonOfProbeFailure";

describe("reasonOfProbeFailure", () => {
  it("says plainly that a file the media service could not probe could not be read", () => {
    expect(
      reasonOfProbeFailure(new TranscoderError("The media service rejected /probe.", 400)),
    ).toMatchObject({ code: "server.library.reasonOfProbeFailure.thisFileCouldNotBeRead" });
  });

  it("keeps what FFmpeg said about the file, for whoever looks into it", () => {
    const invalid = "ffprobe exited with status 1: Invalid data found when processing input";

    expect(
      reasonOfProbeFailure(
        new TranscoderError(`The media service rejected /probe: ${invalid}`, 400, invalid),
      ),
    ).toMatchObject({
      code: "server.library.reasonOfProbeFailure.thisFileCouldNotBeReadBecause",
      values: { detail: invalid },
    });
  });

  it("says why the media service refused for another reason", () => {
    expect(
      reasonOfProbeFailure(new TranscoderError("The media service rejected /probe.", 403)),
    ).toMatchObject({ code: "server.transcoder.reasonOfMediaServiceFailure.outsideTheMediaRoots" });
  });

  it("says so where the media service could not be reached", () => {
    const gone = Object.assign(new Error("connect ENOENT"), { code: "ENOENT" });

    expect(reasonOfProbeFailure(new TypeError("fetch failed", { cause: gone }))).toMatchObject({
      code: "server.transcoder.reasonOfMediaServiceFailure.unreachable",
    });
  });
});
