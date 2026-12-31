import { z } from "zod";
import { measureSurface } from "@ValenceSDK/surface/measureSurface";
import { PlainTextSchema } from "@ValenceSDK/surface/PlainTextSchema";
import { SURFACE_LIMITS } from "@ValenceSDK/surface/SURFACE_LIMITS";
import { SurfaceBlockSchema } from "@ValenceSDK/surface/SurfaceBlockSchema";

const SurfaceSchema = z
  .object({
    title: PlainTextSchema(SURFACE_LIMITS.labelLength).optional(),
    blocks: z.array(SurfaceBlockSchema).max(200),
    redrawAfterSeconds: z
      .number()
      .int()
      .min(SURFACE_LIMITS.soonestRedrawSeconds)
      .max(SURFACE_LIMITS.latestRedrawSeconds)
      .optional(),
  })
  .superRefine((surface, context) => {
    const size = measureSurface(surface.blocks);

    if (size.blocks > SURFACE_LIMITS.blocks) {
      context.addIssue({
        code: "custom",
        message: `A surface holds at most ${SURFACE_LIMITS.blocks.toString()} blocks`,
      });
    }

    if (size.depth > SURFACE_LIMITS.depth) {
      context.addIssue({
        code: "custom",
        message: `Sections nest at most ${SURFACE_LIMITS.depth.toString()} deep`,
      });
    }
  });

type Surface = z.infer<typeof SurfaceSchema>;

export type { Surface };

export { SurfaceSchema };
