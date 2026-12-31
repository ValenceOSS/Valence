import { describe, expect, it } from "vitest";
import {
  ADMIN_TOPICS,
  FromClientSchema,
  REALTIME_TOPICS,
  VIEWER_TOPICS,
  mayHearTopic,
  permissionForTopic,
  splitByEntitlement,
} from "@ValenceContracts/schemas/Realtime";
import type { Permission } from "@ValenceContracts/schemas/Permission";

const held = (...permissions: Permission[]): ReadonlySet<Permission> => new Set(permissions);

describe("permissionForTopic", () => {
  it("asks nothing beyond a session for a viewer topic", () => {
    for (const topic of VIEWER_TOPICS) {
      expect(permissionForTopic(topic)).toBeNull();
    }
  });

  it("names a permission for every admin topic", () => {
    for (const topic of ADMIN_TOPICS) {
      expect(permissionForTopic(topic)).not.toBeNull();
    }
  });

  it("covers every topic, so a new one cannot be broadcast undecided", () => {
    for (const topic of REALTIME_TOPICS) {
      expect(permissionForTopic(topic)).toBeDefined();
    }
  });
});

describe("mayHearTopic", () => {
  it("lets somebody with no permissions at all hear a viewer topic", () => {
    expect(mayHearTopic("media", held())).toBe(true);
  });

  it("refuses an admin topic to somebody holding nothing", () => {
    expect(mayHearTopic("logs", held())).toBe(false);
  });

  it("refuses an admin topic to somebody holding a different permission", () => {
    expect(mayHearTopic("jobs", held("server.monitor"))).toBe(false);
  });

  it("allows an admin topic to somebody holding exactly its permission", () => {
    expect(mayHearTopic("logs", held("server.monitor"))).toBe(true);
  });

  it("reads sessions from streaming.view rather than an admin flag", () => {
    expect(mayHearTopic("sessions", held("streaming.view"))).toBe(true);
  });
});

describe("splitByEntitlement", () => {
  it("keeps the viewer topics and refuses the admin ones for an ordinary viewer", () => {
    const split = splitByEntitlement(["media", "notifications", "monitor", "logs"], held());

    expect(split.allowed).toStrictEqual(["media", "notifications"]);
    expect(split.refused).toStrictEqual(["monitor", "logs"]);
  });

  it("allows both feeds on one connection where the permissions are held", () => {
    const split = splitByEntitlement(["media", "monitor"], held("server.monitor"));

    expect(split.allowed).toStrictEqual(["media", "monitor"]);
    expect(split.refused).toStrictEqual([]);
  });

  it("refuses each admin topic separately rather than as one block", () => {
    const split = splitByEntitlement(["monitor", "sessions", "jobs"], held("server.monitor"));

    expect(split.allowed).toStrictEqual(["monitor"]);
    expect(split.refused).toStrictEqual(["sessions", "jobs"]);
  });
});

describe("FromClientSchema", () => {
  it("refuses an empty subscription rather than treating it as all of them", () => {
    const read = FromClientSchema.safeParse({ kind: "subscribe", topics: [] });

    expect(read.success).toBe(false);
  });
});

describe("FromClientSchema", () => {
  it("reads a party opened as ever, without saying what kind", () => {
    expect(FromClientSchema.parse({ kind: "partyOpen", mediaId: "m1" })).toEqual({
      kind: "partyOpen",
      mediaId: "m1",
    });
  });

  it("refuses a party message carrying an id too long to be one", () => {
    const long = "x".repeat(129);

    expect(FromClientSchema.safeParse({ kind: "partyOpen", mediaId: long }).success).toBe(false);
    expect(FromClientSchema.safeParse({ kind: "partyJoin", partyId: long }).success).toBe(false);
    expect(FromClientSchema.safeParse({ kind: "partyInvite", profileId: long }).success).toBe(
      false,
    );
  });
});
