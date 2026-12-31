import { describe, expect, it, vi } from "vitest";
import { toastManager } from "@ValenceLabs/core/components/Toast/toastManager";
import { failed } from "@ValenceLabs/core/components/Toast/failed";

describe("failed", () => {
  it("puts up a toast in its tone", () => {
    const add = vi.spyOn(toastManager("failed-test"), "add");
    failed("Library scanned", { where: "failed-test" });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Library scanned", type: "failed" }),
    );
  });
});
