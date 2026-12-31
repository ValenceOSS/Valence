import { describe, expect, it } from "vitest";
import { poTextOf } from "@ValenceKodi/poTextOf";

describe("poTextOf", () => {
  it("quotes text, escaping backslashes, quotes and new lines", () => {
    expect(poTextOf('Say "hi"\\\nthen go')).toBe(String.raw`"Say \"hi\"\\\nthen go"`);
  });
});
