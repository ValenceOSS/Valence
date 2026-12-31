import { useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Checkbox } from "@ValenceLabs/core/components/Checkbox/Checkbox";
import { Select } from "@ValenceLabs/core/components/Select/Select";
import { SelectItem } from "@ValenceLabs/core/components/SelectItem/SelectItem";
import { Field } from "@ValenceLabs/core/components/Field/Field";
import { Input } from "@ValenceLabs/core/components/Input/Input";
import { secondsOfClock } from "@ValenceCore/functions/secondsOfClock";
import { nameOfChapter } from "@ValenceClient/playback/nameOfChapter";
import { clockToTheTenth } from "@ValenceScreens/admin/clockToTheTenth";
import type { SkipMarkerEditorProps } from "@ValenceScreens/components/AdminArea/components/MediaPanel/components/MediaTitlePage/components/SkipMarkers/components/SkipMarkerRow/components/SkipMarkerEditor/SkipMarkerEditor.types";
import { t } from "@ValenceI18n/t";

/**
 * Changes one skip marker by hand: its start and end typed to the tenth of a second or filled from
 * one of the file's chapters, set, turned off or given back to detection, on the file alone or on
 * every episode of its season.
 *
 * @param span - Where it runs now, to start from.
 * @param chapters - The file's chapters.
 * @param isEpisode - Whether the season can be marked alike.
 * @param hasOverride - Whether something was set by hand to go back from.
 * @param isBusy - Whether a change is being saved.
 * @param onSave - Sets it, or turns it off with no span.
 * @param onClear - Goes back to what detection found.
 * @param onCancel - Leaves it as it was.
 */
const SkipMarkerEditor = ({
  span,
  chapters,
  isEpisode,
  hasOverride,
  isBusy,
  onSave,
  onClear,
  onCancel,
}: SkipMarkerEditorProps) => {
  const [start, setStart] = useState(span === null ? "" : clockToTheTenth(span.startSeconds));
  const [end, setEnd] = useState(span === null ? "" : clockToTheTenth(span.endSeconds));
  const [isWholeSeason, setIsWholeSeason] = useState(false);
  const startSeconds = secondsOfClock(start);
  const endSeconds = secondsOfClock(end);
  const isReadable = startSeconds !== null && endSeconds !== null && endSeconds > startSeconds;
  const options = chapters.map((chapter, at) => ({
    id: at.toString(),
    label: t("screens.adminArea.skipMarkers.chapterRunsFromTo", {
      name: nameOfChapter(chapter, at + 1),
      start: clockToTheTenth(chapter.startSeconds),
      end: clockToTheTenth(chapter.endSeconds),
    }),
  }));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <Field label={t("screens.adminArea.skipMarkers.startsAt")} className="w-32">
          <Input size="sm" placeholder="0:00" value={start} onValueChange={setStart} />
        </Field>
        <Field label={t("screens.adminArea.skipMarkers.endsAt")} className="w-32">
          <Input size="sm" placeholder="0:00" value={end} onValueChange={setEnd} />
        </Field>
        {options.length === 0 ? null : (
          <Field label={t("screens.adminArea.skipMarkers.fillFromAChapter")} className="w-64">
            <Select
              size="sm"
              value=""
              placeholder={t("screens.adminArea.skipMarkers.fillFromAChapter")}
              onValueChange={(id) => {
                if (id !== null) {
                  ((id) => {
                    const chapter = chapters[Number(id)];

                    if (chapter !== undefined) {
                      setStart(clockToTheTenth(chapter.startSeconds));
                      setEnd(clockToTheTenth(chapter.endSeconds));
                    }
                  })(id);
                }
              }}
            >
              {options.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.label}
                </SelectItem>
              ))}
            </Select>
          </Field>
        )}
      </div>
      {isReadable || (start === "" && end === "") ? null : (
        <p className="font-body text-xs text-error">
          {t("screens.adminArea.skipMarkers.writeAsAClock")}
        </p>
      )}
      {isEpisode ? (
        <Checkbox
          label={t("screens.adminArea.skipMarkers.everyEpisodeOfThisSeason")}
          description={t("screens.adminArea.skipMarkers.forASeasonWhoseIntrosLineUp")}
          checked={isWholeSeason}
          onCheckedChange={setIsWholeSeason}
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="primary"
          size="sm"
          loading={isBusy}
          disabled={!isReadable}
          onClick={() => {
            if (startSeconds !== null && endSeconds !== null) {
              onSave({ startSeconds, endSeconds }, isWholeSeason);
            }
          }}
        >
          {t("common.save")}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={isBusy}
          onClick={() => {
            onSave(null, isWholeSeason);
          }}
        >
          {t("common.turnOff")}
        </Button>
        {hasOverride ? (
          <Button
            variant="secondary"
            size="sm"
            disabled={isBusy}
            onClick={() => {
              onClear(isWholeSeason);
            }}
          >
            {t("screens.adminArea.skipMarkers.goBackToDetection")}
          </Button>
        ) : null}
        <Button variant="ghost" size="sm" disabled={isBusy} onClick={onCancel}>
          {t("common.cancel")}
        </Button>
      </div>
    </div>
  );
};

SkipMarkerEditor.displayName = "SkipMarkerEditor";

export { SkipMarkerEditor };
