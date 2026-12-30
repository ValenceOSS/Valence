import { z } from 'zod';
import { MessageSchema } from '@ValenceI18n/MessageSchema';
import { QualityStepIdSchema } from '@ValenceContracts/schemas/QualityStep';

const DOWNLOAD_STATES = ['queued', 'preparing', 'paused', 'ready', 'failed'] as const;

const DownloadStateSchema = z.enum(DOWNLOAD_STATES);

const DownloadQualitySchema = z.union([z.literal('original'), QualityStepIdSchema]);

const DownloadSchema = z.object({
  id: z.string().uuid(),
  mediaId: z.string().uuid(),
  seriesId: z.string().nullable(),
  seriesTitle: z.string().nullable(),
  title: z.string(),
  quality: DownloadQualitySchema,
  audioLanguages: z.array(z.string()),
  state: DownloadStateSchema,
  progress: z.number().min(0).max(1),
  bytesPerSecond: z.number().int().nonnegative().nullable(),
  secondsLeft: z.number().int().nonnegative().nullable().default(null),
  sizeBytes: z.number().int().nonnegative().nullable(),
  failure: MessageSchema.nullable(),
  askedFrom: z.string().nullable().default(null),
  askedAt: z.string().datetime(),
  readyAt: z.string().datetime().nullable(),
});

const DownloadListSchema = z.object({ downloads: z.array(DownloadSchema) });

const HoldingSchema = z.object({
  mediaId: z.string().uuid(),
  quality: DownloadQualitySchema,
  heldAt: z.string().datetime(),
});

const HoldingListSchema = z.object({ holdings: z.array(HoldingSchema) });

type DownloadQuality = z.infer<typeof DownloadQualitySchema>;
type Download = z.infer<typeof DownloadSchema>;
type Holding = z.infer<typeof HoldingSchema>;

export type { Download, DownloadQuality, Holding };

export {
  DOWNLOAD_STATES,
  DownloadListSchema,
  DownloadQualitySchema,
  DownloadSchema,
  DownloadStateSchema,
  HoldingListSchema,
  HoldingSchema,
};
