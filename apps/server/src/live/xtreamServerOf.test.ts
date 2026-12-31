import { describe, expect, it } from "vitest";
import { xtreamServerOf } from "@ValenceServer/live/xtreamServerOf";

describe("xtreamServerOf", () => {
  it("keeps the server as given, without a trailing slash", () => {
    expect(xtreamServerOf("http://line.example.com:8080")).toBe("http://line.example.com:8080");
    expect(xtreamServerOf(" http://line.example.com:8080/ ")).toBe("http://line.example.com:8080");
  });

  it("drops a page and the account from a pasted playlist link", () => {
    expect(
      xtreamServerOf(
        "http://line.example.com:8080/get.php?username=someone&password=secret&type=m3u_plus",
      ),
    ).toBe("http://line.example.com:8080");
    expect(xtreamServerOf("https://tv.example.com/panel/player_api.php?username=a")).toBe(
      "https://tv.example.com/panel",
    );
  });

  it("refuses what is no web address", () => {
    expect(xtreamServerOf("line.example.com")).toBeNull();
    expect(xtreamServerOf("rtsp://line.example.com")).toBeNull();
  });
});
