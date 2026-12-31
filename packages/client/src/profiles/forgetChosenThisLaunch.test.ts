import { beforeEach, describe, expect, it } from "vitest";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { forgetChosenThisLaunch } from "@ValenceClient/profiles/forgetChosenThisLaunch";
import { hasChosenThisLaunch } from "@ValenceClient/profiles/hasChosenThisLaunch";
import { noteChosenThisLaunch } from "@ValenceClient/profiles/noteChosenThisLaunch";

beforeEach(() => {
  installPlatform(aFakePlatform({ thisLaunch: aFakePlatform().store }));
});

describe("forgetChosenThisLaunch", () => {
  it("forgets that anybody chose, so the app asks again", () => {
    noteChosenThisLaunch("acc-1");
    forgetChosenThisLaunch();

    expect(hasChosenThisLaunch("acc-1")).toBe(false);
  });
});
