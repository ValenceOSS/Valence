import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import type { StatusTone } from '@ValenceClient/status/StatusTone';

const STATUS_BADGE_TONES: Readonly<Record<StatusTone, BadgeTone>> = {
  quiet: 'quiet',
  ended: 'ended',
  waiting: 'pending',
  busy: 'working',
  warning: 'warning',
  success: 'success',
  danger: 'error',
};

export { STATUS_BADGE_TONES };
