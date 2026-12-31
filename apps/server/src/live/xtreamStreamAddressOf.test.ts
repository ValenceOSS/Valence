import { describe, expect, it } from "vitest";
import { xtreamStreamAddressOf } from "@ValenceServer/live/xtreamStreamAddressOf";

describe("xtreamStreamAddressOf", () => {
  it("plays a channel as MPEG-TS under the account", () => {
    expect(
      xtreamStreamAddressOf(
        { address: "http://line.example.com:8080", username: "some/one", password: "p ss" },
        "10003",
      ),
    ).toBe("http://line.example.com:8080/live/some%2Fone/p%20ss/10003.ts");
  });

  it("asks for HLS where the source asks for it", () => {
    expect(
      xtreamStreamAddressOf(
        { address: "http://line.example.com", username: "someone", password: "secret" },
        "11",
        "hls",
      ),
    ).toBe("http://line.example.com/live/someone/secret/11.m3u8");
  });
});
