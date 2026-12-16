import { useState } from 'react';
import { StyleSheet } from 'react-native';
import Reanimated, {
  Easing,
  FadeInDown,
  FadeOut,
  LayoutAnimationConfig,
  LinearTransition,
} from 'react-native-reanimated';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useManageProfiles } from '@ValenceClient/profiles/useManageProfiles';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { screenTimeQueries } from '@ValenceClient/query/screenTimeQueries';
import { SCREEN_TIME_ENDINGS } from '@ValenceContracts/schemas/ScreenTime';
import type { MoreTime, ScreenTimeRules } from '@ValenceContracts/schemas/ScreenTime';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { ASpinner } from '@ValenceMobile/components/ASpinner/ASpinner';
import { Words } from '@ValenceMobile/components/Words/Words';
import { AControlRow } from '@ValenceMobile/components/TheAccount/components/TheParentalControls/components/AControlRow/AControlRow';
import { AnAllowanceChoice } from '@ValenceMobile/components/TheAccount/components/TheScreenTime/components/AnAllowanceChoice/AnAllowanceChoice';
import { AChoiceRow } from '@ValenceMobile/components/TheAccount/components/TheScreenTime/components/AChoiceRow/AChoiceRow';
import { ATimeRow } from '@ValenceMobile/components/TheAccount/components/TheScreenTime/components/ATimeRow/ATimeRow';
import { ATodaysScreenTime } from '@ValenceMobile/components/TheAccount/components/TheScreenTime/components/ATodaysScreenTime/ATodaysScreenTime';
import { AWeekOfScreenTime } from '@ValenceMobile/components/TheAccount/components/TheScreenTime/components/AWeekOfScreenTime/AWeekOfScreenTime';
import { useOwnersPinFirst } from '@ValenceMobile/components/TheAccount/useOwnersPinFirst';
import { useTheColours } from '@ValenceMobile/theme/useTheColours';
import type { TheScreenTimeProps } from './TheScreenTime.types';
import { say } from '@ValenceI18n/say';

const FIRST_RULES: ScreenTimeRules = {
  weekdayMinutes: 60,
  weekendMinutes: 120,
  bedtime: null,
  counts: 'everything',
  whenTimeIsUp: 'finish',
};

const FIRST_BEDTIME = { from: 20 * 60, until: 7 * 60 };

const SETTLES = LinearTransition.duration(200).easing(Easing.out(Easing.cubic));

const RISES_APART = 30;

const styles = StyleSheet.create({
  padded: { padding: 16 },
});

/**
 * How the cards a switch shows come and go: rising into place one after another, fading away, and
 * sliding when one above them grows.
 *
 * @param at - Which card it is, from the top, so each rises a moment after the one above.
 * @returns The card's entrance, exit and movement.
 */
const rising = (at: number) => ({
  entering: FadeInDown.duration(220)
    .easing(Easing.out(Easing.cubic))
    .delay(at * RISES_APART),
  exiting: FadeOut.duration(120),
  layout: SETTLES,
});

/**
 * How long and when one profile may watch, as the account's owner sets it, laid out as the phone's
 * own screen time is: screen time on or off; then where it stands today, with more time to give
 * for today, and its last week; then its daily allowance on weekdays and at weekends, what uses it
 * up and what happens when it runs out; and a bedtime.
 * What a switch shows rises into place as it is switched on, though not when the page opens. Each
 * change is kept as it is made, once the owner's own profile has a PIN, since a limit a child
 * can undo by choosing the owner's profile is no limit.
 *
 * @param profileId - The profile.
 */
const TheScreenTime = ({ profileId }: TheScreenTimeProps) => {
  const colours = useTheColours();
  const cache = useQueryClient();
  const manage = useManageProfiles();
  const { first, sheet } = useOwnersPinFirst();
  const list = useQuery(profileQueries.list());
  const query = screenTimeQueries.ofProfile(profileId);
  const held = useQuery(query);
  const [clashing, setClashing] = useState<'from' | 'until' | null>(null);
  const [giving, setGiving] = useState<MoreTime['minutes'] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const profile = list.data?.profiles.find((one) => one.id === profileId) ?? null;
  const standing = held.data;

  if (profile === null || standing === undefined) {
    return list.isError || held.isError ? (
      <Words tone="danger">
        {say('screens.householdProfiles.namesScreenTimeCouldNotBeRead', {
          name: profile?.name ?? '',
        })}
      </Words>
    ) : (
      <ASpinner colour={colours.textMuted} />
    );
  }

  const { name } = profile;
  const { rules } = standing;
  const bedtime = rules?.bedtime ?? null;

  const keep = (next: ScreenTimeRules | null) => {
    first(async () => {
      setProblem(null);
      cache.setQueryData(query.queryKey, (was) =>
        was === undefined ? was : { ...was, rules: next },
      );

      const path = `/${profileId}/screen-time`;
      const refused = await manage(
        next === null ? { path, method: 'DELETE' } : { path, method: 'PUT', body: next },
      );

      if (refused !== null) {
        setProblem(refused);
        setClashing(null);
      }

      await cache.invalidateQueries({ queryKey: screenTimeQueries.key });
    });
  };

  const giveMore = (minutes: MoreTime['minutes']) => {
    first(async () => {
      setProblem(null);
      setGiving(minutes);

      const refused = await manage({
        path: `/${profileId}/screen-time/more`,
        method: 'POST',
        body: { minutes },
      });

      setGiving(null);

      if (refused !== null) {
        setProblem(refused);
      }

      await cache.invalidateQueries({ queryKey: screenTimeQueries.key });
    });
  };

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
    keep({ ...rules, bedtime: moved });
  };

  const allowance = (day: 'weekdayMinutes' | 'weekendMinutes', title: string) => {
    if (rules === null) {
      return null;
    }

    return (
      <AnAllowanceChoice
        key={day}
        title={title}
        value={rules[day]}
        onChange={(minutes) => {
          keep(
            day === 'weekdayMinutes'
              ? { ...rules, weekdayMinutes: minutes }
              : { ...rules, weekendMinutes: minutes },
          );
        }}
      />
    );
  };

  return (
    <LayoutAnimationConfig skipEntering>
      <AGroup>
        <AControlRow
          title={say('screens.householdProfiles.screenTime')}
          detail={say('screens.householdProfiles.aDailyAllowanceAndBedtimeForName', { name })}
          label={say('screens.householdProfiles.limitNamesScreenTime', { name })}
          isOn={rules !== null}
          onToggle={(isOn) => {
            setClashing(null);
            keep(isOn ? FIRST_RULES : null);
          }}
        />
      </AGroup>

      {rules === null ? null : (
        <>
          <Reanimated.View {...rising(0)}>
            <AGroup title={say('common.today')}>
              <ATodaysScreenTime
                name={name}
                today={standing.today}
                giving={giving}
                onGiveMore={giveMore}
              />
            </AGroup>
          </Reanimated.View>

          <Reanimated.View {...rising(1)}>
            <AGroup title={say('client.admin.logRanges.last7Days')}>
              <AWeekOfScreenTime days={standing.days} />
            </AGroup>
          </Reanimated.View>

          <Reanimated.View {...rising(2)}>
            <AGroup title={say('screens.householdProfiles.dailyAllowance')}>
              {allowance('weekdayMinutes', say('screens.householdProfiles.weekdays'))}
              {allowance('weekendMinutes', say('screens.householdProfiles.weekends'))}
              <AChoiceRow
                title={say('screens.householdProfiles.whatCounts')}
                items={[
                  { id: 'everything', label: say('common.everything') },
                  { id: 'video', label: say('screens.householdProfiles.onlyVideo') },
                ]}
                value={rules.counts}
                onSelect={(id) => {
                  keep({ ...rules, counts: id === 'video' ? 'video' : 'everything' });
                }}
              />
              <AChoiceRow
                title={say('screens.householdProfiles.whenTimeIsUp')}
                items={[
                  { id: 'stop', label: say('screens.householdProfiles.stopStraightAway') },
                  { id: 'finish', label: say('screens.householdProfiles.finishWhatIsPlaying') },
                  {
                    id: 'oneMore',
                    label: say(
                      rules.counts === 'video'
                        ? 'screens.householdProfiles.oneMoreEpisode'
                        : 'screens.householdProfiles.oneMoreEpisodeOrSong',
                    ),
                  },
                ]}
                value={rules.whenTimeIsUp}
                onSelect={(id) => {
                  const whenTimeIsUp = SCREEN_TIME_ENDINGS.find((each) => each === id);

                  if (whenTimeIsUp !== undefined) {
                    keep({ ...rules, whenTimeIsUp });
                  }
                }}
              />
            </AGroup>
          </Reanimated.View>

          <Reanimated.View {...rising(3)}>
            <AGroup isSmooth>
              <AControlRow
                title={say('screens.householdProfiles.bedtime')}
                detail={say('screens.householdProfiles.nothingPlaysAtBedtime')}
                label={say('screens.householdProfiles.setABedtimeForName', { name })}
                isOn={bedtime !== null}
                onToggle={(isOn) => {
                  setClashing(null);
                  keep({ ...rules, bedtime: isOn ? FIRST_BEDTIME : null });
                }}
              />
              {bedtime === null
                ? null
                : [
                    <ATimeRow
                      key="from"
                      title={say('screens.householdProfiles.bedtimeStarts')}
                      minute={bedtime.from}
                      problem={
                        clashing === 'from'
                          ? say('screens.householdProfiles.bedtimeCannotStartAndEndTogether')
                          : null
                      }
                      onChange={(minute) => {
                        moveBedtime('from', minute);
                      }}
                    />,
                    <ATimeRow
                      key="until"
                      title={say('screens.householdProfiles.bedtimeEnds')}
                      minute={bedtime.until}
                      problem={
                        clashing === 'until'
                          ? say('screens.householdProfiles.bedtimeCannotStartAndEndTogether')
                          : null
                      }
                      onChange={(minute) => {
                        moveBedtime('until', minute);
                      }}
                    />,
                  ]}
            </AGroup>
          </Reanimated.View>
        </>
      )}

      {problem === null ? null : (
        <Reanimated.View style={styles.padded} layout={SETTLES}>
          <Words tone="danger">{problem}</Words>
        </Reanimated.View>
      )}

      {sheet}
    </LayoutAnimationConfig>
  );
};

TheScreenTime.displayName = 'TheScreenTime';

export { TheScreenTime };
