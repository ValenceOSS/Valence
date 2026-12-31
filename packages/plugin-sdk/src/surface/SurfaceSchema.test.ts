import { describe, expect, it } from "vitest";
import type { SurfaceBlock } from "@ValenceSDK/surface/SurfaceBlockSchema";
import { SURFACE_LIMITS } from "@ValenceSDK/surface/SURFACE_LIMITS";
import { SurfaceSchema } from "@ValenceSDK/surface/SurfaceSchema";

const nested = (depth: number): SurfaceBlock =>
  depth === 0 ? { type: "divider" } : { type: "section", children: [nested(depth - 1)] };

describe("SurfaceSchema", () => {
  it("takes a redraw within the soonest and latest a page may ask for", () => {
    expect(SurfaceSchema.parse({ blocks: [], redrawAfterSeconds: 10 }).redrawAfterSeconds).toBe(10);

    for (const seconds of [
      SURFACE_LIMITS.soonestRedrawSeconds - 1,
      SURFACE_LIMITS.latestRedrawSeconds + 1,
      7.5,
    ]) {
      expect(SurfaceSchema.safeParse({ blocks: [], redrawAfterSeconds: seconds }).success).toBe(
        false,
      );
    }
  });

  it("refuses sections nested deeper than a phone can draw", () => {
    const read = SurfaceSchema.safeParse({ blocks: [nested(SURFACE_LIMITS.depth + 1)] });

    expect(read.success ? [] : read.error.issues.map((issue) => issue.message)).toContain(
      `Sections nest at most ${SURFACE_LIMITS.depth.toString()} deep`,
    );
  });

  it("refuses more blocks than a surface may hold, counting rows", () => {
    const rows = Array.from({ length: 200 }, (_, at) => ({
      type: "row" as const,
      label: at.toString(),
    }));
    const read = SurfaceSchema.safeParse({
      blocks: [
        { type: "list", rows },
        { type: "list", rows },
      ],
    });

    expect(read.success ? [] : read.error.issues.map((issue) => issue.message)).toContain(
      `A surface holds at most ${SURFACE_LIMITS.blocks.toString()} blocks`,
    );
  });
});
