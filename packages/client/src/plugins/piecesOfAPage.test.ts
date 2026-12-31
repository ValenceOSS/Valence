import { describe, expect, it } from "vitest";
import { piecesOfAPage } from "@ValenceClient/plugins/piecesOfAPage";
import type { SurfaceBlock } from "@ValenceSDK/surface/SurfaceBlockSchema";

const INTRO: SurfaceBlock = { type: "text", text: "Intro" };
const MORE: SurfaceBlock = { type: "text", text: "More" };
const LISTS: SurfaceBlock = { type: "section", title: "Your lists", children: [] };
const IMPORT: SurfaceBlock = { type: "section", title: "Import", children: [] };

describe("piecesOfAPage", () => {
  it("keeps each section apart, and the blocks between them together", () => {
    expect(piecesOfAPage([INTRO, MORE, LISTS, IMPORT, INTRO])).toEqual([
      { kind: "loose", blocks: [INTRO, MORE] },
      { kind: "section", section: LISTS },
      { kind: "section", section: IMPORT },
      { kind: "loose", blocks: [INTRO] },
    ]);
  });

  it("has no pieces for an empty page", () => {
    expect(piecesOfAPage([])).toEqual([]);
  });
});
