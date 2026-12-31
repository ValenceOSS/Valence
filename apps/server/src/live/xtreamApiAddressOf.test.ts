import { describe, expect, it } from "vitest";
import { xtreamApiAddressOf } from "@ValenceServer/live/xtreamApiAddressOf";

const LOGIN = { address: "http://line.example.com:8080", username: "some one", password: "p&ss" };

describe("xtreamApiAddressOf", () => {
  it("asks a page with the account, written so nothing in it breaks the address", () => {
    expect(xtreamApiAddressOf(LOGIN, "xmltv.php")).toBe(
      "http://line.example.com:8080/xmltv.php?username=some+one&password=p%26ss",
    );
  });

  it("asks the API for an action", () => {
    expect(xtreamApiAddressOf(LOGIN, "player_api.php", { action: "get_live_streams" })).toBe(
      "http://line.example.com:8080/player_api.php?username=some+one&password=p%26ss&action=get_live_streams",
    );
  });
});
