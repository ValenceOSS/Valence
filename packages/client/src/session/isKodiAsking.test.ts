import { describe, expect, it } from "vitest";
import type { DeviceRequest } from "@ValenceClient/session/auth";
import { isKodiAsking } from "@ValenceClient/session/isKodiAsking";

/**
 * A device asking to be signed in, as one app or another.
 *
 * @param app - Which app it is, where the server knows.
 * @returns The device asking.
 */
const askingAs = (app: "kodi" | "tv" | null): DeviceRequest["asking"] => ({
  device: { code: null, message: "Living room", values: {} },
  client: { code: null, message: "Kodi on Linux", values: {} },
  address: null,
  identity:
    app === null
      ? null
      : {
          app,
          system: "linux",
          form: null,
          browser: null,
          inApp: null,
          maker: null,
          model: null,
          name: null,
        },
});

describe("isKodiAsking", () => {
  it("knows Kodi by the app it says it is", () => {
    expect(isKodiAsking(askingAs("kodi"))).toBe(true);
  });

  it("takes anything else, or a server that does not say, as one of Valence’s own TV apps", () => {
    expect(isKodiAsking(askingAs("tv"))).toBe(false);
    expect(isKodiAsking(askingAs(null))).toBe(false);
    expect(isKodiAsking(null)).toBe(false);
  });
});
