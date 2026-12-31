import { describe, expect, it } from "vitest";
import { splashscreenAddress } from "@ValenceServer/splashscreen/splashscreenAddress";

describe("splashscreenAddress", () => {
  it("points at the route the picture is served from", () => {
    expect(splashscreenAddress("splashscreen-a.jpg")).toBe(
      "/api/splashscreen?v=splashscreen-a.jpg",
    );
  });

  it("keeps an awkward name from breaking the address", () => {
    expect(splashscreenAddress("a b&c.jpg")).toBe("/api/splashscreen?v=a%20b%26c.jpg");
  });
});
