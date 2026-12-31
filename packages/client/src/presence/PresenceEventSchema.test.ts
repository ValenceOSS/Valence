import { describe, expect, it } from "vitest";
import { PresenceEventSchema } from "@ValenceClient/presence/PresenceEventSchema";

describe("PresenceEventSchema", () => {
  it("reads every film command a remote sends", () => {
    const commands = [
      { kind: "pause" },
      { kind: "resume" },
      { kind: "seek", positionSeconds: 120 },
      { kind: "skip", seconds: -10 },
      { kind: "stop" },
    ];

    for (const command of commands) {
      expect(
        PresenceEventSchema.safeParse({
          kind: "video",
          command,
          fromClientId: "phone",
          fromLabel: "iPhone",
        }).success,
      ).toBe(true);
    }
  });
});
