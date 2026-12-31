import { APPEARANCE_KEPT_AS } from "@ValenceClient/appearance/APPEARANCE_KEPT_AS";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import {
  forgetPlatform,
  installPlatform,
  platformInUse,
} from "@ValenceClient/platform/installPlatform";
import type { Platform } from "@ValenceClient/platform/Platform.types";
import { rememberServerName } from "@ValenceClient/session/rememberServerName";
import { recentServerNames } from "@ValenceClient/session/recentServerNames";
import {
  RECENT_KEPT,
  recentServerAddresses,
  rememberServerAddress,
  serverAddress,
} from "@ValenceClient/session/serverAddress";

let platform: Platform;

beforeEach(() => {
  platform = aFakePlatform();
  installPlatform(platform);
});

afterEach(() => {
  forgetPlatform();
});

describe("serverAddress", () => {
  it("has none until one is remembered", () => {
    expect(serverAddress()).toBeNull();
  });

  it("reads back the one remembered", () => {
    rememberServerAddress("http://192.168.1.224:8420");

    expect(serverAddress()).toBe("http://192.168.1.224:8420");
  });

  it("forgets it when told nothing", () => {
    rememberServerAddress("http://192.168.1.224:8420");
    rememberServerAddress(null);

    expect(serverAddress()).toBeNull();
  });
});

describe("recentServerAddresses", () => {
  it("has none on a client never pointed anywhere", () => {
    expect(recentServerAddresses()).toEqual([]);
  });

  it("keeps each one remembered, the latest first", () => {
    rememberServerAddress("http://localhost:8420");
    rememberServerAddress("https://demo.getvalence.app");

    expect(recentServerAddresses()).toEqual([
      "https://demo.getvalence.app",
      "http://localhost:8420",
    ]);
  });

  it("keeps them after the one in use is forgotten, which is when they are wanted", () => {
    rememberServerAddress("https://demo.getvalence.app");
    rememberServerAddress(null);

    expect(recentServerAddresses()).toEqual(["https://demo.getvalence.app"]);
  });

  it("moves one used again to the front rather than listing it twice", () => {
    rememberServerAddress("http://localhost:8420");
    rememberServerAddress("https://demo.getvalence.app");
    rememberServerAddress("http://localhost:8420");

    expect(recentServerAddresses()).toEqual([
      "http://localhost:8420",
      "https://demo.getvalence.app",
    ]);
  });

  it(`keeps only the latest ${RECENT_KEPT.toString()}`, () => {
    for (let one = 0; one < RECENT_KEPT + 2; one += 1) {
      rememberServerAddress(`http://192.168.1.${one.toString()}:8420`);
    }

    expect(recentServerAddresses()).toHaveLength(RECENT_KEPT);
    expect(recentServerAddresses()[0]).toBe(
      `http://192.168.1.${(RECENT_KEPT + 1).toString()}:8420`,
    );
  });

  it("has none rather than failing where what was kept cannot be read", () => {
    platform.store.write("valence.server.recent", "not json {");

    expect(recentServerAddresses()).toEqual([]);
  });

  it("has none where what was kept is not a list of addresses", () => {
    platform.store.write("valence.server.recent", JSON.stringify({ address: "x" }));

    expect(recentServerAddresses()).toEqual([]);
  });

  it("lets go of how the last server looked once it is left, and keeps it while it is not", () => {
    rememberServerAddress("http://localhost:8431");
    platformInUse().store.write(APPEARANCE_KEPT_AS, '{"brand":{"name":"Xtream Test"}}');

    rememberServerAddress("http://localhost:8431");
    expect(platformInUse().store.read(APPEARANCE_KEPT_AS)).not.toBeNull();

    rememberServerAddress(null);
    expect(platformInUse().store.read(APPEARANCE_KEPT_AS)).toBeNull();

    rememberServerAddress("http://localhost:8431");
    platformInUse().store.write(APPEARANCE_KEPT_AS, '{"brand":{"name":"Xtream Test"}}');
    rememberServerAddress("http://localhost:8433");
    expect(platformInUse().store.read(APPEARANCE_KEPT_AS)).toBeNull();
  });

  it("lets go of the names of servers no longer among the ones used lately", () => {
    rememberServerName("http://old.example.com", "Old", false);
    rememberServerAddress("http://old.example.com");

    for (const port of [1, 2, 3, 4, 5]) {
      rememberServerName(`http://new.example.com:${port.toString()}`, "New", false);
      rememberServerAddress(`http://new.example.com:${port.toString()}`);
    }

    expect(recentServerNames().has("http://old.example.com")).toBe(false);
    expect(recentServerNames().get("http://new.example.com:5")).toBe("New");
  });
});
