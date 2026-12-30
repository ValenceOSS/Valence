import { z } from 'zod';
import { MessageValuesSchema } from '@ValenceI18n/MessageSchema';

const RefusalSchema = z.object({
  error: z.string(),
  code: z.string().nullable().default(null),
  values: MessageValuesSchema.default({}),
});

export { RefusalSchema };
