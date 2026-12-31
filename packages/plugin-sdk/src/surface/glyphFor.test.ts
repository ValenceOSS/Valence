import { describe, expect, it } from "vitest";
import { ICON_NAMES } from "@ValenceSDK/surface/ICON_NAMES";
import { glyphFor } from "@ValenceSDK/surface/glyphFor";
import type { IconGlyphName } from "@ValenceSDK/surface/ICON_GLYPHS";

const SET: Readonly<Record<IconGlyphName, string>> = {
  CircleAlert: "CircleAlert",
  Book: "Book",
  Check: "Check",
  Clock: "Clock",
  Download: "Download",
  Film: "Film",
  Heart: "Heart",
  Info: "Info",
  Link: "Link",
  List: "List",
  MusicNote: "MusicNote",
  Play: "Play",
  Plus: "Plus",
  RefreshCw: "RefreshCw",
  Search: "Search",
  Settings: "Settings",
  Star: "Star",
  Bin: "Bin",
  Monitor: "Monitor",
  Upload: "Upload",
  CircleUser: "CircleUser",
  X: "X",
};

describe("glyphFor", () => {
  it("has a picture for every icon a plugin may ask for", () => {
    expect(ICON_NAMES.map((name) => glyphFor(SET, name)).every((drawn) => drawn !== "")).toBe(true);
  });
});
