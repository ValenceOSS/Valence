import { describe, expect, it, vi } from "vitest";

vi.mock("electron", () => ({
  app: { getAppPath: () => "/an/app" },
  net: { fetch: vi.fn() },
  protocol: { registerSchemesAsPrivileged: vi.fn(), handle: vi.fn() },
}));

vi.mock("@ValenceDesktop/main/theServerAddress", () => ({ theServerAddress: () => "" }));

const { showTheApplication } = await import("@ValenceDesktop/main/showTheApplication");

const aWindow = () => ({
  loadURL: vi.fn<(address: string) => Promise<void>>(() => Promise.resolve()),
});

describe("showTheApplication", () => {
  it("opens this client, which draws Valence rather than fetching it as pages", async () => {
    const window = aWindow();

    await showTheApplication(window);

    expect(window.loadURL).toHaveBeenCalledWith("valence://app/");
  });
});
