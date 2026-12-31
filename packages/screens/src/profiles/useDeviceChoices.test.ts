import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { chooseMotion, chosenMotion } from "@ValenceClient/shell/motion";
import { chooseTheme, chosenTheme } from "@ValenceClient/shell/theme";
import { readPlaybackPreferences } from "@ValenceScreens/playback/playbackPreferences";
import { readDeviceChoices } from "@ValenceScreens/profiles/readDeviceChoices";
import { useDeviceChoices } from "@ValenceScreens/profiles/useDeviceChoices";

afterEach(() => {
  window.localStorage.clear();
});

describe("useDeviceChoices", () => {
  it("starts from what this device has chosen", () => {
    chooseTheme("dark");

    const { result } = renderHook(() => useDeviceChoices());

    expect(result.current.choices).toEqual(readDeviceChoices());
    expect(result.current.choices.theme).toBe("dark");
  });

  it("keeps a change on this device the moment it is made, and shows it", () => {
    const { result } = renderHook(() => useDeviceChoices());

    act(() => {
      result.current.change({ theme: "light", connections: 1 });
    });

    expect(chosenTheme()).toBe("light");
    expect(readPlaybackPreferences().connections).toBe(1);
    expect(result.current.choices).toMatchObject({ theme: "light", connections: 1 });
  });

  it("leaves alone what was chosen elsewhere since it started, and shows that too", () => {
    const { result } = renderHook(() => useDeviceChoices());

    chooseMotion("reduced");

    act(() => {
      result.current.change({ theme: "dark" });
    });

    expect(chosenMotion()).toBe("reduced");
    expect(result.current.choices).toMatchObject({ theme: "dark", motion: "reduced" });
  });
});
