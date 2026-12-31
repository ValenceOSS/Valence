import { describe, expect, it } from "vitest";
import { eventKey } from "@ValenceLabs/core/components/Dropdown/eventKey";

const press = (
  key: string,
  mods: Partial<{ metaKey: boolean; ctrlKey: boolean; altKey: boolean; shiftKey: boolean }> = {},
) => ({ key, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...mods });

describe("eventKey", () => {
  it("writes a key press as a shortcut", () => {
    expect(eventKey(press("S", { metaKey: true, altKey: true }))).toBe("mod+alt+s");
    expect(eventKey(press("k", { ctrlKey: true }))).toBe("mod+k");
  });

  it("only names shift on keys without a shifted letter", () => {
    expect(eventKey(press("S", { shiftKey: true }))).toBe("s");
    expect(eventKey(press("Enter", { shiftKey: true }))).toBe("shift+enter");
  });
});
