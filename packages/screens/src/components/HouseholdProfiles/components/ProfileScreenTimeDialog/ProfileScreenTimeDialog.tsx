import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ClockPlus as ClockPlusFilledIcon,
  Lock as LockFilledIcon,
} from "@keyline-icons/react/fill";
import { Alert } from "@ValenceLabs/core/components/Alert/Alert";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Dialog } from "@ValenceLabs/core/components/Dialog/Dialog";
import { DialogContent } from "@ValenceLabs/core/components/DialogContent/DialogContent";
import { DialogFooter } from "@ValenceLabs/core/components/DialogFooter/DialogFooter";
import { DialogHeader } from "@ValenceLabs/core/components/DialogHeader/DialogHeader";
import { DialogSubtitle } from "@ValenceLabs/core/components/DialogSubtitle/DialogSubtitle";
import { DialogTitle } from "@ValenceLabs/core/components/DialogTitle/DialogTitle";
import { ErrorState } from "@ValenceLabs/core/components/ErrorState/ErrorState";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { BarChart } from "@ValenceLabs/graphs/components/BarChart/BarChart";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { worked } from "@ValenceLabs/core/components/Toast/worked";
import { screenTimeQueries } from "@ValenceClient/query/screenTimeQueries";
import { changeProfiles } from "@ValenceClient/profiles/changeProfiles";
import { SCREEN_TIME_ENDINGS } from "@ValenceContracts/schemas/ScreenTime";
import type { MoreTime, ScreenTimeRules } from "@ValenceContracts/schemas/ScreenTime";
import { hoursInWords } from "@ValenceCore/functions/hoursInWords";
import { AllowanceChoice } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileScreenTimeDialog/components/AllowanceChoice/AllowanceChoice";
import { ClockTimeChoice } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileScreenTimeDialog/components/ClockTimeChoice/ClockTimeChoice";
import type { ProfileScreenTimeDialogProps } from "@ValenceScreens/components/HouseholdProfiles/components/ProfileScreenTimeDialog/ProfileScreenTimeDialog.types";
import { t } from "@ValenceI18n/t";
import { clockTimeOf } from "@ValenceClient/screenTime/clockTimeOf";

const MORE: readonly MoreTime["minutes"][] = [15, 30, 60];

const FIRST_RULES: ScreenTimeRules = {
  weekdayMinutes: 60,
  weekendMinutes: 120,
  bedtime: null,
  counts: "everything",
  whenTimeIsUp: "finish",
};

const FIRST_BEDTIME = { from: 20 * 60, until: 7 * 60 };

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
  new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: "UTC" }).format(atMs);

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
  const [clashing, setClashing] = useState<"from" | "until" | null>(null);
  const [giving, setGiving] = useState<MoreTime["minutes"] | null>(null);
  const query = screenTimeQueries.ofProfile(profile?.id ?? "", accountId);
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
        ? { path, method: "DELETE", ...whose }
        : { path, method: "PUT", body: next, ...whose },
    );

    if (refused !== null) {
      failed(refused);
      setClashing(null);
    }

    await cache.invalidateQueries({ queryKey: screenTimeQueries.key });
  };

  const giveMore = async (minutes: MoreTime["minutes"]) => {
    if (profile === null) {
      return;
    }

    setGiving(minutes);

    const refused = await changeProfiles({
      path: `/${profile.id}/screen-time/more`,
      method: "POST",
      body: { minutes },
      ...whose,
    });

    setGiving(null);

    if (refused !== null) {
      failed(refused);

      return;
    }

    worked(
      t("screens.householdProfiles.gaveNameLengthMore", {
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

  const name = profile?.name ?? "";
  const label = t("screens.householdProfiles.screenTimeForName", { name });
  const standing = held.data;
  const rules = standing?.rules ?? null;
  const bedtime = rules?.bedtime ?? null;
  const moveBedtime = (end: "from" | "until", minute: number) => {
    if (rules === null || bedtime === null) {
      return;
    }

    const moved =
      end === "from"
        ? { from: minute, until: bedtime.until }
        : { from: bedtime.from, until: minute };

    if (moved.from === moved.until) {
      setClashing(end);

      return;
    }

    setClashing(null);
    void keep({ ...rules, bedtime: moved });
  };

  const daily = (day: "weekdayMinutes" | "weekendMinutes", heading: string) =>
    rules === null ? null : (
      <AllowanceChoice
        label={heading}
        value={rules[day]}
        onChange={(minutes) => {
          void keep(
            day === "weekdayMinutes"
              ? { ...rules, weekdayMinutes: minutes }
              : { ...rules, weekendMinutes: minutes },
          );
        }}
      />
    );

  return (
    <Dialog
      label={label}
      open={profile !== null}
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
    >
      <DialogHeader compact>
        <DialogTitle>{t("screens.householdProfiles.screenTime")}</DialogTitle>
        <DialogSubtitle>
          {t("screens.householdProfiles.dailyLimitsAndBedtimeForName", { name })}
        </DialogSubtitle>
      </DialogHeader>

      <DialogContent>
        <div className="flex flex-col gap-4">
          {held.isError ? (
            <ErrorState
              size="compact"
              title={t("screens.householdProfiles.namesScreenTimeCouldNotBeRead", { name })}
              tryingAgain={held.isFetching}
              onTryAgain={() => {
                void held.refetch();
              }}
            />
          ) : standing === undefined ? (
            <Spinner size="sm" label={t("common.loading")} />
          ) : (
            <>
              {standing.ownerHasPin ? null : (
                <Alert
                  tone="warning"
                  icon={LockFilledIcon}
                  title={t("error.profiles.theOwnerNeedsAPinForScreenTime")}
                />
              )}

              {standing.ownerHasPin ? (
                <>
                  <Card padding="none">
                    <List inset>
                      <ListRow
                        title={t("screens.householdProfiles.screenTime")}
                        description={t(
                          "screens.householdProfiles.aDailyAllowanceAndBedtimeForName",
                          {
                            name,
                          },
                        )}
                      >
                        <Switch
                          label={t("screens.householdProfiles.limitNamesScreenTime", { name })}
                          hideLabel
                          checked={rules !== null}
                          onCheckedChange={() => {
                            setClashing(null);
                            void keep(rules === null ? FIRST_RULES : null);
                          }}
                        />
                      </ListRow>
                    </List>
                  </Card>

                  {rules === null ? null : (
                    <>
                      <Card title={t("screens.householdProfiles.dailyAllowance")}>
                        <div className="flex flex-col gap-4">
                          <div className="grid grid-cols-2 gap-3">
                            {daily("weekdayMinutes", t("screens.householdProfiles.weekdays"))}
                            {daily("weekendMinutes", t("screens.householdProfiles.weekends"))}
                          </div>

                          <ToggleGroup
                            label={t("screens.householdProfiles.whatCounts")}
                            tone="card"
                            fill
                            value={rules.counts}
                            onValueChange={(id) => {
                              void keep({
                                ...rules,
                                counts: id === "video" ? "video" : "everything",
                              });
                            }}
                          >
                            <Toggle value="everything">{t("common.everything")}</Toggle>
                            <Toggle value="video">
                              {t("screens.householdProfiles.onlyVideo")}
                            </Toggle>
                          </ToggleGroup>

                          <Field label={t("screens.householdProfiles.whenTimeIsUp")}>
                            <Select
                              value={rules.whenTimeIsUp}
                              onValueChange={(id) => {
                                const whenTimeIsUp = SCREEN_TIME_ENDINGS.find(
                                  (each) => each === id,
                                );

                                if (whenTimeIsUp !== undefined) {
                                  void keep({ ...rules, whenTimeIsUp });
                                }
                              }}
                              className="w-full"
                            >
                              <SelectItem value="stop">
                                {t("screens.householdProfiles.stopStraightAway")}
                              </SelectItem>
                              <SelectItem value="finish">
                                {t("screens.householdProfiles.finishWhatIsPlaying")}
                              </SelectItem>
                              <SelectItem value="oneMore">
                                {t(
                                  rules.counts === "video"
                                    ? "screens.householdProfiles.oneMoreEpisode"
                                    : "screens.householdProfiles.oneMoreEpisodeOrSong",
                                )}
                              </SelectItem>
                            </Select>
                          </Field>
                        </div>
                      </Card>

                      <Card
                        title={t("screens.householdProfiles.bedtime")}
                        actions={
                          <Switch
                            label={t("screens.householdProfiles.setABedtimeForName", { name })}
                            hideLabel
                            checked={bedtime !== null}
                            onCheckedChange={() => {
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
                          <p className="text-[0.8125rem] leading-snug text-muted">
                            {t("screens.householdProfiles.nothingPlaysAtBedtime")}
                          </p>

                          {bedtime === null ? null : (
                            <div className="grid grid-cols-2 gap-3">
                              <ClockTimeChoice
                                label={t("screens.householdProfiles.bedtimeStarts")}
                                value={bedtime.from}
                                {...(clashing === "from"
                                  ? {
                                      error: t(
                                        "screens.householdProfiles.bedtimeCannotStartAndEndTogether",
                                      ),
                                    }
                                  : {})}
                                onChange={(minute) => {
                                  moveBedtime("from", minute);
                                }}
                              />
                              <ClockTimeChoice
                                label={t("screens.householdProfiles.bedtimeEnds")}
                                value={bedtime.until}
                                {...(clashing === "until"
                                  ? {
                                      error: t(
                                        "screens.householdProfiles.bedtimeCannotStartAndEndTogether",
                                      ),
                                    }
                                  : {})}
                                onChange={(minute) => {
                                  moveBedtime("until", minute);
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </Card>

                      <Card title={t("common.today")} padding="none">
                        <List inset>
                          <ListRow
                            title={
                              standing.today.state === "bedtime" && standing.today.bedtime !== null
                                ? t("screens.householdProfiles.usedAndBedtimeUntil", {
                                    used: spoken(standing.today.usedSeconds),
                                    until: clockTimeOf(standing.today.bedtime.until),
                                  })
                                : standing.today.leftSeconds === null
                                  ? t("screens.householdProfiles.usedWithNoLimitToday", {
                                      used: spoken(standing.today.usedSeconds),
                                    })
                                  : t("screens.householdProfiles.usedAndLeft", {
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
                                shape="pill"
                                icon={ClockPlusFilledIcon}
                                aria-label={t("screens.screenTime.giveLengthMore", {
                                  length: spoken(minutes * 60),
                                })}
                                loading={giving === minutes}
                                disabled={giving !== null}
                                onClick={() => {
                                  void giveMore(minutes);
                                }}
                              >
                                {spoken(minutes * 60)}
                              </Button>
                            ))}
                          </ListRow>
                        </List>
                      </Card>
                    </>
                  )}
                </>
              ) : null}

              {rules === null ? null : (
                <Card title={t("client.admin.logRanges.last7Days")}>
                  <BarChart
                    label={t("screens.householdProfiles.screenTimeEachDay")}
                    data={standing.days.map((day) => ({
                      label: shortDay(atNoon(day.day)),
                      value: Math.round(
                        (day.videoSeconds +
                          day.musicSeconds +
                          day.booksSeconds +
                          day.readingSeconds) /
                          60,
                      ),
                    }))}
                    format={(minutes) => spoken(minutes * 60)}
                    height={160}
                    ticks={3}
                  />
                </Card>
              )}
            </>
          )}
        </div>
      </DialogContent>

      <DialogFooter dismiss={{ label: t("common.done"), onChoose: close }} />
    </Dialog>
  );
};

ProfileScreenTimeDialog.displayName = "ProfileScreenTimeDialog";

export { ProfileScreenTimeDialog };
