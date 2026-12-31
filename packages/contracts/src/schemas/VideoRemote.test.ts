import { describe, expect, it } from "vitest";
import {
  ReportNowWatchingSchema,
  VideoCommandSchema,
  VideoNowWatchingSchema,
} from "@ValenceContracts/schemas/VideoRemote";

const NOW_WATCHING = {
  mediaId: "00000000-0000-4000-8000-000000000001",
  title: "Arrival",
  subtitle: null,
  hasBackdrop: true,
  positionSeconds: 60,
  durationSeconds: 6000,
  isPlaying: true,
  hasNext: false,
  settings: [],
  skip: null,
  stepsBy: null,
  canStepOn: false,
  canStepBack: false,
  volume: 0.5,
  reportedAtMs: 1,
};

describe("VideoCommandSchema", () => {
  it("refuses a volume below nothing or above all the way up", () => {
    expect(VideoCommandSchema.safeParse({ kind: "volume", level: -0.1 }).success).toBe(false);
    expect(VideoCommandSchema.safeParse({ kind: "volume", level: 1.1 }).success).toBe(false);
  });

  it("refuses a skip of more than an hour, or of part of a second", () => {
    expect(VideoCommandSchema.safeParse({ kind: "skip", seconds: 3601 }).success).toBe(false);
    expect(VideoCommandSchema.safeParse({ kind: "skip", seconds: 1.5 }).success).toBe(false);
  });
});

describe("VideoNowWatchingSchema", () => {
  it("reads a report from a television too old to say whether an episode follows as saying none does", () => {
    const fromAnOlderTelevision = {
      mediaId: NOW_WATCHING.mediaId,
      title: NOW_WATCHING.title,
      subtitle: null,
      hasBackdrop: true,
      positionSeconds: 60,
      durationSeconds: 6000,
      isPlaying: true,
      reportedAtMs: 1,
    };

    expect(VideoNowWatchingSchema.parse(fromAnOlderTelevision).hasNext).toBe(false);
  });

  it("reads a report from a television too old to offer its settings as offering none", () => {
    const {
      settings: _settings,
      skip: _skip,
      stepsBy: _stepsBy,
      canStepOn: _canStepOn,
      canStepBack: _canStepBack,
      volume: _volume,
      ...fromAnOlderTelevision
    } = NOW_WATCHING;
    const read = VideoNowWatchingSchema.parse(fromAnOlderTelevision);

    expect(read.settings).toEqual([]);
    expect(read.skip).toBeNull();
    expect(read.stepsBy).toBeNull();
    expect(read.canStepOn).toBe(false);
    expect(read.canStepBack).toBe(false);
    expect(read.volume).toBeNull();
  });
});

describe("ReportNowWatchingSchema", () => {
  it("refuses a device id longer than any Valence gives out", () => {
    expect(
      ReportNowWatchingSchema.safeParse({ clientId: "x".repeat(121), nowWatching: null }).success,
    ).toBe(false);
  });
});
