import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { chooseFor } from "@ValenceClient/shell/choices/chooseFor";
import { whenChosen } from "@ValenceClient/shell/choices/whenChosen";
import { ACCENT } from "@ValenceClient/shell/choices/ACCENT";
import { TEXT_SIZE } from "@ValenceClient/shell/choices/TEXT_SIZE";

beforeEach(() => {
  installPlatform(aFakePlatform());
});

afterEach(() => {
  forgetPlatform();
});

describe("whenChosen", () => {
  it("tells a watcher only of the choice it watches", () => {
    const told = vi.fn();
    const stop = whenChosen(ACCENT, told);

    chooseFor(TEXT_SIZE, "large");
    chooseFor(ACCENT, "profile");
    stop();

    expect(told).toHaveBeenCalledOnce();
  });
});
