import { describe, expect, it, vi } from "vitest";
import { show } from "@ValenceLabs/core/components/Toast/show";
import { toastManager } from "@ValenceLabs/core/components/Toast/toastManager";

describe("show", () => {
  it("puts a toast up that closes on its own", () => {
    const add = vi.spyOn(toastManager("show-a"), "add");
    const id = show("worked", "Saved", { where: "show-a" });
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({
        id,
        title: "Saved",
        type: "worked",
        timeout: 5000,
        priority: "low",
      }),
    );
  });

  it("keeps a toast that is still working up until it is dismissed", () => {
    const add = vi.spyOn(toastManager("show-b"), "add");
    show("working", "Scanning", { where: "show-b", countdown: true });
    const given = add.mock.calls[0]?.[0];
    expect(given?.timeout).toBe(0);
    expect(given?.data?.countdown).toBeUndefined();
  });

  it("counts down when asked, in its own words", () => {
    const add = vi.spyOn(toastManager("show-c"), "add");
    show("failed", "Could not save", {
      where: "show-c",
      countdown: { lead: "Closing in" },
      tags: ["Library"],
      compact: true,
    });
    const given = add.mock.calls[0]?.[0];
    expect(given?.priority).toBe("high");
    expect(given?.data).toMatchObject({
      countdown: { seconds: 5, lead: "Closing in" },
      tags: ["Library"],
      compact: true,
    });
  });

  it("changes a toast that is still up instead of adding another", () => {
    const manager = toastManager("show-d");
    const update = vi.spyOn(manager, "update");
    const id = show("working", "Uploading", { where: "show-d", id: "upload" });
    show("worked", "Uploaded", { where: "show-d", id });
    expect(update).toHaveBeenCalledWith("upload", expect.objectContaining({ title: "Uploaded" }));
  });
});
