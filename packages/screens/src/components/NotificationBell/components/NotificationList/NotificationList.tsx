import { useState } from 'react';
import { Bin, CircleCheck } from '@keyline-icons/react/fill';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { Card } from '@ValenceLabs/core/components/Card/Card';
import { Switch } from '@ValenceLabs/core/components/Switch/Switch';
import { Tab } from '@ValenceLabs/core/components/Tab/Tab';
import { TabList } from '@ValenceLabs/core/components/TabList/TabList';
import { Tabs } from '@ValenceLabs/core/components/Tabs/Tabs';
import { cn } from '@ValenceLabs/core/functions/cn';
import { sayAgain } from '@ValenceI18n/sayAgain';
import { PanelCardAction } from '@ValenceScreens/components/PanelCardAction/PanelCardAction';
import { groupByDay } from '@ValenceScreens/components/NotificationBell/groupByDay';
import type { NotificationDay } from '@ValenceScreens/components/NotificationBell/groupByDay';
import { NotificationPicture } from '@ValenceScreens/components/NotificationBell/components/NotificationList/components/NotificationPicture/NotificationPicture';
import { describeSince } from '@ValenceScreens/components/AdminArea/describeSince';
import { useTicking } from '@ValenceScreens/clock/useTicking';
import { A_CAPTION_AGES_EVERY } from '@ValenceScreens/clock/A_CAPTION_AGES_EVERY';
import type { NotificationListProps } from './NotificationList.types';
import { say } from '@ValenceI18n/say';

const DAY_NAMES: Record<NotificationDay, string> = {
  today: say('common.today'),
  yesterday: say('client.history.describeWhen.yesterday'),
  earlier: say('screens.collectionDialog.earlier'),
};

/**
 * The list behind the bell, on one card: what has happened, sorted under the day it arrived, with
 * only what has not been read a tab away, each with the poster or cover of what it is about or a mark for it, and the
 * switch for having them pushed to this device even when the application is closed.
 *
 * @param notifications - What to show, newest first.
 * @param unread - How many have not been read.
 * @param push - Whether push is on for this device, and how to change it.
 * @param onRead - Told which notification was opened, which takes it off the bell.
 * @param onReadAll - Told to mark everything read.
 * @param onClearAll - Told to take everything off the bell, which is different from having read it.
 * @param onFollow - Told where a notification leads, when one is pressed.
 * @param isPage - Whether it fills a page of its own, which names it and gives it the room, rather
 *   than hanging under the bell.
 */
const NotificationList = ({
  notifications,
  unread,
  push,
  onRead,
  onReadAll,
  onClearAll,
  onFollow,
  isPage = false,
}: NotificationListProps) => {
  const now = useTicking(A_CAPTION_AGES_EVERY);
  const [showing, setShowing] = useState('all');
  const shown =
    showing === 'unread' ? notifications.filter((one) => one.readAt === null) : notifications;

  return (
    <Tabs value={showing} onValueChange={setShowing}>
      <Card
        {...(isPage ? {} : { title: say('common.notifications') })}
        padding="none"
        {...(isPage ? {} : { look: 'plain' as const })}
        tabs={
          <TabList label={say('common.notifications')} look="underline" size="sm">
            <Tab value="all">{say('common.all')}</Tab>
            <Tab value="unread">{say('screens.notificationBell.unread')}</Tab>
          </TabList>
        }
        actions={
          <>
            {unread === 0 ? null : (
              <PanelCardAction icon={CircleCheck} onClick={onReadAll}>
                {say('common.markAllRead')}
              </PanelCardAction>
            )}

            {notifications.length === 0 ? null : (
              <PanelCardAction icon={Bin} onClick={onClearAll}>
                {say('common.clearAll')}
              </PanelCardAction>
            )}
          </>
        }
      >
        {shown.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted">
            {showing === 'unread'
              ? say('screens.notificationBell.everythingHasBeenRead')
              : say('screens.notificationBell.nothingYetNewFilmsAndEpisodes')}
          </p>
        ) : (
          <div className={cn('flex flex-col pb-1', isPage ? '' : 'max-h-96 overflow-y-auto')}>
            {groupByDay(shown, now).map((group) => (
              <section key={group.day} className="flex flex-col">
                <h4 className="px-4 pt-3 pb-1 text-[0.8125rem] font-medium text-muted">
                  {DAY_NAMES[group.day]}
                </h4>

                <ul className="flex flex-col px-1.5">
                  {group.notifications.map((notification) => {
                    const isUnread = notification.readAt === null;

                    return (
                      <li key={notification.id}>
                        <Button
                          variant="ghost"
                          tooltip={false}
                          className="h-auto w-full items-start justify-start gap-3 rounded-[calc(18px*var(--round))] px-2.5 py-2.5 text-start whitespace-normal [font-weight:inherit]"
                          onClick={() => {
                            onRead(notification.id);

                            if (notification.link !== null) {
                              onFollow(notification.link);
                            }
                          }}
                        >
                          <NotificationPicture notification={notification} isUnread={isUnread} />

                          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                            <span className="flex items-baseline gap-2">
                              <span
                                className={cn(
                                  'min-w-0 flex-1 truncate text-[0.9375rem] leading-snug',
                                  isUnread ? 'font-medium text-text' : 'text-muted',
                                )}
                              >
                                {sayAgain(notification.title)}
                              </span>

                              <span className="shrink-0 text-xs text-muted tabular-nums">
                                {describeSince(notification.createdAt, now)}
                              </span>

                              {isUnread ? (
                                <span className="size-2 shrink-0 self-center rounded-full bg-accent">
                                  <span className="sr-only">
                                    {say('screens.profileEditor.readProfileForm.new')}
                                  </span>
                                </span>
                              ) : null}
                            </span>

                            <span className="line-clamp-2 text-[0.8125rem] leading-snug text-muted">
                              {sayAgain(notification.body)}
                            </span>
                          </span>
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}

        {push === undefined ? null : (
          <div className="border-t border-line px-4 py-3">
            <Switch
              label={say('screens.notificationBell.alsoSendTheseToThisDevice')}
              checked={push.isOn}
              onCheckedChange={push.onToggle}
            />
          </div>
        )}
      </Card>
    </Tabs>
  );
};

NotificationList.displayName = 'NotificationList';

export { NotificationList };
