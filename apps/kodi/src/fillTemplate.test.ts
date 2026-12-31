import { describe, expect, it } from "vitest";
import { fillTemplate } from "@ValenceKodi/fillTemplate";

describe("fillTemplate", () => {
  it("fills every name, each time it appears", () => {
    expect(
      fillTemplate(
        '<addon version="{{version}}">{{version}} {{kodi.quality}}</addon>',
        new Map([
          ["version", "1.2.3"],
          ["kodi.quality", "30015"],
        ]),
      ),
    ).toBe('<addon version="1.2.3">1.2.3 30015</addon>');
  });

  it("fails the build on a name nothing fills", () => {
    expect(() => fillTemplate("{{versoin}}", new Map([["version", "1"]]))).toThrow("{{versoin}}");
  });
});
