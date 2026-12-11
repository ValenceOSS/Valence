import { z } from 'zod';

const COVER_SHAPES = ['square', 'book'] as const;

const CoverShapeSchema = z.enum(COVER_SHAPES);

type CoverShape = z.infer<typeof CoverShapeSchema>;

export type { CoverShape };

export { COVER_SHAPES, CoverShapeSchema };
