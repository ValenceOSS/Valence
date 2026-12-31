import { describe, expect, it } from "vitest";
import { xtreamChannelKeyOf } from "@ValenceServer/live/xtreamChannelKeyOf";

describe("xtreamChannelKeyOf", () => {
  it("knows a channel by its id at the provider, not by the account in its address", () => {
    expect(xtreamChannelKeyOf("http://a.example/live/u/old/10003.ts")).toBe("xtream:10003");
    expect(xtreamChannelKeyOf("http://b.example/live/u/new/10003.ts")).toBe("xtream:10003");
    expect(xtreamChannelKeyOf("http://a.example/live/u/p/10003")).toBe("xtream:10003");
  });
});
