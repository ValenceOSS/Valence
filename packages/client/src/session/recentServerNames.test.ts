import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { SERVER_NAMES_KEY } from "@ValenceClient/session/SERVER_NAMES_KEY";
import { recentServerNames } from "@ValenceClient/session/recentServerNames";

describe("recentServerNames", () => {
  let platform = aFakePlatform();

  beforeEach(() => {
    platform = aFakePlatform();
    installPlatform(platform);
  });

  afterEach(() => {
    forgetPlatform();
  });

  it("knows no names where none were kept, or what was kept cannot be read", () => {
    expect(recentServerNames().size).toBe(0);

    platform.store.write(SERVER_NAMES_KEY, "not json");

    expect(recentServerNames().size).toBe(0);
  });
});
