import { z } from 'zod';

const GIVE_UP_MOST = {
  metadataMinutes: 10_080,
  stalledHours: 720,
  slowHours: 2160,
} as const;

const GiveUpRulesSchema = z.object({
  metadataMinutes: z.number().int().min(1).max(GIVE_UP_MOST.metadataMinutes).nullable(),
  stalledHours: z.number().int().min(1).max(GIVE_UP_MOST.stalledHours).nullable(),
  slowHours: z.number().int().min(1).max(GIVE_UP_MOST.slowHours).nullable(),
  refusesUnknownFiles: z.boolean(),
});

type GiveUpRules = z.infer<typeof GiveUpRulesSchema>;

const ClientGiveUpRulesSchema = GiveUpRulesSchema.partial();

type ClientGiveUpRules = z.infer<typeof ClientGiveUpRulesSchema>;

const GIVE_UP_DEFAULTS: GiveUpRules = {
  metadataMinutes: 60,
  stalledHours: 6,
  slowHours: 168,
  refusesUnknownFiles: true,
};

export type { ClientGiveUpRules, GiveUpRules };

export { ClientGiveUpRulesSchema, GIVE_UP_DEFAULTS, GIVE_UP_MOST, GiveUpRulesSchema };
