import { t } from '@ValenceI18n/t';

const TRIGGER_TYPES = [
  { id: 'daily', label: t('screens.adminArea.addTriggerDialog.daily') },
  { id: 'weekly', label: t('common.weekly') },
  { id: 'interval', label: t('screens.adminArea.addTriggerDialog.onAnInterval') },
  { id: 'startup', label: t('common.onApplicationStartup') },
] as const;

export { TRIGGER_TYPES };
