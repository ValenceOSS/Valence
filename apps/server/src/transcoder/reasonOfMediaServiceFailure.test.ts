import { describe, expect, it } from "vitest";
import { TranscoderError } from "@ValenceServer/transcoder/TranscoderClient";
import { reasonOfMediaServiceFailure } from "@ValenceServer/transcoder/reasonOfMediaServiceFailure";

const fetchFailed = (code: string) =>
  new TypeError("fetch failed", { cause: Object.assign(new Error(code), { code }) });

describe("reasonOfMediaServiceFailure", () => {
  it("says the media service failed in its own words, not which call it was", () => {
    const said = reasonOfMediaServiceFailure(
      new TranscoderError(
        "The media service rejected /trickplay: ffmpeg produced no thumbnails",
        500,
        "ffmpeg produced no thumbnails",
      ),
    );

    expect(said).toMatchObject({
      code: "server.transcoder.reasonOfMediaServiceFailure.failed",
      values: { detail: "ffmpeg produced no thumbnails" },
    });
    expect(said.message).not.toContain("/trickplay");
  });

  it("falls back on which call failed where the service gave no reason", () => {
    expect(
      reasonOfMediaServiceFailure(new TranscoderError("The media service rejected /preview.", 500)),
    ).toMatchObject({ values: { detail: "The media service rejected /preview." } });
  });

  it("says how to let the media service read a file outside its folders", () => {
    expect(
      reasonOfMediaServiceFailure(
        new TranscoderError("The media service rejected /probe.", 403, "outside"),
      ).code,
    ).toBe("server.transcoder.reasonOfMediaServiceFailure.outsideTheMediaRoots");
  });

  it("says the media service could not be reached, whether it refused or its socket is gone", () => {
    expect(reasonOfMediaServiceFailure(fetchFailed("ECONNREFUSED")).code).toBe(
      "server.transcoder.reasonOfMediaServiceFailure.unreachable",
    );
    expect(reasonOfMediaServiceFailure(fetchFailed("ENOENT")).code).toBe(
      "server.transcoder.reasonOfMediaServiceFailure.unreachable",
    );
  });

  it("says the media service took too long rather than that it failed", () => {
    expect(reasonOfMediaServiceFailure(fetchFailed("UND_ERR_HEADERS_TIMEOUT")).code).toBe(
      "server.transcoder.reasonOfMediaServiceFailure.tookTooLong",
    );
    expect(
      reasonOfMediaServiceFailure(new DOMException("The operation timed out.", "TimeoutError"))
        .code,
    ).toBe("server.transcoder.reasonOfMediaServiceFailure.tookTooLong");
  });

  it("says anything else as it was, with what caused it", () => {
    expect(
      reasonOfMediaServiceFailure(new Error("bad answer", { cause: new Error("unexpected end") })),
    ).toMatchObject({ code: null, message: "bad answer: unexpected end" });
  });
});
