import { z } from 'zod';

const LIVE_GUIDE_OFFSET_SCOPES = ['channel', 'source', 'guide'] as const;

const MOST_GUIDE_OFFSET_MINUTES = 24 * 60;

const LiveGuideOffsetScopeSchema = z.enum(LIVE_GUIDE_OFFSET_SCOPES);

const LiveGuideOffsetChangeSchema = z.object({
  scope: LiveGuideOffsetScopeSchema,
  minutes: z.number().int().min(-MOST_GUIDE_OFFSET_MINUTES).max(MOST_GUIDE_OFFSET_MINUTES),
});

const LiveGuideOffsetAnswerSchema = z.object({ minutes: z.number().int() });

type LiveGuideOffsetScope = z.infer<typeof LiveGuideOffsetScopeSchema>;

type LiveGuideOffsetChange = z.infer<typeof LiveGuideOffsetChangeSchema>;

export type { LiveGuideOffsetChange, LiveGuideOffsetScope };

export {
  LIVE_GUIDE_OFFSET_SCOPES,
  LiveGuideOffsetAnswerSchema,
  LiveGuideOffsetChangeSchema,
  LiveGuideOffsetScopeSchema,
  MOST_GUIDE_OFFSET_MINUTES,
};
