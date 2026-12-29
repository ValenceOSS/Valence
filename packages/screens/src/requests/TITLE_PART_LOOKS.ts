import { TITLE_STATUS_NAMES } from '@ValenceClient/requests/TITLE_STATUS_NAMES';
import type { BadgeTone } from '@ValenceLabs/core/components/Badge/Badge.types';
import type { TitlePart } from '@ValenceClient/requests/TitlePart.types';
import { say } from '@ValenceI18n/say';

const TITLE_PART_LOOKS: Readonly<
  Record<TitlePart | 'notAsked', { label: string; tone: BadgeTone; cell: string }>
> = {
  library: { label: TITLE_STATUS_NAMES.library, tone: 'success', cell: 'bg-success' },
  downloading: { label: TITLE_STATUS_NAMES.downloading, tone: 'working', cell: 'bg-busy' },
  searching: { label: say('common.searching'), tone: 'working', cell: 'bg-busy/60' },
  queued: { label: TITLE_STATUS_NAMES.queued, tone: 'pending', cell: 'bg-on-scrim/25' },
  missing: { label: TITLE_STATUS_NAMES.missing, tone: 'warning', cell: 'bg-highlight' },
  absent: {
    label: say('client.requests.titleStatusNames.missing'),
    tone: 'warning',
    cell: 'bg-highlight',
  },
  toApprove: { label: TITLE_STATUS_NAMES.toApprove, tone: 'accent', cell: 'bg-highlight' },
  failed: { label: TITLE_STATUS_NAMES.failed, tone: 'error', cell: 'bg-error' },
  gone: { label: TITLE_STATUS_NAMES.gone, tone: 'ended', cell: 'bg-text-muted/40' },
  notFollowed: { label: TITLE_STATUS_NAMES.notFollowed, tone: 'quiet', cell: 'bg-on-scrim/30' },
  waiting: {
    label: say('common.notOutYet'),
    tone: 'pending',
    cell: 'bg-on-scrim/20',
  },
  notAsked: {
    label: say('screens.requests.titlePartLooks.notAskedFor'),
    tone: 'quiet',
    cell: 'bg-on-scrim/15',
  },
};

export { TITLE_PART_LOOKS };
