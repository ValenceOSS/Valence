import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useSiteTheme } from "@ValenceLabs/core/functions/useSiteTheme";

const listeners = new Set<() => void>();

const systemIs = (isDark: boolean) => {
  vi.stubGlobal("matchMedia", () => ({
    matches: isDark,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  }));
};

describe("useSiteTheme", () => {
  afterEach(() => {
    document.documentElement.removeAttribute("data-theme");
    vi.unstubAllGlobals();
    listeners.clear();
  });

  it("reads the theme chosen on the page", () => {
    systemIs(true);
    document.documentElement.setAttribute("data-theme", "light");

    const { result, unmount } = renderHook(() => useSiteTheme());

    expect(result.current).toBe("light");

    unmount();
  });

  it("follows the system's theme where none is chosen", () => {
    systemIs(false);

    const { result } = renderHook(() => useSiteTheme());

    expect(result.current).toBe("light");
  });

  it("follows the system as it changes", () => {
    systemIs(false);

    const { result } = renderHook(() => useSiteTheme());

    systemIs(true);
    act(() => {
      for (const listener of listeners) {
        listener();
      }
    });

    expect(result.current).toBe("dark");
  });

  it("is drawn dark where the browser cannot say what the system prefers", () => {
    vi.stubGlobal("matchMedia", undefined);

    const { result } = renderHook(() => useSiteTheme());

    expect(result.current).toBe("dark");
  });
});
