import { z } from 'zod';

const GIVE_UP_MOST = {
  metadataMinutes: 10_080,
  stalledMinutes: 43_200,
  slowMinutes: 129_600,
} as const;

const GiveUpRulesSchema = z.object({
  metadataMinutes: z.number().int().min(1).max(GIVE_UP_MOST.metadataMinutes).nullable(),
  stalledMinutes: z.number().int().min(1).max(GIVE_UP_MOST.stalledMinutes).nullable(),
  slowMinutes: z.number().int().min(1).max(GIVE_UP_MOST.slowMinutes).nullable(),
  refusesUnknownFiles: z.boolean(),
});

type GiveUpRules = z.infer<typeof GiveUpRulesSchema>;

const ClientGiveUpRulesSchema = GiveUpRulesSchema.partial();

const ClientGiveUpRulesDraftSchema = ClientGiveUpRulesSchema.strict();

type ClientGiveUpRules = z.infer<typeof ClientGiveUpRulesSchema>;

const GIVE_UP_DEFAULTS: GiveUpRules = {
  metadataMinutes: 60,
  stalledMinutes: 360,
  slowMinutes: 10_080,
  refusesUnknownFiles: true,
};

export type { ClientGiveUpRules, GiveUpRules };

export {
  ClientGiveUpRulesDraftSchema,
  ClientGiveUpRulesSchema,
  GIVE_UP_DEFAULTS,
  GIVE_UP_MOST,
  GiveUpRulesSchema,
};
