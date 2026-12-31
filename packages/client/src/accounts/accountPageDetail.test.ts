import { describe, expect, it } from "vitest";
import { accountPageDetail } from "@ValenceClient/accounts/accountPageDetail";

describe("accountPageDetail", () => {
  it("knows the pages the phone and the web name differently", () => {
    expect(accountPageDetail("playback")).toBe(accountPageDetail("watching"));
    expect(accountPageDetail("shares")).toBe(accountPageDetail("links"));
    expect(accountPageDetail("links")).toBe("Share links you’ve created");
  });

  it("says nothing for a page whose name says enough", () => {
    expect(accountPageDetail("discord")).toBeNull();
    expect(accountPageDetail("plugin:listenbrainz:settings")).toBeNull();
  });
});
