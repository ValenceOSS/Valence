import {
  CircleDashed as CircleDashedIcon,
  CircleMinus as CircleMinusIcon,
  CircleQuestion as CircleQuestionIcon,
} from '@keyline-icons/react/fill';
import type { TitleStatus } from '@ValenceContracts/schemas/AdminCatalogue';
import type { BadgeTone } from '@ValenceUI/Badge.types';
import type { IconGlyph } from '@ValenceUI/Icon.types';
import type { MediaCardMeter } from '@ValenceUI/MediaCard.types';

const TITLE_STATUS_TONES: Readonly<
  Record<TitleStatus, { badge: BadgeTone; meter: MediaCardMeter['tone']; icon?: IconGlyph }>
> = {
  library: { badge: 'success', meter: 'success' },
  downloading: { badge: 'busy', meter: 'busy' },
  queued: { badge: 'waiting', meter: 'quiet' },
  missing: { badge: 'warning', meter: 'gap' },
  toApprove: { badge: 'highlight', meter: 'highlight', icon: CircleQuestionIcon },
  failed: { badge: 'danger', meter: 'danger' },
  gone: { badge: 'ended', meter: 'quiet', icon: CircleDashedIcon },
  notFollowed: { badge: 'quiet', meter: 'quiet', icon: CircleMinusIcon },
};

export { TITLE_STATUS_TONES };
