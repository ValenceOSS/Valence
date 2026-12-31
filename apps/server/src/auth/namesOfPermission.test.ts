import { describe, expect, it } from "vitest";
import { namesOfPermission } from "@ValenceServer/auth/namesOfPermission";

describe("namesOfPermission", () => {
  it("names its own name first, then every retired one that became it", () => {
    expect(namesOfPermission("media.override")).toStrictEqual([
      "media.override",
      "media.rescan",
      "media.artwork",
      "media.hide",
    ]);
  });

  it("names only the retired names that became that permission", () => {
    expect(namesOfPermission("server.settings")).toStrictEqual([
      "server.settings",
      "server.webhooks",
    ]);
  });
});
