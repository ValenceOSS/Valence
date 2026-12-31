import { describe, expect, it } from "vitest";
import { bitrateOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/FolderView/components/FileDetails/bitrateOf";

describe("bitrateOf", () => {
  it("says a fast stream in megabits, to a tenth", () => {
    expect(bitrateOf(18_400)).toBe("18.4 Mbps");
    expect(bitrateOf(1000)).toBe("1.0 Mbps");
  });
});
