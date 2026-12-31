import { afterEach, describe, expect, it, vi } from "vitest";
import { chooseNotificationPreference } from "@ValenceClient/notifications/chooseNotificationPreference";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("chooseNotificationPreference", () => {
  it("puts the choice to the server and says it was kept", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));

    vi.stubGlobal("fetch", fetchMock);

    await expect(
      chooseNotificationPreference({ event: "media.added", inApp: false, push: false }),
    ).resolves.toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/notifications/preferences",
      expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ event: "media.added", inApp: false, push: false }),
      }),
    );
  });

  it("says so when the server would not keep it", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response("{}", { status: 500 }))),
    );

    await expect(
      chooseNotificationPreference({ event: "media.added", inApp: true, push: true }),
    ).resolves.toBe(false);
  });
});
