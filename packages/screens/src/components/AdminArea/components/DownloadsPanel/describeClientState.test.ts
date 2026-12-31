import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it } from "vitest";
import { describeClientState } from "@ValenceScreens/components/AdminArea/components/DownloadsPanel/describeClientState";
import type { DownloadClientState } from "@ValenceContracts/schemas/DownloadQueue";

const A_READING: DownloadClientState = {
  id: "0f8fad5b-d9cb-469f-a165-70867728950e",
  name: "qBittorrent",
  kind: "qbittorrent",
  isEnabled: true,
  isReachable: true,
  problem: null,
  problemCode: null,
  downloadBytesPerSecond: 0,
  uploadBytesPerSecond: 0,
  checkedAt: "2026-09-19T00:00:00.000Z",
};

describe("describeClientState", () => {
  it("says a client is off, whatever was last heard", () => {
    expect(describeClientState(false, A_READING).label).toBe("Off");
  });

  it("says a client has not been asked yet", () => {
    expect(describeClientState(true, undefined).label).toBe("Not checked yet");
    expect(describeClientState(true, { ...A_READING, checkedAt: null }).label).toBe(
      "Not checked yet",
    );
  });

  it("says a client answers, or why it could not be reached", () => {
    expect(describeClientState(true, A_READING)).toEqual({
      label: "Online",
      tone: "success",
      detail: null,
    });
    expect(
      describeClientState(true, {
        ...A_READING,
        isReachable: false,
        problem: verbatimMessage("Couldn’t connect to qBittorrent"),
        problemCode: "DownloadClientUnreachable",
      }),
    ).toEqual({
      label: "Offline",
      tone: "danger",
      detail: "Couldn’t connect to qBittorrent",
      help: "https://docs.getvalence.app/install/requesting#a-download-client-cannot-be-reached",
    });
  });
});
