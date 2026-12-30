import { Film, Folder } from "@keyline-icons/react/fill";
import { describe, expect, it } from "vitest";
import { fileKindGlyph } from "./fileKindGlyph";

describe("fileKindGlyph", () => {
  it("draws each kind with its own icon", () => {
    expect(fileKindGlyph("folder")).toBe(Folder);
    expect(fileKindGlyph("video")).toBe(Film);
  });
});
