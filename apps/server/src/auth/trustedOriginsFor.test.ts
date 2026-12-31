import { describe, expect, it } from "vitest";
import { trustedOriginsFor } from "@ValenceServer/auth/trustedOriginsFor";

const settingsSaying = (trustedOrigins: readonly string[]) => ({
  read: () => Promise.resolve({ trustedOrigins }),
});

describe("trustedOriginsFor", () => {
  it("answers both, rather than letting the stored settings hide the environment", async () => {
    const origins = await trustedOriginsFor({
      configured: ["http://localhost:5174"],
      port: 8420,
      settings: settingsSaying(["https://added.later"]),
    })();

    expect(origins).toContain("http://localhost:5174");
    expect(origins).toContain("https://added.later");
  });

  it("reads the settings afresh, so an addition is obeyed without a restart", async () => {
    const stored = ["https://first.example"];
    const origins = trustedOriginsFor({
      configured: [],
      port: 8420,
      settings: { read: () => Promise.resolve({ trustedOrigins: stored }) },
    });

    expect(await origins()).toContain("https://first.example");

    stored.push("https://second.example");

    expect(await origins()).toContain("https://second.example");
  });

  it("says each origin once, however many places named it", async () => {
    const origins = await trustedOriginsFor({
      configured: ["https://valence.example.com"],
      port: 8420,
      settings: settingsSaying(["https://valence.example.com"]),
    })();

    expect(origins.filter((one) => one === "https://valence.example.com")).toHaveLength(1);
  });

  it("always trusts the desktop client, whose origin nobody would think to configure", async () => {
    const answer = trustedOriginsFor({
      configured: [],
      port: 8420,
      settings: { read: () => Promise.resolve({ trustedOrigins: [] }) },
    });

    expect(await answer()).toContain("valence://app");
  });
});
