import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Clock as ClockIcon } from '@keyline-icons/react';
import { Icon } from '@ValenceUI/Icon';
import { OptionMenu } from '@ValenceUI/OptionMenu';
import { saveGuideOffset } from '@ValenceClient/live/saveGuideOffset';
import { LIVE_GUIDE_OFFSET_SCOPES } from '@ValenceContracts/schemas/LiveGuideOffset';
import type { LiveGuideOffsetScope } from '@ValenceContracts/schemas/LiveGuideOffset';
import type { GuideOffsetMenuProps } from './GuideOffsetMenu.types';
import { say } from '@ValenceI18n/say';

const STEPS = [-60, -30, 30, 60] as const;

const RESET = 'reset';

/**
 * Words for a number of minutes a guide is moved by, such as "+1 h 30 min" or "−30 min".
 *
 * @param minutes - The minutes, fewer than none for earlier.
 * @returns The words.
 */
const describeShift = (minutes: number): string => {
  const hours = Math.trunc(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  const sign = minutes < 0 ? '−' : '+';

  return hours === 0
    ? say('screens.liveTvPage.guideShiftMinutes', { sign, minutes: rest })
    : rest === 0
      ? say('screens.liveTvPage.guideShiftHours', { sign, hours })
      : say('screens.liveTvPage.guideShiftHoursMinutes', { sign, hours, minutes: rest });
};

/**
 * For an administrator, where a channel's guide can be moved earlier or later until what it says
 * is on lines up with what is: a step at a time, for the channel alone, every channel of its source
 * or every channel reading its guide, or the correction taken away. The guide is read again at once
 * so the change can be seen.
 *
 * @param channel - The channel being watched.
 */
const GuideOffsetMenu = ({ channel }: GuideOffsetMenuProps) => {
  const cache = useQueryClient();
  const [scope, setScope] = useState<LiveGuideOffsetScope>('channel');
  const now = channel.guideOffsetMinutes ?? 0;
  const scopeNames: Record<LiveGuideOffsetScope, string> = {
    channel: say('screens.liveTvPage.thisChannelOnly'),
    source: say('screens.liveTvPage.everyChannelFromThisSource'),
    guide: say('screens.liveTvPage.everyChannelOnThisGuide'),
  };

  const move = (minutes: number) => {
    void saveGuideOffset(channel.id, scope, minutes).then(() =>
      cache.invalidateQueries({ queryKey: ['live', 'guide'] }),
    );
  };

  return (
    <OptionMenu
      label={say('screens.liveTvPage.guideIsWrong')}
      triggerShape="icon"
      align="end"
      trigger={<Icon of={ClockIcon} size={16} />}
      groups={[
        {
          name:
            now === 0
              ? say('screens.liveTvPage.moveTheGuide')
              : say('screens.liveTvPage.guideMovedBy', { shift: describeShift(now) }),
          options: [
            ...STEPS.map((step) => ({ id: step.toString(), label: describeShift(step) })),
            ...(now === 0
              ? []
              : [{ id: RESET, label: say('screens.jobRunner.describeJobGroup.reset') }]),
          ],
          selectedId: '',
          onSelect: (id) => {
            move(id === RESET ? 0 : now + Number(id));
          },
        },
        {
          name: say('screens.liveTvPage.correct'),
          options: LIVE_GUIDE_OFFSET_SCOPES.map((one) => ({ id: one, label: scopeNames[one] })),
          selectedId: scope,
          onSelect: (id) => {
            setScope(LIVE_GUIDE_OFFSET_SCOPES.find((one) => one === id) ?? 'channel');
          },
        },
      ]}
    />
  );
};

GuideOffsetMenu.displayName = 'GuideOffsetMenu';

export { GuideOffsetMenu };
