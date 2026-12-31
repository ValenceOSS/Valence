import { describe, expect, it, vi } from "vitest";
import { toastManager } from "@ValenceLabs/core/components/Toast/toastManager";
import { say } from "@ValenceLabs/core/components/Toast/say";

describe("say", () => {
  it("puts up a toast in its tone", () => {
    const add = vi.spyOn(toastManager("say-test"), "add");
    say("Library scanned", { where: "say-test" });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ title: "Library scanned", type: "info" }),
    );
  });
});
