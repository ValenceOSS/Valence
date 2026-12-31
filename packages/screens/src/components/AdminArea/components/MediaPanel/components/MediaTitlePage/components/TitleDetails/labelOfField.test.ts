import { describe, expect, it } from "vitest";
import { labelOfField } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/TitleDetails/labelOfField";

describe("labelOfField", () => {
  it("names a field for the kind of title it belongs to", () => {
    expect(labelOfField("title", "film")).toBe("Title");
    expect(labelOfField("title", "season")).toBe("Name");
    expect(labelOfField("releaseDate", "film")).toBe("Release date");
    expect(labelOfField("releaseDate", "show")).toBe("First aired");
    expect(labelOfField("releaseDate", "episode")).toBe("Air date");
  });
});
