import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { recentServerNames } from "@ValenceClient/session/recentServerNames";
import { rememberServerAddress } from "@ValenceClient/session/serverAddress";
import { nameTheChosenServer } from "@ValenceClient/session/nameTheChosenServer";

const NEARBY = [{ name: "Valence on studio (8431)", address: "http://192.168.1.36:8431" }];

describe("nameTheChosenServer", () => {
  beforeEach(() => {
    installPlatform(aFakePlatform());
  });

  afterEach(() => {
    forgetPlatform();
  });

  it("keeps the name a server was heard by, less its port, without asking it anything", () => {
    const readBrand = vi.fn(() => Promise.resolve({ name: "Home Cinema", logo: null }));

    nameTheChosenServer("http://192.168.1.36:8431", NEARBY, readBrand);

    expect(recentServerNames().get("http://192.168.1.36:8431")).toBe("Valence on studio");
    expect(readBrand).not.toHaveBeenCalled();
  });

  it("asks a server typed in for its brand, and keeps that", async () => {
    rememberServerAddress("https://valence.example.com");
    nameTheChosenServer("https://valence.example.com", NEARBY, () =>
      Promise.resolve({ name: "Home Cinema", logo: null }),
    );

    await vi.waitFor(() => {
      expect(recentServerNames().get("https://valence.example.com")).toBe("Home Cinema");
    });
  });

  it("keeps no brand that answers after its server has left the servers used before", async () => {
    let answer: (brand: { name: string; logo: null }) => void = () => undefined;

    nameTheChosenServer(
      "https://valence.example.com",
      NEARBY,
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    answer({ name: "Home Cinema", logo: null });

    await Promise.resolve();
    await Promise.resolve();

    expect(recentServerNames().has("https://valence.example.com")).toBe(false);
  });
});
