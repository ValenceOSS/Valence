import { z } from 'zod';
import { t } from '@ValenceI18n/t';

const MOST_REASON_CHARACTERS = 200;

const BanFormSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, { error: t('common.sayWhy') })
    .max(MOST_REASON_CHARACTERS, { error: t('screens.banDialog.keepItShorter') }),
});

export { BanFormSchema };
