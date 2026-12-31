import { describe, expect, it } from "vitest";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { isOnJellyfin } from "@ValenceClient/jellyfin/isOnJellyfin";
import { recogniseJellyfinAt } from "@ValenceClient/jellyfin/recogniseJellyfinAt";
import { aFakeJellyfin } from "@ValenceClient/jellyfin/testing/aFakeJellyfin";
import { aFakeStore } from "@ValenceClient/jellyfin/testing/aFakeStore";

describe("isOnJellyfin", () => {
  it("says whether the server the app is pointed at is a Jellyfin one", async () => {
    const jellyfin = aFakeJellyfin();

    installPlatform(aFakePlatform({ store: aFakeStore(), serverAddress: () => jellyfin.address }));

    expect(isOnJellyfin()).toBe(false);

    await recogniseJellyfinAt(jellyfin.address, (url) => jellyfin.send(url));

    expect(isOnJellyfin()).toBe(true);
  });
});
