import { useState } from 'react';
import { Button } from '@ValenceUI/Button';
import { Checkbox } from '@ValenceUI/Checkbox';
import { SelectField } from '@ValenceUI/SelectField';
import { TextField } from '@ValenceUI/TextField';
import { secondsOfClock } from '@ValenceCore/functions/secondsOfClock';
import { nameOfChapter } from '@ValenceClient/playback/nameOfChapter';
import { clockToTheTenth } from '@ValenceScreens/admin/clockToTheTenth';
import type { SkipMarkerEditorProps } from './SkipMarkerEditor.types';
import { t } from '@ValenceI18n/t';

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
  const [start, setStart] = useState(span === null ? '' : clockToTheTenth(span.startSeconds));
  const [end, setEnd] = useState(span === null ? '' : clockToTheTenth(span.endSeconds));
  const [isWholeSeason, setIsWholeSeason] = useState(false);
  const startSeconds = secondsOfClock(start);
  const endSeconds = secondsOfClock(end);
  const isReadable = startSeconds !== null && endSeconds !== null && endSeconds > startSeconds;
  const options = chapters.map((chapter, at) => ({
    id: at.toString(),
    label: t('screens.adminArea.skipMarkers.chapterRunsFromTo', {
      name: nameOfChapter(chapter, at + 1),
      start: clockToTheTenth(chapter.startSeconds),
      end: clockToTheTenth(chapter.endSeconds),
    }),
  }));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-2">
        <TextField
          label={t('screens.adminArea.skipMarkers.startsAt')}
          size="sm"
          placeholder="0:00"
          value={start}
          onValueChange={setStart}
          className="w-32"
        />
        <TextField
          label={t('screens.adminArea.skipMarkers.endsAt')}
          size="sm"
          placeholder="0:00"
          value={end}
          onValueChange={setEnd}
          className="w-32"
        />
        {options.length === 0 ? null : (
          <SelectField
            label={t('screens.adminArea.skipMarkers.fillFromAChapter')}
            size="sm"
            options={options}
            value=""
            placeholder={t('screens.adminArea.skipMarkers.fillFromAChapter')}
            onSelect={(id) => {
              const chapter = chapters[Number(id)];

              if (chapter !== undefined) {
                setStart(clockToTheTenth(chapter.startSeconds));
                setEnd(clockToTheTenth(chapter.endSeconds));
              }
            }}
            className="w-64"
          />
        )}
      </div>
      {isReadable || (start === '' && end === '') ? null : (
        <p className="font-body text-xs text-danger">
          {t('screens.adminArea.skipMarkers.writeAsAClock')}
        </p>
      )}
      {isEpisode ? (
        <Checkbox
          label={t('screens.adminArea.skipMarkers.everyEpisodeOfThisSeason')}
          description={t('screens.adminArea.skipMarkers.forASeasonWhoseIntrosLineUp')}
          checked={isWholeSeason}
          onCheckedChange={setIsWholeSeason}
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="confirm"
          size="sm"
          isLoading={isBusy}
          disabled={!isReadable}
          onClick={() => {
            if (startSeconds !== null && endSeconds !== null) {
              onSave({ startSeconds, endSeconds }, isWholeSeason);
            }
          }}
        >
          {t('common.save')}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={isBusy}
          onClick={() => {
            onSave(null, isWholeSeason);
          }}
        >
          {t('common.turnOff')}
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
            {t('screens.adminArea.skipMarkers.goBackToDetection')}
          </Button>
        ) : null}
        <Button variant="ghost" size="sm" disabled={isBusy} onClick={onCancel}>
          {t('common.cancel')}
        </Button>
      </div>
    </div>
  );
};

SkipMarkerEditor.displayName = 'SkipMarkerEditor';

export { SkipMarkerEditor };
