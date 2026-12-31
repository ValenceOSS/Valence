import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { chooseFor } from "@ValenceClient/shell/choices/chooseFor";
import { useStoredChoice } from "@ValenceClient/shell/choices/useStoredChoice";
import { TEXT_SIZE } from "@ValenceClient/shell/choices/TEXT_SIZE";

beforeEach(() => {
  installPlatform(aFakePlatform());
});

afterEach(() => {
  forgetPlatform();
});

describe("useStoredChoice", () => {
  it("answers what was chosen, and follows it as it is chosen anew", () => {
    const { result } = renderHook(() => useStoredChoice(TEXT_SIZE));

    expect(result.current).toBe("default");

    act(() => {
      chooseFor(TEXT_SIZE, "small");
    });

    expect(result.current).toBe("small");
  });
});
