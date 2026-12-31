import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus as PlusIcon } from "@keyline-icons/react";
import { Pause as PauseFilledIcon, Play as PlayFilledIcon } from "@keyline-icons/react/fill";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Badge } from "@ValenceLabs/core/components/Badge/Badge";
import { AlertDialog } from "@ValenceLabs/core/components/AlertDialog/AlertDialog";
import { Progress } from "@ValenceLabs/core/components/Progress/Progress";
import { Toggle } from "@ValenceLabs/core/components/Toggle/Toggle";
import { ToggleGroup } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { List } from "@ValenceLabs/core/components/List/List";
import { ListRow } from "@ValenceLabs/core/components/ListRow/ListRow";
import { Switch } from "@ValenceLabs/core/components/Switch/Switch";
import { adminQueries } from "@ValenceClient/query/adminQueries";
import { freshnessOf } from "@ValenceClient/query/freshnessOf";
import { useLookAgainWhenShown } from "@ValenceClient/query/useLookAgainWhenShown";
import { describeEncodeProgress } from "@ValenceClient/admin/describeEncodeProgress";
import { describeReencodeState } from "@ValenceClient/admin/describeReencodeState";
import { runPreTranscodingNow } from "@ValenceClient/admin/runPreTranscodingNow";
import { savePreTranscoding } from "@ValenceClient/admin/savePreTranscoding";
import {
  DEFAULT_PRE_TRANSCODE_TARGET,
  MOST_PRE_TRANSCODE_TARGETS,
  PRE_TRANSCODE_QUALITIES,
  PRE_TRANSCODING_DEFAULTS,
} from "@ValenceContracts/schemas/PreTranscoding";
import { failureOfAnswer, failureOfMissing } from "@ValenceScreens/admin/failureOf";
import { readBitrate } from "@ValenceScreens/admin/readBitrate";
import { tellOutcome } from "@ValenceScreens/admin/tellOutcome";
import { Card } from "@ValenceLabs/core/components/Card/Card";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { PanelCardInfo } from "@ValenceScreens/components/PanelCardInfo/PanelCardInfo";
import { FreshnessNote } from "@ValenceScreens/components/FreshnessNote/FreshnessNote";
import { PanelCardAction } from "@ValenceScreens/components/PanelCardAction/PanelCardAction";
import { LibraryPicker } from "@ValenceScreens/components/AdminArea/components/LibraryPicker/LibraryPicker";
import { StatStrip } from "@ValenceScreens/components/AdminArea/components/StatStrip/StatStrip";
import { t } from "@ValenceI18n/t";
import { describeHour } from "@ValenceScreens/components/AdminArea/components/PreTranscodingCard/describeHour";
import { LadderTable } from "@ValenceScreens/components/AdminArea/components/PreTranscodingCard/components/LadderTable/LadderTable";
import type {
  PreTranscodeTarget,
  PreTranscodeTargetProgress,
  PreTranscodingSettings,
} from "@ValenceContracts/schemas/PreTranscoding";
import type { DraftRung } from "@ValenceScreens/components/AdminArea/components/PreTranscodingCard/components/LadderTable/LadderTable.types";
import { useAdminCommand } from "@ValenceScreens/admin/useAdminCommand";
import type { PreTranscodingCardProps } from "@ValenceScreens/components/AdminArea/components/PreTranscodingCard/PreTranscodingCard.types";
import { randomId } from "@ValenceClient/platform/randomId";

const HOUR_CHOICES = Array.from({ length: 24 }, (_, hour) => ({
  id: hour.toString(),
  label: describeHour(hour),
}));

const VIDEO_LIBRARY_KINDS: readonly string[] = ["movies", "shows", "anime"];

const CHANGES_SETTLE_MS = 700;

/**
 * The rung a ladder gains next: one step below its lowest, made the way that rung is made, or the
 * lowest step there is where the ladder already reaches it.
 *
 * @param targets - The ladder so far.
 * @returns The rung to add.
 */
const rungBelow = (targets: readonly PreTranscodeTarget[]): PreTranscodeTarget => {
  const lowest = targets.reduce(
    (at, target) => Math.max(at, PRE_TRANSCODE_QUALITIES.indexOf(target.quality)),
    -1,
  );
  const below = PRE_TRANSCODE_QUALITIES[Math.min(lowest + 1, PRE_TRANSCODE_QUALITIES.length - 1)];
  const like = targets.at(-1) ?? DEFAULT_PRE_TRANSCODE_TARGET;

  return { ...like, quality: below ?? like.quality, maxBitrateKbps: null };
};

/**
 * The ladder as rows that can be edited and dragged, each with a name of its own and its ceiling as
 * text, which is empty where it has none.
 *
 * @param targets - The rungs.
 * @returns The rows.
 */
const asRungs = (targets: readonly PreTranscodeTarget[]) =>
  targets.map((target) => ({
    id: randomId(),
    target,
    bitrate: target.maxBitrateKbps === null ? "" : target.maxBitrateKbps.toString(),
  }));

/**
 * What tells one rung from another, so a rung's progress follows it wherever it is dragged.
 *
 * @param target - The rung.
 * @returns Its identity as text.
 */
const keyOf = (target: PreTranscodeTarget): string =>
  [
    target.quality,
    target.videoCodec,
    target.container,
    target.maxBitrateKbps ?? "any",
    target.audio,
  ].join("/");

/**
 * Reads each rung's bitrate ceiling into the copies to make.
 *
 * @param rungs - The rungs as set.
 * @returns The copies, each with its ceiling in kbps or none.
 */
const targetsOf = (rungs: readonly Pick<DraftRung, "target" | "bitrate">[]): PreTranscodeTarget[] =>
  rungs.map((rung) => {
    const reading = readBitrate(rung.bitrate);

    return { ...rung.target, maxBitrateKbps: reading.kind === "kbps" ? reading.kbps : null };
  });

/**
 * Pre-transcoding, where it is set up and watched: a ladder of copies of each film and episode kept
 * beside it, one at every rung chosen, so a modest device or a slow connection has one it plays
 * without the server converting anything, made in the hours chosen. Shows how far each rung has got
 * and the copy being made now, lets it be paused or asked to make the next copy at once, and saves
 * what is changed only when asked to.
 *
 * @param libraries - Every library, of which only those holding films or episodes are offered.
 */
const PreTranscodingCard = ({ libraries }: PreTranscodingCardProps) => {
  const cache = useQueryClient();
  const asked = useQuery(adminQueries.preTranscoding());
  const isLookingAgain = useLookAgainWhenShown(true, [adminQueries.preTranscoding().queryKey]);
  const saved = asked.data?.settings ?? PRE_TRANSCODING_DEFAULTS;
  const [draft, setDraft] = useState<PreTranscodingSettings>(saved);
  const [rungs, setRungs] = useState(() => asRungs(saved.targets));
  const [isSaving, setIsSaving] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isEdited, setIsEdited] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const waiting = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (waiting.current !== null) {
        clearTimeout(waiting.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (isEdited) {
      return;
    }

    setDraft(saved);
    setRungs(asRungs(saved.targets));
  }, [saved, isEdited]);

  const videoLibraries = useMemo(
    () =>
      libraries.filter(
        (one) => VIDEO_LIBRARY_KINDS.includes(one.kind) && (one.linkedServerId ?? null) === null,
      ),
    [libraries],
  );

  const status = asked.data;
  const current = status?.current ?? null;
  const progressOf = (target: PreTranscodeTarget): PreTranscodeTargetProgress | null =>
    status?.ladder.find((rung) => keyOf(rung.target) === keyOf(target)) ?? null;

  const targets = targetsOf(rungs);
  const compressesAudio = rungs.every((rung) => rung.target.audio === "compress");
  const tallest = draft.keepsOriginal
    ? null
    : rungs.reduce<(typeof rungs)[number] | null>(
        (best, rung) =>
          best === null ||
          PRE_TRANSCODE_QUALITIES.indexOf(rung.target.quality) <
            PRE_TRANSCODE_QUALITIES.indexOf(best.target.quality)
            ? rung
            : best,
        null,
      );
  const tableRungs: DraftRung[] = rungs.map((rung, index) => ({
    ...rung,
    progress: progressOf(targets[index] ?? rung.target),
    replacesOriginal: rung.id === tallest?.id,
  }));

  const saveSoon = (nextDraft: PreTranscodingSettings, nextRungs: typeof rungs) => {
    if (waiting.current !== null) {
      clearTimeout(waiting.current);
    }

    waiting.current = setTimeout(() => {
      waiting.current = null;
      void store(
        { ...nextDraft, isPaused: saved.isPaused, targets: targetsOf(nextRungs) },
        t("screens.adminArea.preTranscodingCard.savedPreTranscoding"),
      ).then(() => {
        setIsEdited(false);
      });
    }, CHANGES_SETTLE_MS);
  };

  const change = (patch: Partial<PreTranscodingSettings>) => {
    const next = { ...draft, ...patch };

    setIsEdited(true);
    setDraft(next);
    saveSoon(next, rungs);
  };

  const changeRungs = (shape: (before: typeof rungs) => typeof rungs) => {
    const next = shape(rungs);

    setIsEdited(true);
    setRungs(next);
    saveSoon(draft, next);
  };

  const store = async (next: PreTranscodingSettings, done: string): Promise<boolean> => {
    setIsSaving(true);

    const answer = await savePreTranscoding(next);

    setIsSaving(false);

    if (tellOutcome(done, failureOfMissing(answer)) && answer !== null) {
      cache.setQueryData(adminQueries.preTranscoding().queryKey, answer);
      void cache.invalidateQueries({ queryKey: adminQueries.reencodes().queryKey });

      return true;
    }

    return false;
  };

  const runNow = async () => {
    setIsRunning(true);

    const isQueued = await runPreTranscodingNow();

    setIsRunning(false);
    tellOutcome(
      t("screens.adminArea.preTranscodingCard.theNextCopyIsBeingMade"),
      failureOfAnswer(isQueued, t("screens.adminArea.preTranscodingCard.thereIsNothingToMakeA")),
    );
    void cache.invalidateQueries({ queryKey: adminQueries.preTranscoding().queryKey });
    void cache.invalidateQueries({ queryKey: adminQueries.reencodes().queryKey });
  };

  useAdminCommand("makeNextCopy", () => {
    void runNow();
  });

  if (asked.isLoadingError) {
    return (
      <Card title={t("common.preTranscoding")}>
        <p className="text-sm text-muted">
          {t("screens.adminArea.preTranscodingCard.preTranscodingCouldNotBeRead")}
        </p>
      </Card>
    );
  }

  if (asked.isPending) {
    return (
      <Card title={t("common.preTranscoding")}>
        <Spinner
          center="area"
          size="sm"
          label={t("screens.adminArea.preTranscodingCard.readingThePreTranscodingSettings")}
        />
      </Card>
    );
  }

  return (
    <Card
      title={t("common.preTranscoding")}
      actions={
        <>
          <FreshnessNote {...freshnessOf([asked], isLookingAgain)} />
          {saved.isEnabled ? (
            <>
              <PanelCardAction
                icon={saved.isPaused ? PlayFilledIcon : PauseFilledIcon}
                isLoading={isSaving}
                onClick={() => {
                  void store(
                    { ...saved, isPaused: !saved.isPaused },
                    saved.isPaused
                      ? t("screens.adminArea.preTranscodingCard.preTranscodingCarriesOn")
                      : t("screens.adminArea.preTranscodingCard.preTranscodingIsPaused"),
                  );
                }}
              >
                {saved.isPaused ? t("common.resume") : t("common.pause")}
              </PanelCardAction>

              <PanelCardAction
                icon={PlayFilledIcon}
                isLoading={isRunning}
                onClick={() => void runNow()}
              >
                {t("screens.adminArea.preTranscodingCard.makeTheNextCopyNow")}
              </PanelCardAction>
            </>
          ) : null}
          <Switch
            label={t("common.preTranscoding")}
            hideLabel
            checked={draft.isEnabled}
            onCheckedChange={() => {
              change({ isEnabled: !draft.isEnabled });
            }}
          />
          <PanelCardInfo
            label={t("screens.adminArea.statStrip.aboutLabel", {
              label: t("common.preTranscoding"),
            })}
            detail={t("screens.adminArea.preTranscodingCard.keepsACopyOfEachFilm")}
          />
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {status === undefined || !saved.isEnabled ? null : (
          <StatStrip
            stats={[
              {
                label: t("screens.adminArea.preTranscodingCard.copiesMade"),
                value: status.copiesMade.toString(),
              },
              {
                label: t("screens.adminArea.preTranscodingCard.stillToMake"),
                value: status.stillNeeded.toString(),
              },
              {
                label: t("screens.adminArea.preTranscodingCard.passedOver"),
                value: status.givenUp.toString(),
                detail: t("screens.adminArea.preTranscodingCard.refusedOrFailedTwice"),
              },
              {
                label: t("screens.adminArea.preTranscodingCard.rightNow"),
                value: saved.isPaused
                  ? t("common.paused")
                  : status.isInWindow
                    ? t("common.working")
                    : t("screens.adminArea.preTranscodingCard.waitingForQuietHours"),
              },
            ]}
          />
        )}

        {current === null ? null : (
          <Progress
            label={t("screens.adminArea.preTranscodingCard.makingACopyOfTitle", {
              title: current.title,
            })}
            value={current.state === "queued" ? 0 : current.progress}
            max={1}
            detail={
              <span className="font-body text-xs text-muted">
                {t("screens.adminArea.preTranscodingCard.makingACopyOfTitle", {
                  title: current.title,
                })}
                {` · ${describeReencodeState(current.state)}`}
                {describeEncodeProgress(current) === ""
                  ? ""
                  : ` · ${describeEncodeProgress(current)}`}
              </span>
            }
          />
        )}

        <List>
          <div className={draft.libraryIds === null ? "flex flex-col" : "flex flex-col pb-4"}>
            <ListRow
              title={t("common.libraries")}
              description={
                draft.libraryIds === null
                  ? t("screens.adminArea.preTranscodingCard.everyFilmAndSeriesLibrary")
                  : t("screens.adminArea.preTranscodingCard.onlyTheLibrariesChosenBelow")
              }
            >
              <ToggleGroup
                label={t("common.libraries")}
                size="sm"
                value={draft.libraryIds === null ? "all" : "chosen"}
                onValueChange={(next) => {
                  if (next !== "") {
                    ((id) => {
                      change({
                        libraryIds:
                          id === "all" ? null : videoLibraries.map((library) => library.id),
                      });
                    })(next);
                  }
                }}
              >
                {[
                  { id: "all", label: t("common.all") },
                  { id: "chosen", label: t("common.choose") },
                ].map((item) => (
                  <Toggle key={item.id} value={item.id}>
                    {item.label}
                  </Toggle>
                ))}
              </ToggleGroup>
            </ListRow>

            {draft.libraryIds === null ? null : (
              <LibraryPicker
                libraries={[...videoLibraries]}
                chosen={new Set(draft.libraryIds)}
                onChange={(next) => {
                  change({ libraryIds: [...next] });
                }}
              />
            )}
          </div>

          <div className="flex flex-col">
            <ListRow
              title={t("screens.adminArea.preTranscodingCard.versions")}
              info={
                <PanelCardInfo
                  label={t("screens.adminArea.preTranscodingCard.aboutVersions")}
                  align="start"
                  detail={t("screens.adminArea.preTranscodingCard.versionsAbout")}
                />
              }
              description={t("screens.adminArea.preTranscodingCard.eachFilmGetsACopy")}
            >
              <Button
                variant="secondary"
                size="sm"
                icon={PlusIcon}
                disabled={rungs.length >= MOST_PRE_TRANSCODE_TARGETS}
                onClick={() => {
                  changeRungs((before) => [
                    ...before,
                    { id: randomId(), target: rungBelow(targets), bitrate: "" },
                  ]);
                }}
              >
                {t("screens.adminArea.preTranscodingCard.addAVersion")}
              </Button>
            </ListRow>

            <LadderTable
              rungs={tableRungs}
              onChange={(id, patch) => {
                changeRungs((before) =>
                  before.map((rung) =>
                    rung.id === id ? { ...rung, target: { ...rung.target, ...patch } } : rung,
                  ),
                );
              }}
              onBitrateChange={(id, bitrate) => {
                changeRungs((before) =>
                  before.map((rung) => (rung.id === id ? { ...rung, bitrate } : rung)),
                );
              }}
              onRemove={(id) => {
                changeRungs((before) => before.filter((rung) => rung.id !== id));
              }}
              onReorder={(ids) => {
                changeRungs((before) =>
                  ids.flatMap((id) => before.filter((rung) => rung.id === id)),
                );
              }}
            />
          </div>

          <ListRow
            title={t("screens.adminArea.preTranscodingCard.compressLosslessAudio")}
            info={
              <PanelCardInfo
                label={t("screens.adminArea.preTranscodingCard.aboutCompressingLosslessAudio")}
                align="start"
                detail={t("screens.adminArea.preTranscodingCard.compressLosslessAudioAbout")}
              />
            }
            description={t("screens.adminArea.preTranscodingCard.shrinksTrueHdAndDtsHd")}
          >
            <Switch
              label={t("screens.adminArea.preTranscodingCard.compressLosslessAudio")}
              hideLabel
              checked={compressesAudio}
              onCheckedChange={() => {
                changeRungs((before) =>
                  before.map((rung) => ({
                    ...rung,
                    target: { ...rung.target, audio: compressesAudio ? "keep" : "compress" },
                  })),
                );
              }}
            />
          </ListRow>

          <ListRow
            title={t("screens.adminArea.preTranscodingCard.keepTheOriginal")}
            description={
              draft.keepsOriginal
                ? t("screens.adminArea.preTranscodingCard.theOriginalFileStays")
                : t("screens.adminArea.preTranscodingCard.theOriginalFileIsDeleted")
            }
          >
            {draft.keepsOriginal ? null : (
              <Badge tone="warning">
                {t("screens.adminArea.preTranscodingCard.deletesOriginals")}
              </Badge>
            )}
            <Switch
              label={t("screens.adminArea.preTranscodingCard.keepTheOriginal")}
              hideLabel
              checked={draft.keepsOriginal}
              onCheckedChange={() => {
                if (draft.keepsOriginal) {
                  setIsConfirmingDelete(true);

                  return;
                }

                change({ keepsOriginal: true });
              }}
            />
          </ListRow>

          <ListRow
            title={t("screens.observabilityPage.jobHealth.runs")}
            info={
              <PanelCardInfo
                label={t("screens.adminArea.preTranscodingCard.aboutWhenItRuns")}
                align="start"
                detail={t("screens.adminArea.preTranscodingCard.whenItRunsAbout", {
                  timezone: status?.timezone ?? "",
                })}
              />
            }
            description={
              draft.schedule === "window"
                ? t("screens.adminArea.preTranscodingCard.onlyDuringQuietHours")
                : t("screens.adminArea.preTranscodingCard.atAnyHour")
            }
          >
            {draft.schedule === "window" ? (
              <>
                <Select
                  aria-label={t("screens.adminArea.preTranscodingCard.startingAt")}
                  size="sm"
                  className="w-24"
                  value={draft.windowStartHour.toString()}
                  onValueChange={(next) => {
                    if (next !== null) {
                      ((id) => {
                        change({ windowStartHour: Number(id) });
                      })(next);
                    }
                  }}
                >
                  {HOUR_CHOICES.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </Select>

                <span className="text-sm text-muted">–</span>

                <Select
                  aria-label={t("screens.adminArea.preTranscodingCard.endingAt")}
                  size="sm"
                  className="w-24"
                  value={draft.windowEndHour.toString()}
                  onValueChange={(next) => {
                    if (next !== null) {
                      ((id) => {
                        change({ windowEndHour: Number(id) });
                      })(next);
                    }
                  }}
                >
                  {HOUR_CHOICES.map((option) => (
                    <SelectItem key={option.id} value={option.id}>
                      {option.label}
                    </SelectItem>
                  ))}
                </Select>
              </>
            ) : null}

            <ToggleGroup
              label={t("screens.observabilityPage.jobHealth.runs")}
              size="sm"
              value={draft.schedule}
              onValueChange={(next) => {
                if (next !== "") {
                  ((id) => {
                    change({ schedule: id === "untilDone" ? "untilDone" : "window" });
                  })(next);
                }
              }}
            >
              {[
                { id: "window", label: t("screens.adminArea.preTranscodingCard.quietHours") },
                { id: "untilDone", label: t("screens.adminArea.preTranscodingCard.anyTime") },
              ].map((item) => (
                <Toggle key={item.id} value={item.id}>
                  {item.label}
                </Toggle>
              ))}
            </ToggleGroup>
          </ListRow>
        </List>

        <AlertDialog
          open={isConfirmingDelete}
          onOpenChange={(open) => {
            if (!open) {
              setIsConfirmingDelete(false);
            }
          }}
          destructive
          title={t("screens.adminArea.preTranscodingCard.deleteOriginalsAsk")}
          detail={t("screens.adminArea.preTranscodingCard.deleteOriginalsDetail")}
          confirmLabel={t("screens.adminArea.preTranscodingCard.deleteOriginals")}
          dismissLabel={t("common.keepThem")}
          onConfirm={() => {
            setIsConfirmingDelete(false);
            change({ keepsOriginal: false });
          }}
        />
      </div>
    </Card>
  );
};

PreTranscodingCard.displayName = "PreTranscodingCard";

export { PreTranscodingCard };
