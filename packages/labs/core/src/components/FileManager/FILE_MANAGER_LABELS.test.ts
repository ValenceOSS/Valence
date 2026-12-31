import { describe, expect, it } from "vitest";
import { FILE_MANAGER_LABELS } from "@ValenceLabs/core/components/FileManager/FILE_MANAGER_LABELS";

describe("FILE_MANAGER_LABELS", () => {
  it("counts a selection in words", () => {
    expect(FILE_MANAGER_LABELS.selected(1)).toBe("1 item selected");
    expect(FILE_MANAGER_LABELS.selected(3)).toBe("3 items selected");
    expect(FILE_MANAGER_LABELS.actionsFor("Heat")).toBe("Actions for Heat");
  });
});
