import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import {
  forgetPlatform,
  installPlatform,
  platformInUse,
} from "@ValenceClient/platform/installPlatform";
import { SERVER_NAMES_KEY } from "@ValenceClient/session/SERVER_NAMES_KEY";
import { heldServerNames } from "@ValenceClient/session/heldServerNames";

describe("heldServerNames", () => {
  beforeEach(() => {
    installPlatform(aFakePlatform());
  });

  afterEach(() => {
    forgetPlatform();
  });

  it("reads the names kept for each server", () => {
    platformInUse().store.write(
      SERVER_NAMES_KEY,
      JSON.stringify({ "http://localhost:8431": { name: "Home Cinema", isHeard: false } }),
    );

    expect(heldServerNames()).toStrictEqual({
      "http://localhost:8431": { name: "Home Cinema", isHeard: false },
    });
  });

  it("knows none where nothing was kept, or what was kept cannot be read", () => {
    expect(heldServerNames()).toStrictEqual({});

    platformInUse().store.write(SERVER_NAMES_KEY, "{not json");
    expect(heldServerNames()).toStrictEqual({});

    platformInUse().store.write(SERVER_NAMES_KEY, JSON.stringify({ "http://a": { name: 4 } }));
    expect(heldServerNames()).toStrictEqual({});
  });
});
