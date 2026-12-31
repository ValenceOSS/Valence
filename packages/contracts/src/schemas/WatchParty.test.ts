import { describe, expect, it } from "vitest";
import {
  WatchPartySchema,
  partyAllows,
  powerForCommand,
  powersOf,
  whoKeepsTime,
} from "@ValenceContracts/schemas/WatchParty";
import type { PartyMember } from "@ValenceContracts/schemas/WatchParty";

const OPEN = { everyoneMaySeek: true, everyoneMayPlayPause: true };
const SHUT = { everyoneMaySeek: false, everyoneMayPlayPause: false };

const member = (over?: Partial<PartyMember>): PartyMember => ({
  connectionId: "one",
  accountId: "account",
  profileId: null,
  name: "Sam",
  role: "guest",
  joinedAtMs: 1000,
  isWatching: true,
  isReady: true,
  positionSeconds: 0,
  reportedAtMs: 1000,
  bufferedAheadSeconds: 0,
  ...over,
});

describe("powersOf", () => {
  it("gives the host everything", () => {
    expect(powersOf("host")).toContain("manageParty");
    expect(powersOf("host")).toContain("seek");
  });

  it("gives a co-host playback control but not the party itself", () => {
    expect(powersOf("coHost")).toContain("seek");
    expect(powersOf("coHost")).not.toContain("manageParty");
  });

  it("gives a guest no powers of its own", () => {
    expect(powersOf("guest")).toStrictEqual([]);
  });
});

describe("powerForCommand", () => {
  it("treats play and pause as the same power", () => {
    expect(powerForCommand({ kind: "play", atSeconds: 0 })).toBe(
      powerForCommand({ kind: "pause", atSeconds: 0 }),
    );
  });
});

describe("partyAllows", () => {
  it("lets anybody pause by default, which is right among friends", () => {
    expect(partyAllows(OPEN, "guest", { kind: "pause", atSeconds: 0 })).toBe(true);
  });

  it("lets anybody seek by default", () => {
    expect(partyAllows(OPEN, "guest", { kind: "seek", atSeconds: 30 })).toBe(true);
  });

  it("stops a guest seeking once the party is tightened", () => {
    expect(partyAllows(SHUT, "guest", { kind: "seek", atSeconds: 30 })).toBe(false);
  });

  it("stops a guest pausing once the party is tightened", () => {
    expect(partyAllows(SHUT, "guest", { kind: "pause", atSeconds: 0 })).toBe(false);
  });

  it("lets a party forbid seeking while still allowing pausing", () => {
    const tightened = { everyoneMaySeek: false, everyoneMayPlayPause: true };

    expect(partyAllows(tightened, "guest", { kind: "pause", atSeconds: 0 })).toBe(true);
    expect(partyAllows(tightened, "guest", { kind: "seek", atSeconds: 30 })).toBe(false);
  });

  it("leaves a co-host in control however tight the party is", () => {
    expect(partyAllows(SHUT, "coHost", { kind: "seek", atSeconds: 30 })).toBe(true);
    expect(partyAllows(SHUT, "coHost", { kind: "pause", atSeconds: 0 })).toBe(true);
  });

  it("leaves the host in control however tight the party is", () => {
    expect(partyAllows(SHUT, "host", { kind: "seek", atSeconds: 30 })).toBe(true);
  });

  it("never lets a guest change what everybody is watching, however open the party", () => {
    expect(partyAllows(OPEN, "guest", { kind: "changeWhatIsPlaying", mediaId: "other" })).toBe(
      false,
    );
  });

  it("lets a co-host change what is playing", () => {
    expect(partyAllows(SHUT, "coHost", { kind: "changeWhatIsPlaying", mediaId: "other" })).toBe(
      true,
    );
  });
});

describe("whoKeepsTime", () => {
  it("picks nobody for an empty party", () => {
    expect(whoKeepsTime([])).toBeNull();
  });

  it("picks whoever has been there longest", () => {
    const chosen = whoKeepsTime([
      member({ connectionId: "later", joinedAtMs: 3000 }),
      member({ connectionId: "earlier", joinedAtMs: 1000 }),
    ]);

    expect(chosen).toBe("earlier");
  });

  it("answers the same for everybody when two joined at once", () => {
    const one = whoKeepsTime([
      member({ connectionId: "b", joinedAtMs: 1000 }),
      member({ connectionId: "a", joinedAtMs: 1000 }),
    ]);
    const other = whoKeepsTime([
      member({ connectionId: "a", joinedAtMs: 1000 }),
      member({ connectionId: "b", joinedAtMs: 1000 }),
    ]);

    expect(one).toBe(other);
  });
});

describe("WatchPartySchema", () => {
  const party = {
    id: "p1",
    mediaId: "m1",
    createdAtMs: 0,
    everyoneMaySeek: false,
    everyoneMayPlayPause: false,
    hasPassword: false,
    isPlaying: true,
    isHeld: false,
    members: [member()],
    timekeeperId: "one",
    chatIsOn: false,
  };

  it("reads a party from a server that does not say what kind as one for watching", () => {
    expect(WatchPartySchema.parse(party).kind).toBe("watch");
  });
});
