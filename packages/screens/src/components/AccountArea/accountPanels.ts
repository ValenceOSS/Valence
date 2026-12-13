import { say } from '@ValenceI18n/say';

const ACCOUNT_PANELS = [
  { id: 'profile', label: say('common.profile') },
  { id: 'home', label: say('common.home') },
  { id: 'hidden', label: say('common.hidden') },
  { id: 'history', label: say('common.history') },
  { id: 'discord', label: say('screens.adminArea.webhookFields.discord') },
  { id: 'profiles', label: say('common.profiles') },
  { id: 'security', label: say('common.security') },
  { id: 'devices', label: say('common.devices') },
  { id: 'links', label: say('common.links') },
] as const;

export { ACCOUNT_PANELS };
