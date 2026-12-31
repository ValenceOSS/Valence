import { describe, expect, it } from "vitest";
import { iconData } from "@ValenceLabs/core/components/IconPicker/components/PickerGrid/iconData";

describe("iconData", () => {
  it("hands every icon over as if it were an emoji", async () => {
    const data = await iconData("en", {});
    expect(data.locale).toBe("en");
    expect(data.categories.at(-1)?.label).toBe("All icons");
    const first = data.emojis[0];
    expect(first?.label.charAt(0)).toBe(first?.label.charAt(0).toUpperCase());
    expect(first?.tags).toEqual(first?.emoji.split(" "));
  });
});
