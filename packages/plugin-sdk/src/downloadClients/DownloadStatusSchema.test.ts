import { describe, expect, it } from "vitest";
import { DownloadStatusSchema } from "@ValenceSDK/downloadClients/DownloadStatusSchema";

describe("DownloadStatusSchema", () => {
  it("fills in what a download client did not say", () => {
    expect(DownloadStatusSchema.parse({ id: "7", state: "downloading", progress: 0.25 })).toEqual({
      id: "7",
      state: "downloading",
      progress: 0.25,
      sizeBytes: null,
      doneBytes: null,
      bytesPerSecond: null,
      secondsLeft: null,
      seeds: null,
      peers: null,
      failure: null,
      sharerQueue: null,
    });
  });

  it("refuses progress past the whole", () => {
    expect(DownloadStatusSchema.safeParse({ id: "7", state: "done", progress: 1.5 }).success).toBe(
      false,
    );
  });
});
