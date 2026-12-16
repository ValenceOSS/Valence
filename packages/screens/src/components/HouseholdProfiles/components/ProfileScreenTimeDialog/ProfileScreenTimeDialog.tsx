import { PanelCard } from '@ValenceUI/PanelCard';
import { FormField } from '@ValenceUI/FormField';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ClockPlus as ClockPlusFilledIcon,
  Lock as LockFilledIcon,
} from '@keyline-icons/react/fill';
import { Button } from '@ValenceUI/Button';
import { Callout } from '@ValenceUI/Callout';
import { CouldNotRead } from '@ValenceUI/CouldNotRead';
import { DialogCompanion } from '@ValenceUI/DialogCompanion';
import { DialogContent } from '@ValenceUI/DialogContent';
import { DialogFooter } from '@ValenceUI/DialogFooter';
import { DialogTitle } from '@ValenceUI/DialogTitle';
import { Icon } from '@ValenceUI/Icon';
import { SegmentedRow } from '@ValenceUI/SegmentedRow';
import { SettingList } from '@ValenceUI/SettingList';
import { SettingRow } from '@ValenceUI/SettingRow';
import { Spinner } from '@ValenceUI/Spinner';
import { Switch } from '@ValenceUI/Switch';
import { TimeBars } from '@ValenceUI/TimeBars';
import { TimeField } from '@ValenceUI/TimeField';
import { notify } from '@ValenceUI/notify';
import { screenTimeQueries } from '@ValenceClient/query/screenTimeQueries';
import { changeProfiles } from '@ValenceClient/profiles/changeProfiles';
import { SCREEN_TIME_ENDINGS } from '@ValenceContracts/schemas/ScreenTime';
import type { MoreTime, ScreenTimeRules } from '@ValenceContracts/schemas/ScreenTime';
import { hoursInWords } from '@ValenceCore/functions/hoursInWords';
import { SettingChoice } from '@ValenceScreens/components/SettingChoice/SettingChoice';
import { AllowanceChoice } from './components/AllowanceChoice/AllowanceChoice';
import type { ProfileScreenTimeDialogProps } from './ProfileScreenTimeDialog.types';
import { say } from '@ValenceI18n/say';
import { clockTimeOf } from '@ValenceClient/screenTime/clockTimeOf';

const MORE: readonly MoreTime['minutes'][] = [15, 30, 60];

const FIRST_RULES: ScreenTimeRules = {
  weekdayMinutes: 60,
  weekendMinutes: 120,
  bedtime: null,
  counts: 'everything',
  whenTimeIsUp: 'finish',
};

const FIRST_BEDTIME = { from: 20 * 60, until: 7 * 60 };

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * A length of time as a person says it, such as 35 min or 1 h 20 min.
 *
 * @param seconds - How long.
 * @returns The words.
 */
const spoken = (seconds: number) => hoursInWords(seconds / 3600);

/**
 * A day as the server names it, at its middle, so a day's bar sits under that day in any zone.
 *
 * @param day - The day, such as `2026-12-16`.
 * @returns Its noon, in milliseconds.
 */
const atNoon = (day: string) => Date.parse(`${day}T12:00:00Z`);

/**
 * A day's short name along the bottom of the week's bars, such as Mon.
 *
 * @param atMs - A moment in the day.
 * @returns Its name.
 */
const shortDay = (atMs: number) =>
  new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' }).format(atMs);

/**
 * Sets how long one profile may watch: a daily allowance on weekdays and at weekends, a bedtime,
 * what uses the time up and what happens when it does, with where it stands today, more time for
 * today, and its last week. Each change is kept as it is made. Nothing can be set until the
 * owner's own profile has a PIN, so nobody can get round it by switching to theirs.
 *
 * @param profile - Whose screen time, or nobody while it is closed.
 * @param accountId - Whose account, where an administrator is looking at somebody else's.
 * @param onClose - Told to put it away.
 */
const ProfileScreenTimeDialog = ({ profile, accountId, onClose }: ProfileScreenTimeDialogProps) => {
  const cache = useQueryClient();
  const [clashing, setClashing] = useState<'from' | 'until' | null>(null);
  const [giving, setGiving] = useState<MoreTime['minutes'] | null>(null);
  const query = screenTimeQueries.ofProfile(profile?.id ?? '', accountId);
  const held = useQuery({ ...query, enabled: profile !== null });
  const whose = accountId === undefined ? {} : { accountId };

  const keep = async (next: ScreenTimeRules | null) => {
    if (profile === null) {
      return;
    }

    cache.setQueryData(query.queryKey, (was) =>
      was === undefined ? was : { ...was, rules: next },
    );

    const path = `/${profile.id}/screen-time`;
    const refused = await changeProfiles(
      next === null
        ? { path, method: 'DELETE', ...whose }
        : { path, method: 'PUT', body: next, ...whose },
    );

    if (refused !== null) {
      notify.failed(refused);
      setClashing(null);
    }

    await cache.invalidateQueries({ queryKey: screenTimeQueries.key });
  };

  const giveMore = async (minutes: MoreTime['minutes']) => {
    if (profile === null) {
      return;
    }

    setGiving(minutes);

    const refused = await changeProfiles({
      path: `/${profile.id}/screen-time/more`,
      method: 'POST',
      body: { minutes },
      ...whose,
    });

    setGiving(null);

    if (refused !== null) {
      notify.failed(refused);

      return;
    }

    notify.worked(
      say('screens.householdProfiles.gaveNameLengthMore', {
        name: profile.name,
        length: spoken(minutes * 60),
      }),
    );
    await cache.invalidateQueries({ queryKey: screenTimeQueries.key });
  };

  const close = () => {
    setClashing(null);
    onClose();
  };

  const name = profile?.name ?? '';
  const label = say('screens.householdProfiles.screenTimeForName', { name });
  const standing = held.data;
  const rules = standing?.rules ?? null;
  const bedtime = rules?.bedtime ?? null;
  const moveBedtime = (end: 'from' | 'until', minute: number) => {
    if (rules === null || bedtime === null) {
      return;
    }

    const moved =
      end === 'from'
        ? { from: minute, until: bedtime.until }
        : { from: bedtime.from, until: minute };

    if (moved.from === moved.until) {
      setClashing(end);

      return;
    }

    setClashing(null);
    void keep({ ...rules, bedtime: moved });
  };

  const daily = (day: 'weekdayMinutes' | 'weekendMinutes', heading: string) =>
    rules === null ? null : (
      <FormField label={heading}>
        <AllowanceChoice
          label={heading}
          value={rules[day]}
          onChange={(minutes) => {
            void keep(
              day === 'weekdayMinutes'
                ? { ...rules, weekdayMinutes: minutes }
                : { ...rules, weekendMinutes: minutes },
            );
          }}
        />
      </FormField>
    );

  return (
    <DialogCompanion label={label} isOpen={profile !== null} onClose={close}>
      <DialogTitle
        size="compact"
        title={say('screens.householdProfiles.screenTime')}
        detail={say('screens.householdProfiles.dailyLimitsAndBedtimeForName', { name })}
        isDetailWrapped
      />

      <DialogContent className="flex flex-col gap-4">
        {held.isError ? (
          <CouldNotRead
            said={say('screens.householdProfiles.namesScreenTimeCouldNotBeRead', { name })}
            isTryingAgain={held.isFetching}
            onTryAgain={() => {
              void held.refetch();
            }}
          />
        ) : standing === undefined ? (
          <Spinner size="sm" label={say('common.loading')} />
        ) : (
          <>
            {standing.ownerHasPin ? null : (
              <Callout
                icon={LockFilledIcon}
                title={say('error.profiles.theOwnerNeedsAPinForScreenTime')}
              />
            )}

            {standing.ownerHasPin ? (
              <>
                <PanelCard isFlush>
                  <SettingList isInset>
                    <SettingRow
                      title={say('screens.householdProfiles.screenTime')}
                      description={say(
                        'screens.householdProfiles.aDailyAllowanceAndBedtimeForName',
                        {
                          name,
                        },
                      )}
                    >
                      <Switch
                        label={say('screens.householdProfiles.limitNamesScreenTime', { name })}
                        isLabelHidden
                        isOn={rules !== null}
                        onToggle={() => {
                          setClashing(null);
                          void keep(rules === null ? FIRST_RULES : null);
                        }}
                      />
                    </SettingRow>
                  </SettingList>
                </PanelCard>

                {rules === null ? null : (
                  <>
                    <PanelCard title={say('screens.householdProfiles.dailyAllowance')}>
                      <div className="flex flex-col gap-4">
                        <div className="grid grid-cols-2 gap-3">
                          {daily('weekdayMinutes', say('screens.householdProfiles.weekdays'))}
                          {daily('weekendMinutes', say('screens.householdProfiles.weekends'))}
                        </div>

                        <FormField label={say('screens.householdProfiles.whatCounts')}>
                          <SegmentedRow
                            label={say('screens.householdProfiles.whatCounts')}
                            tone="card"
                            items={[
                              { id: 'everything', label: say('common.everything') },
                              { id: 'video', label: say('screens.householdProfiles.onlyVideo') },
                            ]}
                            value={rules.counts}
                            onSelect={(id) => {
                              void keep({
                                ...rules,
                                counts: id === 'video' ? 'video' : 'everything',
                              });
                            }}
                            fills
                          />
                        </FormField>

                        <FormField label={say('screens.householdProfiles.whenTimeIsUp')}>
                          <SettingChoice
                            label={say('screens.householdProfiles.whenTimeIsUp')}
                            options={[
                              {
                                id: 'stop',
                                label: say('screens.householdProfiles.stopStraightAway'),
                              },
                              {
                                id: 'finish',
                                label: say('screens.householdProfiles.finishWhatIsPlaying'),
                              },
                              {
                                id: 'oneMore',
                                label: say(
                                  rules.counts === 'video'
                                    ? 'screens.householdProfiles.oneMoreEpisode'
                                    : 'screens.householdProfiles.oneMoreEpisodeOrSong',
                                ),
                              },
                            ]}
                            selectedId={rules.whenTimeIsUp}
                            onSelect={(id) => {
                              const whenTimeIsUp = SCREEN_TIME_ENDINGS.find((each) => each === id);

                              if (whenTimeIsUp !== undefined) {
                                void keep({ ...rules, whenTimeIsUp });
                              }
                            }}
                            isFull
                          />
                        </FormField>
                      </div>
                    </PanelCard>

                    <PanelCard
                      title={say('screens.householdProfiles.bedtime')}
                      actions={
                        <Switch
                          label={say('screens.householdProfiles.setABedtimeForName', { name })}
                          isLabelHidden
                          isOn={bedtime !== null}
                          onToggle={() => {
                            setClashing(null);
                            void keep({
                              ...rules,
                              bedtime: bedtime === null ? FIRST_BEDTIME : null,
                            });
                          }}
                        />
                      }
                    >
                      <div className="flex flex-col gap-4">
                        <p className="text-[0.8125rem] leading-snug text-text-muted">
                          {say('screens.householdProfiles.nothingPlaysAtBedtime')}
                        </p>

                        {bedtime === null ? null : (
                          <div className="grid grid-cols-2 gap-3">
                            <TimeField
                              label={say('screens.householdProfiles.bedtimeStarts')}
                              value={bedtime.from}
                              {...(clashing === 'from'
                                ? {
                                    error: say(
                                      'screens.householdProfiles.bedtimeCannotStartAndEndTogether',
                                    ),
                                  }
                                : {})}
                              onChange={(minute) => {
                                moveBedtime('from', minute);
                              }}
                            />
                            <TimeField
                              label={say('screens.householdProfiles.bedtimeEnds')}
                              value={bedtime.until}
                              {...(clashing === 'until'
                                ? {
                                    error: say(
                                      'screens.householdProfiles.bedtimeCannotStartAndEndTogether',
                                    ),
                                  }
                                : {})}
                              onChange={(minute) => {
                                moveBedtime('until', minute);
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </PanelCard>

                    <PanelCard title={say('common.today')} isFlush>
                      <SettingList isInset>
                        <SettingRow
                          title={
                            standing.today.state === 'bedtime' && standing.today.bedtime !== null
                              ? say('screens.householdProfiles.usedAndBedtimeUntil', {
                                  used: spoken(standing.today.usedSeconds),
                                  until: clockTimeOf(standing.today.bedtime.until),
                                })
                              : standing.today.leftSeconds === null
                                ? say('screens.householdProfiles.usedWithNoLimitToday', {
                                    used: spoken(standing.today.usedSeconds),
                                  })
                                : say('screens.householdProfiles.usedAndLeft', {
                                    used: spoken(standing.today.usedSeconds),
                                    left: spoken(standing.today.leftSeconds),
                                  })
                          }
                        >
                          {MORE.map((minutes) => (
                            <Button
                              key={minutes}
                              variant="secondary"
                              size="sm"
                              label={say('screens.screenTime.giveLengthMore', {
                                length: spoken(minutes * 60),
                              })}
                              isLoading={giving === minutes}
                              disabled={giving !== null}
                              onClick={() => {
                                void giveMore(minutes);
                              }}
                            >
                              {spoken(minutes * 60)}
                              <Icon of={ClockPlusFilledIcon} size={14} />
                            </Button>
                          ))}
                        </SettingRow>
                      </SettingList>
                    </PanelCard>
                  </>
                )}
              </>
            ) : null}

            {rules === null ? null : (
              <PanelCard title={say('client.admin.logRanges.last7Days')}>
                <TimeBars
                  label={say('screens.householdProfiles.screenTimeEachDay')}
                  bars={standing.days.map((day) => ({
                    atMs: atNoon(day.day),
                    values: {
                      video: Math.round(day.videoSeconds / 60),
                      music: Math.round(day.musicSeconds / 60),
                      books: Math.round(day.booksSeconds / 60),
                      reading: Math.round(day.readingSeconds / 60),
                    },
                  }))}
                  series={[
                    { key: 'video', label: say('common.video'), colour: 'var(--color-accent)' },
                    { key: 'music', label: say('common.music'), colour: 'var(--color-success)' },
                    { key: 'books', label: say('common.books'), colour: 'var(--color-highlight)' },
                    { key: 'reading', label: say('common.reading'), colour: 'var(--color-busy)' },
                  ]}
                  bucketMs={DAY_MS}
                  formatTick={shortDay}
                  hasEveryTick
                />
              </PanelCard>
            )}
          </>
        )}
      </DialogContent>

      <DialogFooter dismiss={{ label: say('common.done'), onChoose: close }} />
    </DialogCompanion>
  );
};

ProfileScreenTimeDialog.displayName = 'ProfileScreenTimeDialog';

export { ProfileScreenTimeDialog };
