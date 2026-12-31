import { describe, expect, it } from "vitest";
import {
  DEFAULT_JOB_TRIGGERS,
  JOB_DEFINITIONS,
  jobDefinitionsFor,
} from "@ValenceServer/jobs/jobDefinitions";

describe("jobDefinitionsFor", () => {
  it("offers every job when requesting is on", () => {
    expect(jobDefinitionsFor(true)).toEqual(JOB_DEFINITIONS);
  });

  it("leaves out the jobs that speak to the requests service when requesting is off, and nothing else", () => {
    const offered = jobDefinitionsFor(false).map((definition) => definition.kind);

    expect(offered).not.toContain("server.checkRequests");
    expect(offered).not.toContain("requests.refreshCatalogue");
    expect(offered).toHaveLength(JOB_DEFINITIONS.length - 2);
  });
});

describe("the backup job", () => {
  it("is run by hand only by somebody who may run the destructive jobs, since it prunes older backups", () => {
    const definition = JOB_DEFINITIONS.find((one) => one.kind === "server.takeBackup");

    expect(definition).toMatchObject({ destructive: true, runsByHand: true, schedulable: true });
    expect(DEFAULT_JOB_TRIGGERS["server.takeBackup"]).toEqual([
      { kind: "weekly", dayOfWeek: 0, hour: 4, minute: 30 },
    ]);
  });
});

describe("the pre-transcoding job", () => {
  it("can be scheduled and run by hand, and looks every fifteen minutes unless told otherwise", () => {
    const definition = JOB_DEFINITIONS.find((one) => one.kind === "library.preTranscode");

    expect(definition).toMatchObject({ schedulable: true, runsByHand: true, needsLibrary: false });
    expect(DEFAULT_JOB_TRIGGERS["library.preTranscode"]).toEqual([
      { kind: "everyMinutes", minutes: 15 },
    ]);
  });
});

describe("the anonymous statistics job", () => {
  it("can be scheduled and run by hand, and sends once a day unless told otherwise", () => {
    const definition = JOB_DEFINITIONS.find((one) => one.kind === "server.sendTelemetry");

    expect(definition).toMatchObject({ schedulable: true, runsByHand: true, needsLibrary: false });
    expect(DEFAULT_JOB_TRIGGERS["server.sendTelemetry"]).toEqual([
      { kind: "daily", hour: 4, minute: 20 },
    ]);
  });
});

describe("the loudness job", () => {
  it("can be scheduled and run by hand, across every library, and catches up each night", () => {
    const definition = JOB_DEFINITIONS.find((one) => one.kind === "library.measureLoudness");

    expect(definition).toMatchObject({ schedulable: true, runsByHand: true, needsLibrary: false });
    expect(DEFAULT_JOB_TRIGGERS["library.measureLoudness"]).toEqual([
      { kind: "daily", hour: 4, minute: 55 },
    ]);
  });
});
