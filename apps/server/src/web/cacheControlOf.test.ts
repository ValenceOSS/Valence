import { describe, expect, it } from "vitest";
import { cacheControlOf } from "@ValenceServer/web/cacheControlOf";

describe("cacheControlOf", () => {
  it("keeps the web app’s hashed files for good", () => {
    expect(cacheControlOf("/assets/index-DtQv4b0L.js", "text/javascript; charset=utf-8")).toBe(
      "public, max-age=31536000, immutable",
    );
  });

  it("keeps the television layout’s hashed files for good", () => {
    expect(cacheControlOf("/tv/_expo/static/js/web/index-60f6.js", "text/javascript")).toBe(
      "public, max-age=31536000, immutable",
    );
  });

  it("has a page asked for again every time, whatever address it was opened at", () => {
    expect(cacheControlOf("/", "text/html; charset=utf-8")).toBe("no-cache");
    expect(cacheControlOf("/library/films", "text/html; charset=utf-8")).toBe("no-cache");
  });

  it("has the page asked for again where it was sent in place of a missing hashed file", () => {
    expect(cacheControlOf("/assets/missing", "text/html; charset=utf-8")).toBe("no-cache");
  });

  it("leaves anything else to the browser", () => {
    expect(cacheControlOf("/icon.png", "image/png")).toBeNull();
    expect(cacheControlOf("/robots.txt", null)).toBeNull();
  });
});
