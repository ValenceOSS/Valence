import { z } from 'zod';
import { SegmentKindSchema } from '@ValenceContracts/schemas/MediaSegment';

const SEGMENT_ORIGINS = ['manual', 'imported', 'chapter', 'fingerprint'] as const;

const SegmentOriginSchema = z.enum(SEGMENT_ORIGINS);

const DETECTED_ORIGINS = ['imported', 'chapter', 'fingerprint'] as const;

const DetectedOriginSchema = z.enum(DETECTED_ORIGINS);

const SegmentSpanSchema = z
  .object({
    startSeconds: z.number().nonnegative(),
    endSeconds: z.number().positive(),
  })
  .refine((span) => span.endSeconds > span.startSeconds);

const SegmentMarkerSchema = z.object({
  kind: SegmentKindSchema,
  detected: z
    .object({
      startSeconds: z.number().nonnegative(),
      endSeconds: z.number().nonnegative(),
      origin: DetectedOriginSchema,
    })
    .nullable(),
  manual: z
    .object({
      startSeconds: z.number().nonnegative(),
      endSeconds: z.number().nonnegative(),
    })
    .nullable(),
  isTurnedOff: z.boolean(),
});

const SegmentMarkerListSchema = z.object({
  markers: z.array(SegmentMarkerSchema),
  files: z.number().int().nonnegative().default(1),
});

const SetSegmentMarkerSchema = z.object({
  span: SegmentSpanSchema.nullable(),
  isWholeSeason: z.boolean().default(false),
});

type SegmentOrigin = z.infer<typeof SegmentOriginSchema>;
type DetectedOrigin = z.infer<typeof DetectedOriginSchema>;
type SegmentSpan = z.infer<typeof SegmentSpanSchema>;
type SegmentMarker = z.infer<typeof SegmentMarkerSchema>;
type SegmentMarkerList = z.infer<typeof SegmentMarkerListSchema>;
type SetSegmentMarker = z.input<typeof SetSegmentMarkerSchema>;

export type {
  DetectedOrigin,
  SegmentMarker,
  SegmentMarkerList,
  SegmentOrigin,
  SegmentSpan,
  SetSegmentMarker,
};

export {
  DETECTED_ORIGINS,
  DetectedOriginSchema,
  SEGMENT_ORIGINS,
  SegmentMarkerListSchema,
  SegmentMarkerSchema,
  SegmentOriginSchema,
  SegmentSpanSchema,
  SetSegmentMarkerSchema,
};
