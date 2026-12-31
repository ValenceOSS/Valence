import { describe, expect, it, vi } from "vitest";
import { toastManager } from "@ValenceLabs/core/components/Toast/toastManager";
import { working } from "@ValenceLabs/core/components/Toast/working";

describe("working", () => {
  it("puts up a toast in its tone", () => {
    const add = vi.spyOn(toastManager("working-test"), "add");
    working("Library scanned", { where: "working-test" });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Library scanned", type: "working" }),
    );
  });
});
