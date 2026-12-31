import { act, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHookInACache } from "@ValenceClient/testing/renderHookInACache";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { forgetPlatform, installPlatform } from "@ValenceClient/platform/installPlatform";
import { chooseFor } from "@ValenceClient/shell/choices/chooseFor";
import { ACCENT } from "@ValenceClient/shell/choices/ACCENT";
import { TEXT_SIZE } from "@ValenceClient/shell/choices/TEXT_SIZE";
import { applyLook } from "@ValenceScreens/look/applyLook";
import { useAppliedLook } from "@ValenceScreens/look/useAppliedLook";

const fetchProfileList = vi.hoisted(() => vi.fn());

vi.mock("@ValenceClient/profiles/fetchProfileList", () => ({ fetchProfileList }));

beforeEach(() => {
  installPlatform(aFakePlatform());
  fetchProfileList.mockResolvedValue({
    profiles: [aViewerProfile({ colour: "#3ac47d" })],
    chosenProfileId: "profile-1",
  });
});

afterEach(() => {
  applyLook({ textSize: "default", transparency: "system", accent: null });
  forgetPlatform();
});

describe("useAppliedLook", () => {
  it("draws the text size this device chose, and follows a new choice", () => {
    chooseFor(TEXT_SIZE, "large");

    renderHookInACache(() => {
      useAppliedLook();
    });

    expect(document.documentElement.dataset["textSize"]).toBe("large");

    act(() => {
      chooseFor(TEXT_SIZE, "default");
    });

    expect(document.documentElement.dataset["textSize"]).toBeUndefined();
  });

  it("makes the watching profile’s colour the accent once that is asked for", async () => {
    renderHookInACache(() => {
      useAppliedLook();
    });

    expect(document.getElementById("valence-profile-accent")).toBeNull();
    expect(fetchProfileList).not.toHaveBeenCalled();

    act(() => {
      chooseFor(ACCENT, "profile");
    });

    await waitFor(() => {
      expect(document.getElementById("valence-profile-accent")?.textContent).toContain("#3ac47d");
    });
  });
});
