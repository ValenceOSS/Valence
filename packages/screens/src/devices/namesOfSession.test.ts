import { describe, expect, it } from "vitest";
import { toMessage } from "@ValenceI18n/toMessage";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import type { ActiveSession } from "@ValenceClient/admin/fetchAdmin";
import { namesOfSession } from "@ValenceScreens/devices/namesOfSession";

const A_SESSION: ActiveSession = {
  clientId: "tab-1",
  accountId: "account-1",
  profileId: "profile-1",
  profileName: "Dan",
  isGuest: false,
  guestOf: null,
  fromServer: null,
  deviceLabel: "Valence (Dan’s iPhone)",
  device: null,
  client: null,
  identity: null,
  userAgent: null,
  clientKind: "phone",
  connectedAt: 1000,
  streams: null,
  playback: null,
  listening: null,
  bookListening: null,
  reading: null,
  controlledFrom: null,
  remoteFor: null,
};

describe("namesOfSession", () => {
  it("names the device and what it reaches Valence through apart", () => {
    expect(
      namesOfSession({
        ...A_SESSION,
        device: verbatimMessage("iPhone 17 Pro Max"),
        client: toMessage("common.valenceForSystem", { system: "iOS" }),
      }),
    ).toEqual({ device: "iPhone 17 Pro Max", client: "Valence for iOS" });
  });

  it("falls back to the name the device gave itself where the server named neither", () => {
    expect(namesOfSession(A_SESSION)).toEqual({ device: "Valence (Dan’s iPhone)", client: null });
  });

  it("names the device even where its client is not known", () => {
    expect(namesOfSession({ ...A_SESSION, device: verbatimMessage("Living Room") })).toEqual({
      device: "Living Room",
      client: null,
    });
  });
});
