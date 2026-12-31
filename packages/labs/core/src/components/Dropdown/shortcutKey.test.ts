import { describe, expect, it } from "vitest";
import { shortcutKey } from "@ValenceLabs/core/components/Dropdown/shortcutKey";

describe("shortcutKey", () => {
  it("writes symbols as key names", () => {
    expect(shortcutKey("⌘⇧S")).toBe("mod+shift+s");
    expect(shortcutKey("⌥⌫")).toBe("alt+backspace");
  });
});
