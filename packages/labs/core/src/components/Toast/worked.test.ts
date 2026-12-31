import { describe, expect, it, vi } from "vitest";
import { toastManager } from "@ValenceLabs/core/components/Toast/toastManager";
import { worked } from "@ValenceLabs/core/components/Toast/worked";

describe("worked", () => {
  it("puts up a toast in its tone", () => {
    const add = vi.spyOn(toastManager("worked-test"), "add");
    worked("Library scanned", { where: "worked-test" });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Library scanned", type: "worked" }),
    );
  });
});
