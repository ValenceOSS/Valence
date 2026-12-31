import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { recentServerNames } from "@ValenceClient/session/recentServerNames";
import { rememberServerName } from "@ValenceClient/session/rememberServerName";

describe("rememberServerName", () => {
  beforeEach(() => {
    installPlatform(aFakePlatform());
  });

  afterEach(() => {
    forgetPlatform();
  });

  it("keeps the name a server was heard by, and its brand where it was typed in", () => {
    rememberServerName("http://192.168.1.36:8433", "Home Cinema on studio (8433)", true);
    rememberServerName("https://valence.example.com", "Home Cinema", false);
    rememberServerName("http://localhost:8431", null, false);

    expect(recentServerNames()).toStrictEqual(
      new Map([
        ["http://192.168.1.36:8433", "Home Cinema on studio (8433)"],
        ["https://valence.example.com", "Home Cinema"],
        ["http://localhost:8431", null],
      ]),
    );
  });

  it("never lets a brand take the place of a name heard on the network", () => {
    rememberServerName("http://192.168.1.36:8433", "Valence on studio (8433)", true);
    rememberServerName("http://192.168.1.36:8433", "Home Cinema", false);

    expect(recentServerNames().get("http://192.168.1.36:8433")).toBe("Valence on studio (8433)");

    rememberServerName("http://192.168.1.36:8433", "Home Cinema on studio (8433)", true);

    expect(recentServerNames().get("http://192.168.1.36:8433")).toBe(
      "Home Cinema on studio (8433)",
    );
  });
});
