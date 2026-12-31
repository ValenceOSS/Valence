import { EventEmitter } from "node:events";
import { describe, expect, it, vi } from "vitest";
import { forgetTheLastInstall } from "@ValenceDesktop/main/forgetTheLastInstall";

describe("forgetTheLastInstall", () => {
  it("drops what each install attempt added, and keeps what was listening before the first", () => {
    const updater = new EventEmitter();
    const noteItIsReady = vi.fn();
    const quit = vi.fn();

    updater.on("update-downloaded", noteItIsReady);

    const forget = forgetTheLastInstall(updater);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      forget();
      updater.on("update-downloaded", () => {
        quit();
      });
    }

    updater.emit("update-downloaded");

    expect(noteItIsReady).toHaveBeenCalledOnce();
    expect(quit).toHaveBeenCalledOnce();
  });
});
