import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import {
  forgetPlatform,
  installPlatform,
  platformInUse,
} from "@ValenceClient/platform/installPlatform";
import { chooseFor } from "@ValenceClient/shell/choices/chooseFor";
import { chosenOf } from "@ValenceClient/shell/choices/chosenOf";
import { whenChosen } from "@ValenceClient/shell/choices/whenChosen";
import { TEXT_SIZE } from "@ValenceClient/shell/choices/TEXT_SIZE";

beforeEach(() => {
  installPlatform(aFakePlatform());
});

afterEach(() => {
  forgetPlatform();
});

describe("chooseFor", () => {
  it("remembers an answer, which is then what was chosen", () => {
    chooseFor(TEXT_SIZE, "large");

    expect(chosenOf(TEXT_SIZE)).toBe("large");
    expect(platformInUse().store.read(TEXT_SIZE.key)).toBe("large");
  });

  it("remembers the fallback as nothing at all", () => {
    chooseFor(TEXT_SIZE, "large");
    chooseFor(TEXT_SIZE, "default");

    expect(platformInUse().store.read(TEXT_SIZE.key)).toBeNull();
    expect(chosenOf(TEXT_SIZE)).toBe("default");
  });

  it("reads an answer that is not one of the choice’s as the fallback", () => {
    chooseFor(TEXT_SIZE, "enormous");

    expect(chosenOf(TEXT_SIZE)).toBe("default");
  });

  it("tells whoever is watching, until they stop", () => {
    const told = vi.fn();
    const stop = whenChosen(TEXT_SIZE, told);

    chooseFor(TEXT_SIZE, "small");
    stop();
    chooseFor(TEXT_SIZE, "large");

    expect(told).toHaveBeenCalledOnce();
  });
});
