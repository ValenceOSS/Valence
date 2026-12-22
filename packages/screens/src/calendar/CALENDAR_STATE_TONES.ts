import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import type { CalendarState } from '@ValenceContracts/schemas/ReleaseCalendar';

const CALENDAR_STATE_TONES = {
  available: 'success',
  downloading: 'working',
  wanted: 'warning',
  notOutYet: 'quiet',
  notHeld: 'quiet',
} as const satisfies Record<CalendarState, BadgeTone>;

export { CALENDAR_STATE_TONES };
