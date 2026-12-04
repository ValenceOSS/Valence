import { z } from 'zod';
import { SegmentKindSchema } from '@ValenceContracts/schemas/MediaSegment';
import { SegmentOriginSchema } from '@ValenceContracts/schemas/SegmentMarker';

const HeldSegmentSchema = z.object({
  kind: SegmentKindSchema,
  startSeconds: z.number().nonnegative(),
  endSeconds: z.number().nonnegative(),
  source: SegmentOriginSchema,
});

type HeldSegment = z.infer<typeof HeldSegmentSchema>;

export type { HeldSegment };

export { HeldSegmentSchema };
