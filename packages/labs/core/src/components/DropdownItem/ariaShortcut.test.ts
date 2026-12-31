import { afterEach, describe, expect, it, vi } from "vitest";
import { ariaShortcut } from "@ValenceLabs/core/components/DropdownItem/ariaShortcut";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ariaShortcut", () => {
  it("names the command key Meta on Apple devices", () => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 15_3)" });
    expect(ariaShortcut("⌘⇧S")).toBe("Meta+Shift+S");
  });

  it("names it Control elsewhere", () => {
    vi.stubGlobal("navigator", { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)" });
    expect(ariaShortcut("⌘⌫")).toBe("Control+Backspace");
  });
});
