import { describe, expect, it, vi } from "vitest";
import { createAlbumWarmer } from "@ValenceServer/music/warming/createAlbumWarmer";

describe("createAlbumWarmer", () => {
  it("reads each album shown ahead, one at a time and once each", async () => {
    const order: string[] = [];
    let reading = 0;
    let mostAtOnce = 0;
    const warmUp = createAlbumWarmer({
      shown: () => Promise.resolve(["new-1", "apple:7", "new-1"]),
      warm: async (id) => {
        reading += 1;
        mostAtOnce = Math.max(mostAtOnce, reading);
        order.push(id);
        await new Promise((resolve) => setTimeout(resolve, 0));
        reading -= 1;

        return true;
      },
    });

    expect(await warmUp()).toBe("warmed");
    expect(order).toEqual(["new-1", "apple:7"]);
    expect(mostAtOnce).toBe(1);
  });

  it("leaves an album it could not read for next time and carries on, saying it stopped", async () => {
    const warm = vi.fn((id: string) => Promise.resolve(id !== "busy"));
    const warmUp = createAlbumWarmer({
      shown: () => Promise.resolve(["one", "busy", "three"]),
      warm,
    });

    expect(await warmUp()).toBe("stopped");
    expect(warm).toHaveBeenCalledTimes(3);
  });

  it("stops after three albums in a row it could not read", async () => {
    const warm = vi.fn((id: string) => Promise.resolve(!id.startsWith("busy")));
    const warmUp = createAlbumWarmer({
      shown: () => Promise.resolve(["busy-1", "one", "busy-2", "busy-3", "busy-4", "two"]),
      warm,
    });

    expect(await warmUp()).toBe("stopped");
    expect(warm).toHaveBeenCalledTimes(5);
  });

  it("does not start again while it is still reading", async () => {
    let finish = () => {};
    const warmUp = createAlbumWarmer({
      shown: () => Promise.resolve(["one"]),
      warm: () =>
        new Promise<boolean>((resolve) => {
          finish = () => {
            resolve(true);
          };
        }),
    });

    const first = warmUp();

    expect(await warmUp()).toBe("alreadyWarming");

    await new Promise((resolve) => setTimeout(resolve, 0));
    finish();

    expect(await first).toBe("warmed");
  });

  it("can run again once it has finished, even where reading what is shown failed", async () => {
    const warmUp = createAlbumWarmer({
      shown: vi
        .fn<() => Promise<readonly string[]>>()
        .mockRejectedValueOnce(new Error("down"))
        .mockResolvedValue(["one"]),
      warm: () => Promise.resolve(true),
    });

    await expect(warmUp()).rejects.toThrow("down");
    expect(await warmUp()).toBe("warmed");
  });
});
