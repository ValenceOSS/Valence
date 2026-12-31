import { describe, expect, it, vi } from "vitest";
import { during } from "@ValenceLabs/core/components/Toast/during";
import { toastManager } from "@ValenceLabs/core/components/Toast/toastManager";

describe("during", () => {
  it("turns the working toast into how it went", async () => {
    const manager = toastManager("during-a");
    const update = vi.spyOn(manager, "update");
    const value = await during("Saving", Promise.resolve(3), (n) => ({ worked: `Saved ${n}` }), {
      where: "during-a",
    });
    expect(value).toBe(3);
    expect(update).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ title: "Saved 3", type: "worked" }),
    );
  });

  it("says a refusal as a failure", async () => {
    const update = vi.spyOn(toastManager("during-b"), "update");
    await during("Saving", Promise.resolve(0), () => ({ failed: "Nothing saved" }), {
      where: "during-b",
    });
    expect(update).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ title: "Nothing saved", type: "failed" }),
    );
  });

  it("says what went wrong and passes the error on", async () => {
    const update = vi.spyOn(toastManager(), "update");
    await expect(
      during("Saving", Promise.reject(new Error("Disk full")), () => ({ worked: "Saved" })),
    ).rejects.toThrow("Disk full");
    expect(update).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ title: "Disk full" }),
    );
  });

  it("falls back to its own words when the error has none", async () => {
    const update = vi.spyOn(toastManager(), "update");
    await expect(
      during("Saving", Promise.reject(new Error("")), () => ({ worked: "Saved" })),
    ).rejects.toThrow();
    expect(update).toHaveBeenCalled();
  });
});
