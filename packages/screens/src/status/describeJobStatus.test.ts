import { describe, expect, it } from "vitest";
import { describeJobStatus } from "@ValenceScreens/status/describeJobStatus";

describe("describeJobStatus", () => {
  it("waits in orange while queued", () => {
    expect(describeJobStatus("queued")).toEqual({ label: "Queued", tone: "waiting" });
  });

  it("says running for work under way, in the colour of work under way", () => {
    expect(describeJobStatus("running")).toEqual({ label: "Running", tone: "busy" });
  });

  it("says stopping for work that has been told to stop and has not, in the colour that needs a look", () => {
    expect(describeJobStatus("stopping")).toEqual({ label: "Stopping", tone: "warning" });
  });

  it("calls finished and completed work the same thing", () => {
    expect(describeJobStatus("finished")).toEqual({ label: "Done", tone: "success" });
    expect(describeJobStatus("completed")).toEqual({ label: "Done", tone: "success" });
  });

  it("says stopped for work that was stopped, in the tone of something that ended, since nothing went wrong", () => {
    expect(describeJobStatus("stopped")).toEqual({ label: "Stopped", tone: "ended" });
  });

  it("paints what went wrong red", () => {
    expect(describeJobStatus("failed")).toEqual({ label: "Failed", tone: "danger" });
  });
});
