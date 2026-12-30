import { t } from '@ValenceI18n/t';

const THEME_CHOICES = [
  { id: 'system', label: t('common.system') },
  { id: 'light', label: t('common.light') },
  { id: 'dark', label: t('common.dark') },
] as const;

export { THEME_CHOICES };
